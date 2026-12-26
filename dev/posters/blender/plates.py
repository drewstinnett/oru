"""Pictures for the other posters, each on a transparent ground; the .svg of the same name does the printing.
Usage: Blender -b --python plates.py -- out.png width samples hair name"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import *


def key(at, power, color=(1, 1, 1), size=.5, look=(0, 0, .3)):
    return lamp('AREA', at, power, color, size, look)


def western():
    """The man, in hard low light from behind him and to the right."""
    oru_portrait()
    key((.95, 1.05, .85), 62, (1, .84, .60), .10, (0, 0, 0))
    key((.9, -1.6, .1), 5, (1, .62, .35), .6, (0, 0, 0))
    key((-1.0, 1.0, .5), 14, (1, .55, .25), .5, (0, 0, 0))
    world((.9, .5, .25), .10)
    shoot((1.35, -.62, -.06), (0, 0, -.045), .36, exposure=.2)


def pair():
    """The two of them from behind, on foot, with everything bright in front of them."""
    oru_standing((-.42, 0, 0), n=11000)
    Ember((.42, .05, 0), face=(-.62, .30, .42))
    lamp('AREA', (0, 4, 1.6), 520, (1, .93, .85), 1.6, (0, 0, .8))
    key((-3, -3, 3), 22, (.55, .6, 1), 2)
    world((.5, .5, .8), .03)
    shoot((0, -6.5, .75), (0, 0, .95), 2 * math.atan(1.25 / 6.5), aspect=1.0)


def noir():
    """He stands with a fire at his back and looks at his shadow on the cave wall."""
    rock = material('cave', rock_mat)
    def wall(x, z):
        return .16 * fbm(x * .8, z * .8, octaves=4, seed=5) + .05 * fbm(x * 4, z * 4, octaves=6, seed=6, ridged=True)
    X, Z = np.meshgrid(np.linspace(-3.5, 3.5, 420), np.linspace(-.6, 6, 420))
    i = np.arange(X.size).reshape(X.shape)
    add_mesh('wall', np.stack([X, 1.9 + wall(X, Z), Z], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), material('plaster', plaster))
    heightfield('floor', np.linspace(-3.5, 3.5, 300), np.linspace(-4, 2.2, 300),
                lambda x, y: .03 * fbm(x * 3, y * 3, octaves=6, seed=9, ridged=True) - .02, rock)
    oru_standing((-.08, .15, 0), n=11000)
    at = V(.50, -1.25, 0)
    fire(at, 0)
    for k in range(11):
        a = k / 11 * 6.283
        stone(at + V(math.cos(a) * .32, math.sin(a) * .30, .02), rng.uniform(.05, .085), k + 3)
    lamp('POINT', at + V(0, .05, .33), 125, (1, 1, 1), .035)
    world((1, 1, 1), .004)
    shoot((.15, -6.6, .95), (.05, 0, 1.42), 2 * math.atan(1.98 / 6.6), exposure=.1)


def plaster(node, out):
    c = node('TexCoord').outputs['Object']
    n = node('TexNoise', {'Vector': c, 'Scale': 2.2, 'Detail': 12.0, 'Roughness': .7})
    f = node('TexNoise', {'Vector': c, 'Scale': 26.0, 'Detail': 9.0, 'Roughness': .7})
    ramp = node('ValToRGB', {'Fac': n.outputs[0]})
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (.16, .15, .14, 1), (.46, .44, .42, 1)
    b = node('Bump', {'Height': f.outputs[0], 'Strength': .5, 'Distance': .03})
    out(node('BsdfPrincipled', {'Base Color': ramp.outputs[0], 'Roughness': .9, 'Normal': b.outputs[0]}).outputs[0])


def eyes():
    """Ember, almost all of them in the dark."""
    Ember(pose='bust', face=(-.16, -1, .02), near=(1, 0, 0), look=(-.10, -1, -.04), dense=1.3)
    key((-.9, -.55, .95), 5, (1, .82, .6), .12, (0, 0, .44))
    key((.10, -1.6, .52), .9, (1, .8, .5), .08, (0, 0, .46))
    world((1, 1, 1), .004)
    shoot((0, -1.2, .47), (0, 0, .455), .36, aspect=1.0, exposure=.2)


def vhs():
    """A leap through somebody else's lighting: magenta in front, cyan behind."""
    Ember(pose='leap', face=(.80, -.60, .0), near=(0, -1, 0), look=(.55, -.85, 0), dense=1.2)
    key((1.4, -1.7, .7), 62, (1, .80, .66), .5, (0, 0, .05))
    key((-1.6, -1.2, -.4), 34, (1, .12, .62), .6, (0, 0, .05))
    key((.2, 1.4, 1.2), 90, (.10, .75, 1), .5, (0, 0, .05))
    world((.45, .15, .7), .12)
    shoot((.35, -2.6, .02), (0, 0, .09), .50, aspect=.75, exposure=.1)


