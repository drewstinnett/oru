"""Value noise on numpy arrays, shared by the scene and the sky."""
import numpy as np


def _hash(*ints):
    h = np.zeros_like(ints[0], dtype=np.uint32)
    for k, i in zip((374761393, 668265263, 2147483647, 1274126177), ints):
        h = (h ^ (i.astype(np.int64) & 0xffffffff).astype(np.uint32) * np.uint32(k)) * np.uint32(2654435761)
        h ^= h >> np.uint32(15)
    return h.astype(np.float64) / 4294967295.0


def noise(*xs, seed=0):
    """Smooth value noise in -1..1 for any number of coordinates up to 3."""
    xs = np.broadcast_arrays(*[np.asarray(x, dtype=np.float64) for x in xs])
    lo = [np.floor(x).astype(np.int64) for x in xs]
    fr = [x - l for x, l in zip(xs, lo)]
    fr = [f * f * f * (f * (f * 6 - 15) + 10) for f in fr]
    out = np.zeros_like(xs[0])
    for c in range(1 << len(xs)):
        w, idx = 1.0, []
        for a in range(len(xs)):
            bit = c >> a & 1
            w = w * (fr[a] if bit else 1 - fr[a])
            idx.append(lo[a] + bit)
        out += w * _hash(*idx, np.full_like(lo[0], seed))
    return out * 2 - 1


def fbm(*xs, octaves=5, seed=0, gain=0.5, ridged=False):
    total, amp, norm = 0.0, 1.0, 0.0
    for o in range(octaves):
        n = noise(*[np.asarray(x) * 2.03 ** o + o * 17.3 for x in xs], seed=seed + o)
        total = total + amp * ((1 - 2 * np.abs(n)) if ridged else n)
        norm += amp
        amp *= gain
    return total / norm


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
