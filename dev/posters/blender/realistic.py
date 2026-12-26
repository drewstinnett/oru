"""The realistic poster's foreground, built from nothing: two figures, a fire, a valley. The sky is sky.py's.
Usage: Blender -b --python realistic.py -- out.png width samples [hair 0..1]"""
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import *

FIRE = V(-.02, 1.0, .0)
ORU, EMB = V(-.36, 0, 0), V(.36, .02, 0)

oru_seated(ORU)
cub = Ember(EMB, face=(-.90, -.40, .12))


# ---------- ground ----------
def level(x, y):
    h = .05 * fbm(x * .9, y * .9, octaves=4, seed=50) + .022 * fbm(x * 5, y * 5, octaves=5, seed=52, ridged=True)
    near = smooth(.75, .30, np.hypot(x - ORU[0], y)) + smooth(.5, .2, np.hypot(x - EMB[0], y)) + smooth(.7, .3, np.hypot(x - FIRE[0], y - FIRE[1]))
    h = h * (1 - .85 * np.clip(near, 0, 1))
    return h - .055 * np.maximum(-y - .9, 0) - .16 * np.maximum(y - 1.9, 0) ** 1.6


heightfield('ground', np.linspace(-3.4, 3.4, 460), np.linspace(-4.6, 6, 700), level, ROCK)


for i in range(13):
    a = i / 13 * 2 * math.pi + rng.normal(0, .06)
    c = FIRE + V(math.cos(a) * .33, math.sin(a) * .30, .025)
    stone(c, rng.uniform(.055, .085), i + 1)
for i in range(330):
    x, y = rng.uniform(-2, 2), rng.uniform(-3.3, 2.4)
    r = .010 + .055 * rng.random() ** 5
    if min(np.hypot(x - ORU[0], y) - .5, np.hypot(x - EMB[0] + .05, y) - .36, np.hypot(x - FIRE[0], y - FIRE[1]) - .42) > r:
        stone((x, y, level(V(x), V(y))[0] + r * .15), r, i + 40)

# dry grass, thicker near the lens where it falls out of focus
def grass(n, xs, ys, hmin, hmax):
    tx, ty = rng.uniform(*xs, n), rng.uniform(*ys, n)
    keep = (noise(tx * 1.6, ty * 1.6, seed=90) > -.05) & (np.hypot(tx - ORU[0], ty) > .52) & (np.hypot(tx - EMB[0] + .06, ty) > .40) \
        & (np.hypot(tx - FIRE[0], ty - FIRE[1]) > .55)
    tx, ty = np.repeat(tx[keep], 22), np.repeat(ty[keep], 22)
    m = len(tx)
    tx, ty = tx + rng.normal(0, .022, m), ty + rng.normal(0, .022, m)
    ln, a, lean = rng.uniform(hmin, hmax, m), rng.uniform(0, 6.28, m), rng.gamma(2, .16, m)
    t = np.linspace(0, 1, 6)[None, :]
    P = np.stack([tx[:, None] + np.cos(a)[:, None] * lean[:, None] * ln[:, None] * t ** 1.8 + .02 * t,
                  ty[:, None] + np.sin(a)[:, None] * lean[:, None] * ln[:, None] * t ** 1.8,
                  level(tx, ty)[:, None] - .01 + ln[:, None] * t * (1 - .25 * lean[:, None] * t)], -1)
    add_hair('grass', P, taper(6, .0011), np.tile(V(.26, .19, .085), (m, 6, 1)) * jitter(m, 6, .3).clip(.4, 1.5), FUR)
grass(int(620 * HAIR), (-1.9, 1.9), (-3.0, 2.3), .05, .17)


# ---------- the valley and the mountain ----------
def valley(x, y):
    base = -330 + 130 * fbm(x / 900, y / 900, octaves=7, seed=70, ridged=True) + 40 * fbm(x / 160, y / 160, octaves=5, seed=71)
    base += 250 * smooth(1200, 2600, np.abs(x)) + 190 * smooth(4200, 6800, y)
    r = np.hypot(x - VOLC[0], (y - VOLC[1]))
    a = np.arctan2(y - VOLC[1], x - VOLC[0])
    cone = VOLC[2] - 1450 * (1 - np.exp(-r / 1450)) * (1 + .05 * noise(np.cos(a) * 2, np.sin(a) * 2, seed=73)) + 60 * fbm(np.cos(a) * 7, np.sin(a) * 7, r / 700, seed=74, ridged=True) * smooth(20, 700, r) + 14 * fbm(x / 70, y / 70, octaves=5, seed=75) * smooth(40, 300, r)
    cone = np.where(r < 62, np.minimum(cone, VOLC[2] - 62 - .7 * (62 - r)), cone)
    k = 60
    m = np.clip(.5 + .5 * (cone - base) / k, 0, 1)
    return base * (1 - m) + cone * m + k * m * (1 - m)


CAM = V(0, -5.0, .56)
AIM = V(0, 0, .93)
VFOV = 2 * math.atan(1.68 / 5)
# sky.py puts the crater at (.285 W, .640 W): turn that into a direction, then a place 7 km out
fw = unit(AIM - CAM)
rt = unit(np.cross(fw, V(0, 0, 1)))
upv = np.cross(rt, fw)
hh = math.tan(VFOV / 2)
ray = fw + rt * (.285 - .5) / .75 * hh + upv * (.75 - .640) / .75 * hh
VOLC = CAM + ray / ray[1] * 7000
VOLC[2] += 62


def far_mat(node, out):
    c = node('TexCoord')
    n = node('TexNoise', {'Vector': c.outputs['Object'], 'Scale': .012, 'Detail': 12.0, 'Roughness': .7})
    ramp = node('ValToRGB', {'Fac': n.outputs[0]})
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (.025, .03, .035, 1), (.12, .12, .125, 1)
    s = node('BsdfPrincipled', {'Base Color': ramp.outputs[0], 'Roughness': 1.0})
    d = node('CameraData')
    f = node('MapRange', {'Value': d.outputs['View Distance'], 'From Min': 600.0, 'From Max': 11000.0, 'To Min': .0, 'To Max': .62})
    haze = node('Emission', {'Color': (.018, .030, .043, 1), 'Strength': .6})
    out(node('MixShader', {0: f.outputs[0], 1: s.outputs[0], 2: haze.outputs[0]}).outputs[0])


heightfield('valley', np.linspace(-3400, 3400, 620), np.linspace(500, 9000, 760), valley, material('far', far_mat))


# ---------- fire, sparks, his spear ----------
fire(FIRE)
spear(V(-.86, .12, -.03), V(-.79, .16, 1.22))
SPARK = material('spark', glow((1, .27, .04), 22))
for i in range(75):
    t = rng.random() ** 2.6
    c = FIRE + V(.05 + .30 * t + rng.normal(0, .07 + .30 * t), rng.normal(0, .1 + .25 * t), .3 + 1.7 * t)
    ball('spark', c, rng.uniform(.0005, .0014), SPARK, (1, 1, rng.uniform(1, 3.5)))


lamp('AREA', (-.02, -.75, .42), .55, (1, .50, .20), .35, tuple(EMB + cub.SK))          # bounce, so the cub's face reads
lamp('SUN', (-7, -3, 4.5), .42, (.50, .68, 1), .03, (0, 0, 0))         # a low moon behind the lens, to the left
lamp('AREA', (-2.6, -3.2, 2.6), 34, (.45, .62, 1), 2.2, (-.1, 0, .4))
world((.20, .32, .55), .022)
shoot(CAM, AIM, VFOV, focus=4.95, fstop=1.8, exposure=.35)
