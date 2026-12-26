"""Paints the night sky behind the realistic poster. Usage: Blender -b --python sky.py -- out.png width"""
import os
import sys
import bpy
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from noise import fbm, smooth

out, W = sys.argv[-2], int(sys.argv[-1])
H = W * 3 // 2
rng = np.random.default_rng(11)
y, x = np.mgrid[0:H, 0:W] / W           # x 0..1, y 0..1.5 downward
rgb = lambda *c: np.array(c)[None, None, :]
E = lambda a: a[..., None]

# airglow: deep blue overhead, a little green-brown near the horizon
g = smooth(0.0, 0.85, y)
sky = rgb(.0025, .0045, .011) * E(1 - g) + rgb(.012, .019, .029) * E(g)
sky = sky + rgb(.010, .017, .010) * E(smooth(.45, .8, y) * (.7 + .3 * fbm(x * 3, y * 7, seed=5)))

# the Milky Way, leaning from lower left to upper right
ang = np.radians(-62)
u = (x - .56) * np.cos(ang) + (y - .36) * np.sin(ang)
v = -(x - .56) * np.sin(ang) + (y - .36) * np.cos(ang)
v = v + .03 * fbm(u * 3, v * 3, seed=21)
core = np.exp(-((u + .22) / .34) ** 2)
band = np.exp(-(v / (.085 + .055 * core)) ** 2) * (.45 + .75 * core)
cloud = .5 + .5 * fbm(u * 7, v * 9, octaves=7, seed=31, gain=.6)
dust = fbm(u * 4 + .4 * fbm(u * 9, v * 9, seed=3), v * 11, octaves=7, seed=41, gain=.58)
lane = smooth(-.05, .42, dust + .55 * np.exp(-((v - .012) / .032) ** 2) - .12)
glow = band * (.12 + 1.75 * cloud ** 2.1) * (1 - .86 * lane)
warm = E(np.clip(core * 1.1, 0, 1))
sky = sky + E(glow) * (rgb(.175, .130, .095) * warm + rgb(.055, .062, .088) * (1 - warm))
neb = np.exp(-(v / .05) ** 2) * smooth(.35, .7, fbm(u * 13, v * 13, seed=77) + .25 * core)
sky = sky + E(neb) * rgb(.022, .006, .010)

# stars: many faint, few bright, crowded along the band
def put(n, lo, hi, power, follow):
    px, py = rng.random(n) * W, rng.random(n) * H
    dens = glow[py.astype(int), px.astype(int)]
    keep = rng.random(n) < (1 - follow) + follow * np.clip(dens * 1.6, 0, 1)
    px, py = px[keep], py[keep]
    f = lo * (1 - rng.random(len(px))) ** (-1 / power)
    f = np.minimum(f, hi)
    t = rng.normal(0, 1, len(px))
    col = np.stack([1 + .22 * t, 1 + 0 * t, 1 - .25 * t], 1).clip(.45, 1.6)
    s = np.clip(W / 1200, .3, 4) * (.50 + .16 * np.log1p(f * 2))
    for j in range(-4, 5):
        for i in range(-4, 5):
            ix, iy = px.astype(int) + i, py.astype(int) + j
            ok = (ix >= 0) & (ix < W) & (iy >= 0) & (iy < H)
            d2 = (ix + .5 - px) ** 2 + (iy + .5 - py) ** 2
            a = f * np.exp(-d2 / (2 * s * s))
            np.add.at(sky, (iy[ok], ix[ok]), (a[:, None] * col)[ok])
put(150000, .012, .25, 1.7, .93)
put(8000, .03, .8, 1.5, .75)
put(260, .2, 3.5, 1.5, .1)

# the one warm star
r = np.hypot(x - .715, y - .245) * 1200
sky = sky + E(5 * np.exp(-(r / 3.0) ** 2) + .26 / (1 + (r / 7) ** 2.3) + .022 * np.exp(-(r / 85) ** 2)) * rgb(1, .60, .24)

# the mountain breathing: a plume lit from below, drifting right; its foot is the crater the scene puts there
cx, cy = .285, .640
h = np.clip(cy - y, 0, None)
mid = cx + .55 * h ** 1.35 + .02 * fbm(y * 6, x * 0, seed=9)
wid = .010 + .27 * h ** .95
wx, wy = x - .5 * h, y + 0
q = fbm(wx * 9 + .5 * fbm(wx * 7, wy * 7, seed=61), wy * 9, octaves=7, seed=60, gain=.55)
d = np.abs(x - mid) / wid
plume = smooth(1.15, .25, d + .75 * q) * smooth(-.004, .004, cy - y) * smooth(.42, .08, h)
lit = np.exp(-h / .055)
shade = .55 + .6 * fbm(wx * 14 + .1, wy * 14, octaves=6, seed=66)
pc = rgb(.020, .021, .026) * E(shade) + rgb(1.0, .22, .045) * E(lit * np.clip(shade, .15, 2) * .62)
sky = sky * E(1 - .93 * plume) + pc * E(plume)
rr = np.hypot((x - cx) * 1.0, (y - cy) * 1.25)
sky = sky + E(.10 * np.exp(-(rr / .07) ** 1.4) + .025 * np.exp(-rr / .13)) * rgb(1, .26, .06)

a = np.ones((H, W, 4), np.float32)
v = np.clip(1 - np.exp(-sky * 2.3), 0, 1)
a[..., :3] = np.where(v < .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-6) ** (1 / 2.4) - .055)
im = bpy.data.images.new('sky', W, H)
im.pixels.foreach_set(a[::-1].ravel())
im.filepath_raw, im.file_format = out, 'PNG'
im.save()