def grindhouse():
    """The snake."""
    path = [(-1.2, .9, -.9), (-.95, .5, -.5), (-.62, .25, .1), (-.60, .2, .55), (-.25, .25, .86), (.22, .3, .84), (.50, .3, .58), (.34, .1, .40), (.05, -.12, .44)]
    def colors(arc, a):
        belly = smooth(.2, .6, np.cos(a - 4.2))[:, None]
        band = smooth(.1, .4, np.sin(arc * 21 + .8 * np.sin(a * 2)))[:, None]
        green = V(.055, .20, .035) * (1 - band) + V(.012, .045, .012) * band
        return green * (1 - belly) + V(.62, .55, .20) * belly
    c, tan = snake(path, lambda t: .135 * smooth(-.4, .35, t) * (1 - .52 * smooth(.80, .99, t)), colors, across=30)
    # the head: two wedges hinged open, fangs, a forked tongue
    o, f = V(*path[-1]) - V(-.02, .02, 0), unit(V(-.70, -.62, -.20))
    s = unit(np.cross(V(0, 0, 1), f))
    u = np.cross(f, s)
    hinge = lambda a: (f * math.cos(a) + u * math.sin(a), u * math.cos(a) - f * math.sin(a))
    uf, uu = hinge(.42)
    lf, lu = hinge(-.52)
    def loc(p, fr, up):
        rel = p - o
        return np.stack([rel @ fr, rel @ s, rel @ up], -1)
    def skull(p):
        q, w = loc(p, uf, uu), loc(p, lf, lu)
        qa, wa = np.abs(q[..., 1:2]), np.abs(w[..., 1:2])
        q2, w2 = np.concatenate([q[..., :1], qa, q[..., 2:]], -1), np.concatenate([w[..., :1], wa, w[..., 2:]], -1)
        top = melt([ell(q, (.02, 0, .035), (.10, .085, .062)), cap(q * V(1, 1, 1.25), (.10, .018, .035), (.235, .010, .020), .052, .030),
                    ell(q2, (.03, .062, .030), (.07, .038, .045)), cap(q2, (.045, .040, .082), (.13, .034, .068), .017, .012)], .03)
        top = np.maximum(top, -.002 - q[..., 2])
        low = melt([ell(w, (.02, 0, -.028), (.09, .078, .034)), cap(w * V(1, 1, 1.4), (.09, .016, -.032), (.215, .008, -.026), .042, .026)], .03)
        low = np.maximum(low, w[..., 2] + .004)
        return melt([top, low, ell(p - o, (0, 0, 0), (.075, .075, .075))], .02)
    pts, quads = mesh_of(skull, o - .30, o + .30, .005)
    q, w = loc(pts, uf, uu), loc(pts, lf, lu)
    inner = ((np.abs(q[:, 2] + .002) < .006) & (q[:, 0] > 0)) | ((np.abs(w[:, 2] + .004) < .006) & (w[:, 0] > 0)) | ((q[:, 2] < .0) & (w[:, 2] > -.002) & (q[:, 0] > .0))
    mott = smooth(-.1, .3, noise(pts[:, 0] * 22, pts[:, 1] * 22, pts[:, 2] * 22, seed=4))[:, None]
    tint = V(.065, .23, .040) * mott + V(.020, .075, .018) * (1 - mott)
    tint = np.where((w[:, 2:] < -.03) & (q[:, 2:] < 0), V(.60, .54, .20), tint)
    tint[inner] = V(.42, .035, .045)
    def wet(node, out):
        c = node('TexCoord').outputs['Object']
        v = node('TexVoronoi', {'Vector': c, 'Scale': 75.0, 'Randomness': .5})
        b = node('Bump', {'Height': v.outputs['Distance'], 'Strength': .55, 'Distance': .006}, invert=True)
        out(node('BsdfPrincipled', {'Base Color': node('Attribute', attribute_name='tint').outputs['Color'], 'Roughness': .28, 'Normal': b.outputs[0], 'Coat Weight': .5}).outputs[0])
    add_mesh('skull', pts, quads, material('wet', wet), (0, 0, 0), tint)
    ivory = material('tooth', solid((.88, .80, .60), .2))
    P = lambda fr, up, a, b, c_: o + fr * a + s * b + up * c_
    def tooth(c0, way, ln, rad):
        rod(c0, c0 + unit(way) * ln * .55 - f * .004, rad, ivory, rough=0)
        a, b = c0 + unit(way) * ln * .5 - f * .004, c0 + unit(way) * ln - f * .024
        t, an = np.meshgrid(np.linspace(0, 1, 10), np.linspace(0, 6.283, 10, endpoint=False), indexing='ij')
        ax = unit(b - a); s1 = unit(np.cross(ax, f)); s2 = np.cross(ax, s1)
        vs = a + (b - a) * t[..., None] + (s1 * np.cos(an)[..., None] + s2 * np.sin(an)[..., None]) * (rad * (1 - t) ** .8)[..., None]
        add_mesh('tip', vs.reshape(-1, 3), [((i - 1) * 10 + j, (i - 1) * 10 + (j + 1) % 10, i * 10 + (j + 1) % 10, i * 10 + j) for i in range(1, 10) for j in range(10)], ivory)
    for sg in (1, -1):
        tooth(P(uf, uu, .205, sg * .024, .004), -uu, .098, .0085)
        tooth(P(lf, lu, .190, sg * .020, -.006), lu, .034, .0050)
        eye = P(uf, uu, .098, sg * .052, .066)
        e = ball('eye', eye, .0205, material('snake eye', solid((.95, .62, .02), .06, **{'Coat Weight': 1.0, 'Emission Color': (1, .55, .02, 1), 'Emission Strength': .25})))
        d = unit(f * .45 + s * sg * .9)
        slit = ball('slit', eye + d * .0150, .0075, material('slit', solid((.004, .004, .004), .1)), (.45, .45, 1.75))
        slit.rotation_euler = Vector(tuple(d)).to_track_quat('X', 'Z').to_euler()
    red = material('tongue', solid((.45, .012, .02), .25))
    a, b = P(lf, lu, .08, 0, .012), o + f * .34 - u * .01
    rod(a, b, .008, red, rough=0)
    for sg in (1, -1):
        rod(b, b + f * .10 + s * sg * .040 - u * .03 * sg, .0045, red, rough=0)
    key((-1.4, -1.8, 1.5), 85, (1, .88, .62), .35, (0, 0, .2))
    key((1.6, .4, 1.0), 95, (1, .20, .08), .5, (0, 0, .2))
    key((-.6, -1.2, -.9), 12, (.4, 1, .4), .5, (0, 0, .2))
    world((.7, .5, .3), .12)
    shoot((-.08, -3.4, .22), (-.08, 0, .20), .56, aspect=1.05, exposure=.15)


