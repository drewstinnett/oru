"""What every rendered plate is made with: soft shapes, fur, rock, lamps and a camera. Runs inside Blender."""
import os
import sys
import math
import bpy
import numpy as np
import openvdb
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from noise import fbm, noise, smooth

args = sys.argv[sys.argv.index('--') + 1:]
OUT, W, SAMPLES = args[0], int(args[1]), int(args[2])
HAIR = float(args[3]) if len(args) > 3 else 1.0
rng = np.random.default_rng(4)
V = lambda *a: np.array(a, dtype=float)
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


# ---------- distance fields: every body is a few soft shapes melted together ----------
def ell(p, c, r):
    r = V(*r)
    k = np.linalg.norm((p - V(*c)) / r, axis=-1)
    return (k - 1) * r.min()


def cap(p, a, b, ra, rb):
    a, b = V(*a), V(*b)
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * (b - a), axis=-1) - (ra + (rb - ra) * t)


def melt(ds, k):
    out = ds[0]
    for d in ds[1:]:
        h = np.clip(.5 + .5 * (d - out) / k, 0, 1)
        out = d * (1 - h) + out * h - k * h * (1 - h)
    return out


def grad(f, p, e=.002):
    return unit(np.stack([f(p + V(*d) * e) - f(p - V(*d) * e) for d in np.eye(3)], -1))


def mesh_of(f, lo, hi, step):
    axes = [np.arange(a, b, step) for a, b in zip(lo, hi)]
    p = np.stack(np.meshgrid(*axes, indexing='ij'), -1)
    grid = openvdb.FloatGrid(10.0)
    grid.copyFromArray(f(p).astype(np.float32))
    pts, _, quads = grid.convertToPolygons(isovalue=0.0)
    return pts * step + V(*lo), quads


# ---------- blender plumbing ----------
def add_mesh(name, verts, faces, mat, at=(0, 0, 0), col=None, flat=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(verts).tolist(), [], np.asarray(faces).tolist())
    if not flat:
        me.shade_smooth()
    if col is not None:
        me.attributes.new('tint', 'FLOAT_COLOR', 'POINT').data.foreach_set(
            'color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel())
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.location = at
    scene.collection.objects.link(ob)
    return ob


def add_hair(name, pos, rad, col, mat, at=(0, 0, 0)):
    n, k, _ = pos.shape
    cu = bpy.data.hair_curves.new(name)
    cu.add_curves([k] * n)
    cu.attributes['position'].data.foreach_set('vector', pos.astype(np.float32).ravel())
    r = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT')
    r.data.foreach_set('value', np.broadcast_to(rad, (n, k)).astype(np.float32).ravel())
    c = cu.attributes.new('tint', 'FLOAT_COLOR', 'POINT')
    c.data.foreach_set('color', np.concatenate([col, np.ones((n, k, 1))], -1).astype(np.float32).ravel())
    cu.materials.append(mat)
    ob = bpy.data.objects.new(name, cu)
    ob.location = at
    scene.collection.objects.link(ob)


def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    def node(kind, inputs=None, **props):
        n = nt.nodes.new('ShaderNode' + kind)
        for a, b in props.items():
            setattr(n, a, b)
        for a, b in (inputs or {}).items():
            if isinstance(b, bpy.types.NodeSocket):
                nt.links.new(b, n.inputs[a])
            else:
                n.inputs[a].default_value = b
        return n
    build(node, lambda s, where='Surface': nt.links.new(s, o.inputs[where]))
    return m


def hair_mat(rough, coat):
    def b(node, out):
        t = node('Attribute', attribute_name='tint')
        out(node('BsdfHairPrincipled', {'Color': t.outputs['Color'], 'Roughness': rough, 'Radial Roughness': .45, 'Coat': coat,
                                        'Random Roughness': .2}, parametrization='COLOR').outputs[0])
    return b


def skin_mat(node, out):
    t = node('Attribute', attribute_name='tint')
    out(node('BsdfPrincipled', {'Base Color': t.outputs['Color'], 'Roughness': .8}).outputs[0])


def solid(color, rough, **more):
    def b(node, out):
        out(node('BsdfPrincipled', {'Base Color': (*color, 1), 'Roughness': rough, **more}).outputs[0])
    return b


def glow(color, power):
    return lambda node, out: out(node('Emission', {'Color': (*color, 1), 'Strength': power}).outputs[0])


FUR, LOCKS, UNDER = material('fur', hair_mat(.32, .1)), material('locks', hair_mat(.24, .25)), material('under', skin_mat)


# ---------- fur: guide strands are grown along a comb direction and slide over the body, children gather round them ----------
def roots(pts, quads, n):
    a, b, c, d = (pts[quads[:, i]] for i in range(4))
    area = np.linalg.norm(np.cross(c - a, d - b), axis=1)
    i = rng.choice(len(quads), n, p=area / area.sum())
    s, t = rng.random((2, n, 1))
    return (a[i] * (1 - s) + b[i] * s) * (1 - t) + (d[i] * (1 - s) + c[i] * s) * t


def grow(f, p, comb, length, lift, k=8, gravity=.0, wild=.15):
    nrm = grad(f, p)
    out, seg, q = [p], (length / (k - 1))[:, None], p
    d = unit(comb - nrm * np.sum(comb * nrm, -1, keepdims=True) + nrm * lift)
    kink = rng.normal(0, wild, p.shape)
    for i in range(k - 1):
        d = unit(d + V(0, 0, -gravity) + kink * .35 + rng.normal(0, wild * .35, p.shape))
        q = q + d * seg
        s = f(q)[:, None]
        q = q + grad(f, q) * np.maximum(.0025 + .0012 * i - s, 0)
        d = unit(q - out[-1])
        out.append(q)
    return np.stack(out, 1)


def children(guides, per, spread, clump, frizz):
    n, k, _ = guides.shape
    g = np.repeat(guides, per, 0)
    t = np.linspace(0, 1, k)[None, :, None]
    off = rng.normal(0, spread, (n * per, 1, 3))
    wave = np.cumsum(rng.normal(0, frizz, g.shape), 1) * t
    cut = 1 - .35 * rng.random((n * per, 1, 1)) ** 2       # uneven tips
    base = g[:, :1]
    return base + (g - base) * cut + off * (1 - clump * t ** 1.3) + wave


taper = lambda k, r: r * (1 - .82 * np.linspace(0, 1, k) ** 1.6)
jitter = lambda n, k, a: np.repeat(rng.normal(1, a, (n, 1, 1)).clip(.4, 1.8), k, 1)

# ---------- ground ----------
def heightfield(name, xs, ys, f, mat):
    X, Y = np.meshgrid(xs, ys)
    n, m = X.shape
    i = np.arange(n * m).reshape(n, m)
    q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    add_mesh(name, np.stack([X, Y, f(X, Y)], -1).reshape(-1, 3), q, mat)


def rock_mat(node, out):
    c = node('TexCoord')
    n1 = node('TexNoise', {'Vector': c.outputs['Object'], 'Scale': 7.0, 'Detail': 12.0, 'Roughness': .65})
    n2 = node('TexNoise', {'Vector': c.outputs['Object'], 'Scale': 70.0, 'Detail': 10.0, 'Roughness': .7})
    ramp = node('ValToRGB', {'Fac': n1.outputs[0]})
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = .32, (.020, .017, .015, 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = .72, (.105, .085, .068, 1)
    wet = node('MapRange', {'Value': n1.outputs[0], 'From Min': .42, 'From Max': .58, 'To Min': .24, 'To Max': .85})
    bump = node('Bump', {'Height': n2.outputs[0], 'Strength': .55, 'Distance': .012})
    out(node('BsdfPrincipled', {'Base Color': ramp.outputs[0], 'Roughness': wet.outputs[0], 'Normal': bump.outputs[0]}).outputs[0])


ROCK = material('rock', rock_mat)


def stone(c, r, seed, squash=.7):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4 if r > .03 else 3, radius=1)
    ob = bpy.context.object
    v = np.array([q.co for q in ob.data.vertices])
    for i in range(7):                                            # planes knocked off a ball
        d = unit(np.random.default_rng(seed * 31 + i).normal(size=3))
        v = v - np.maximum(v @ d - .72, 0)[:, None] * d * .9
    v = v * (1 + .10 * fbm(v[:, 0] * 2 + seed, v[:, 1] * 2, v[:, 2] * 2, seed=seed % 97)[:, None])
    ob.data.vertices.foreach_set('co', (v * V(1, .85, squash) * r).astype(np.float32).ravel())
    ob.data.shade_smooth()
    ob.data.materials.append(ROCK)
    ob.location, ob.rotation_euler = tuple(c), (rng.normal(0, .2), rng.normal(0, .2), rng.uniform(0, 6.28))


def ball(name, c, r, mat, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20, radius=r, location=tuple(c))
    ob = bpy.context.object
    ob.scale = scale
    ob.data.shade_smooth()
    ob.data.materials.append(mat)
    return ob


def lamp(kind, at, power, color, size, look=None):
    d = bpy.data.lights.new(kind, kind)
    d.energy, d.color = power, color
    if kind == 'AREA':
        d.size = size
    elif kind == 'SUN':
        d.angle = size
    else:
        d.shadow_soft_size = size
    o = bpy.data.objects.new(kind, d)
    o.location = tuple(at)
    if look is not None:
        o.rotation_euler = Vector(tuple(V(*look) - V(*at))).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)
    return o