def snarl():
    """Ember, not backing down."""
    Ember(pose='bust', face=(-.22, -1, .10), near=(1, 0, 0), snarl=1.0, look=(-.10, -1, .22), dense=1.5)
    key((-1.1, -1.1, 1.2), 30, (1, .88, .62), .2, (0, 0, .45))
    key((.9, .5, .7), 16, (1, .20, .08), .4, (0, 0, .45))
    key((-.3, -.9, -.2), 3.5, (.6, 1, .4), .4, (0, 0, .45))
    world((.7, .5, .3), .10)
    shoot((0, -1.2, .42), (0, 0, .445), .37, aspect=1.0, exposure=.15)


def silent():
    """By the fire, under a high moon."""
    heightfield('ground', np.linspace(-3, 3, 420), np.linspace(-3, 3.4, 420),
                lambda x, y: (.05 * fbm(x * 1.2, y * 1.2, octaves=4, seed=50) + .03 * fbm(x * 5, y * 5, octaves=6, seed=52, ridged=True)) * smooth(.4, 1.6, np.hypot(x, y)) - .12 * np.maximum(y - 1.6, 0) ** 1.5,
                material('rock', rock_mat))
    oru_standing((-.62, .1, 0), hand=(-.02 + .38, -.05, 1.02), n=11000)
    Ember((.62, -.05, 0), face=(-.95, -.22, .20))
    at = V(.05, .1, 0)
    fire(at, 60)
    for k in range(11):
        a = k / 11 * 6.283
        stone(at + V(math.cos(a) * .32, math.sin(a) * .30, .02), rng.uniform(.05, .085), k + 3)
    key((1.4, 3.0, 4.4), 420, (.8, .9, 1), .8, (0, 0, .6))
    key((-2.5, -3.5, 2.6), 60, (.8, .9, 1), 1.5, (0, 0, .6))
    world((.7, .8, 1), .05)
    shoot((0, -6, 1.0), (0, 0, .98), 2 * math.atan(1.22 / 6), aspect=1.0, exposure=.3)


def arthouse():
    """A cold fire seen from straight above. Something small walked away from it."""
    def ash(x, y):
        r = np.hypot(x, y)
        h = .012 * fbm(x * 3, y * 3, octaves=6, seed=2) + .0045 * fbm(x * 26, y * 26, octaves=4, seed=3)
        h = h + .016 * smooth(.62, .1, r) * fbm(x * 9, y * 9, octaves=6, seed=8, ridged=True)
        for i, (px, py, a) in enumerate(PAWS):
            c, s = math.cos(a), math.sin(a)
            u, v = (x - px) * c + (y - py) * s, -(x - px) * s + (y - py) * c
            d = np.minimum.reduce([np.hypot((u + .014) / .046, v / .056)] + [np.hypot((u - f) / .026, (v - w) / .019) for f, w in ((.046, -.058), (.078, -.022), (.078, .022), (.046, .058))])
            h = h - .024 * smooth(1.15, .72, d) + .006 * np.exp(-((d - 1.25) / .16) ** 2)
        return h
    PAWS = [(.30, -.86, -1.05), (.52, -1.04, -.80), (.60, -1.33, -1.10)]
    def dust(node, out):
        c = node('TexCoord').outputs['Object']
        x = node('SeparateXYZ', {0: c})
        m = lambda op, a, b=0.0: node('Math', {0: a, 1: b}, operation=op).outputs[0]
        r = m('SQRT', m('ADD', m('POWER', x.outputs[0], 2.0), m('POWER', x.outputs[1], 2.0)))
        n = node('TexNoise', {'Vector': c, 'Scale': 5.0, 'Detail': 12.0, 'Roughness': .72})
        burnt = node('MapRange', {'Value': m('ADD', r, m('MULTIPLY', m('SUBTRACT', n.outputs[0], .5), .75)), 'From Min': .12, 'From Max': .56}).outputs[0]
        ramp = node('ValToRGB', {'Fac': burnt})
        e = ramp.color_ramp.elements
        e[0].color, e[1].color = (.055, .052, .05, 1), (.60, .555, .49, 1)
        e.new(.35).color = (.20, .19, .18, 1)
        g = node('TexNoise', {'Vector': c, 'Scale': 210.0, 'Detail': 5.0})
        b = node('Bump', {'Height': g.outputs[0], 'Strength': .5, 'Distance': .004})
        out(node('BsdfPrincipled', {'Base Color': ramp.outputs[0], 'Roughness': .95, 'Normal': b.outputs[0]}).outputs[0])
    heightfield('ash', np.linspace(-1.5, 1.5, 1000), np.linspace(-2.3, 2.3, 1500), ash, material('dust', dust))
    for i in range(17):
        a = i / 17 * 6.283 + rng.normal(0, .04)
        if i != 14:                                          # one is missing, where the prints begin
            stone((math.cos(a) * .72, math.sin(a) * .72, .045), rng.uniform(.085, .118), i + 5, .62)
    char = material('coal', solid((.012, .011, .011), .75))
    for i in range(8):
        a = rng.uniform(0, 6.283)
        c, d = V(rng.normal(0, .12), rng.normal(0, .12), .03), V(math.cos(a), math.sin(a), rng.normal(0, .05))
        rod(c - d * rng.uniform(.06, .16), c + d * rng.uniform(.06, .16), rng.uniform(.010, .024), char, seed=i, rough=.5)
    for i in range(260):
        r, a = abs(rng.normal(0, .26)), rng.uniform(0, 6.283)
        stone((r * math.cos(a), r * math.sin(a), .012), .004 + .014 * rng.random() ** 3, i + 60)
        bpy.context.object.data.materials[0] = char
    ball('ember', (.03, .02, .036), .013, material('gold', glow((1, .42, .06), 16)))
    lamp('POINT', (.03, .02, .075), .16, (1, .45, .10), .02)
    lamp('SUN', (-3, 2.0, 1.25), 3.9, (1, .95, .88), .03, (0, 0, 0))
    world((.75, .85, 1), .32)
    shoot((0, -.18, 6.0), (0, -.18, 0), 2 * math.atan(1.75 / 6), exposure=-.35, look='AgX - Base Contrast')


def shades():
    """Oru, on holiday."""
    oru_portrait(shades=True)
    key((1.2, -1.1, .9), 48, (1, .80, .62), .25, (0, 0, 0))
    key((-.9, .9, .6), 22, (1, .15, .62), .4, (0, 0, 0))
    key((-.6, -1.4, .1), 14, (.10, .80, 1), .4, (0, 0, 0))
    world((.6, .5, .9), .2)
    shoot((1.2, -.85, -.02), (0, 0, -.03), .37, aspect=1.2, exposure=.2)


def passenger():
    """Ember, enjoying the wind."""
    Ember(pose='bust', face=(.62, -.78, .08), near=(1, 0, 0), look=(.5, -.86, 0), dense=1.2)
    key((1.0, -1.4, 1.2), 42, (1, .92, .80), .25, (0, 0, .4))
    key((-1.0, .7, .7), 9, (1, .15, .62), .4, (0, 0, .4))
    world((.6, .5, .9), .5)
    shoot((0, -1.2, .46), (0, 0, .43), .40, aspect=1.0, exposure=.2)


globals()[args[4]]()