FUR, LOCKS, UNDER = material('fur', hair_mat(.32, .1)), material('locks', hair_mat(.24, .25)), material('under', skin_mat)


def world(color, strength):
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (*color, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = strength
    scene.world = w


def shoot(cam_at, aim, vfov, focus=None, fstop=2.0, exposure=0.0, look='AgX - Medium High Contrast', aspect=1.5):
    """Point the camera, render to OUT. The background stays transparent: skies and backdrops go in later."""
    cd = bpy.data.cameras.new('cam')
    cam = bpy.data.objects.new('cam', cd)
    scene.collection.objects.link(cam)
    cam.location = tuple(cam_at)
    cam.rotation_euler = Vector(tuple(V(*aim) - V(*cam_at))).to_track_quat('-Z', 'Y').to_euler()
    cd.sensor_fit, cd.angle, cd.clip_start, cd.clip_end = 'VERTICAL', vfov, .02, 20000
    if focus:
        cd.dof.use_dof, cd.dof.focus_distance, cd.dof.aperture_fstop = True, focus, fstop
    scene.camera = cam
    r, cy = scene.render, scene.cycles
    r.engine = 'CYCLES'
    cy.device, cy.samples, cy.use_denoising, cy.denoiser = 'CPU', SAMPLES, True, 'OPENIMAGEDENOISE'
    cy.use_adaptive_sampling, cy.adaptive_threshold = True, .02
    cy.max_bounces, cy.transparent_max_bounces, cy.volume_step_rate = 8, 8, 1.0
    cy.sample_clamp_indirect = 4
    r.resolution_x, r.resolution_y, r.resolution_percentage = W, round(W * aspect), 100
    r.film_transparent = True
    scene.view_settings.view_transform, scene.view_settings.look = 'AgX', look
    scene.view_settings.exposure = exposure
    r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.color_depth = 'PNG', 'RGBA', '16'
    r.filepath = OUT
    bpy.ops.render.render(write_still=True)
