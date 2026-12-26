"""Who is in the pictures: Ember in any pose, and Oru."""
from kit import *


def rod(foot, tip, rad, mat, at=(0, 0, 0), seed=0, k=16, m=14, rough=.22):
    """A stick."""
    ax = unit(tip - foot)
    s1 = unit(np.cross(ax, V(0, 0, 1) if abs(ax[2]) < .9 else V(1, 0, 0)))
    s2 = np.cross(ax, s1)
    t, b = np.meshgrid(np.linspace(0, 1, k), np.linspace(0, 2 * math.pi, m, endpoint=False), indexing='ij')
    r = rad * (1 + rough * noise(t * 7 + seed * 9, np.cos(b) * 1.5, seed=seed)) * np.where((t == 0) | (t == 1), .5, 1)
    vs = foot + (tip - foot) * t[..., None] * 1.0 + (s1 * np.cos(b)[..., None] + s2 * np.sin(b)[..., None]) * r[..., None]
    fs = [((j - 1) * m + q, (j - 1) * m + (q + 1) % m, j * m + (q + 1) % m, j * m + q) for j in range(1, k) for q in range(m)]
    return add_mesh('rod', vs.reshape(-1, 3), fs, mat, at)


def spear(foot, tip):
    rod(foot, tip, .0135, material('wood', solid((.16, .095, .05), .6)), k=40, rough=.12)
    stone(tip + unit(tip - foot) * .06, .034, 77)
    p = bpy.context.object
    p.scale, p.rotation_euler = (.75, .35, 2.9), (0, math.atan2((tip - foot)[0], (tip - foot)[2]), .3)


# ---------- Ember ----------
class Ember:
    """A saber-tooth cub. pose: sit | leap | bust; face: where the head points; look: a hint for which side of it is up."""
    GOLD, PALE, INK = V(.56, .285, .095), V(.80, .62, .40), V(.040, .022, .013)

    def __init__(self, at=(0, 0, 0), pose='sit', face=(-.97, .06, .13), snarl=0.0, up=(0, 0, 1), near=(0, -1, 0), step=.0065, dense=1.0, look=None):
        self.at, self.pose, self.snarl = V(*at), pose, snarl
        self.F = unit(V(*face))
        self.S = unit(np.cross(V(*up), self.F))
        if self.S @ V(*near) < 0:
            self.S = -self.S
        self.U = unit(np.cross(self.F, self.S))
        if self.U @ V(*up) < 0:
            self.U = -self.U
        self.SK = {'sit': V(-.015, .085, .455), 'leap': V(.40, 0, .13), 'bust': V(0, 0, .455)}[pose]
        self.gaze = self.F if look is None else unit(V(*look))
        self.fur(step, dense)
        self.fittings()

    def hp(self, f, s, u):
        return self.SK + self.F * f + self.S * s + self.U * u

    def body(self, p):
        SK = self.SK
        if self.pose == 'sit':
            return melt([
                cap(p, (0, -.05, .125), (0, .06, .31), .122, .092),
                ell(p, (.095, .0, .095), (.075, .125, .098)), ell(p, (-.095, .0, .095), (.075, .125, .098)),
                ell(p, (.062, .09, .27), (.052, .06, .085)), ell(p, (-.062, .09, .27), (.052, .06, .085)),
                cap(p, (0, .07, .32), SK, .072, .050),
                cap(p, (.055, .13, .22), (.058, .15, .03), .034, .030), cap(p, (-.055, .13, .22), (-.058, .15, .03), .034, .030),
                ell(p, (.13, .10, .02), (.034, .06, .026)), ell(p, (-.13, .10, .02), (.034, .06, .026)),
            ], .045)
        if self.pose == 'bust':
            return melt([cap(p, SK - self.F * .05 - self.U * .03, SK - self.F * .20 - self.U * .20, .072, .13)], .04)
        s = np.sign(p[..., 1:2])                             # leap, along +x: mirrored left and right, near side a little ahead
        q = np.concatenate([p[..., :1], np.abs(p[..., 1:2]), p[..., 2:]], -1)
        fore, hind = np.where(s[..., 0] < 0, .03, -.03), np.where(s[..., 0] < 0, -.025, .035)
        qf, qh = q - np.stack([fore, 0 * fore, -fore], -1), q - np.stack([hind, 0 * hind, hind], -1)
        return melt([
            cap(p, (-.20, 0, .03), (.02, 0, .035), .092, .088), cap(p, (.02, 0, .035), (.21, 0, .05), .088, .100),
            cap(p, (.22, 0, .07), SK, .078, .058),
            cap(qf, (.22, .06, .01), (.34, .068, -.07), .052, .036), cap(qf, (.34, .068, -.07), (.47, .066, -.055), .034, .029),
            ell(qf, (.495, .066, -.052), (.040, .032, .025)),
            cap(qh, (-.21, .058, .01), (-.33, .070, -.085), .070, .045), cap(qh, (-.33, .070, -.085), (-.45, .068, -.055), .038, .027),
            cap(qh, (-.45, .068, -.055), (-.53, .068, -.115), .026, .025), ell(qh, (-.545, .068, -.125), (.036, .030, .024)),
        ], .035)

    @property
    def tail(self):
        return {'sit': [(0, -.13, .06), (-.10, -.21, .035), (-.21, -.20, .03), (-.30, -.13, .032), (-.355, -.05, .04)],
                'leap': [(-.26, 0, .06), (-.36, 0, .10), (-.45, .01, .17), (-.51, .01, .26), (-.53, 0, .34)], 'bust': []}[self.pose]

    def sdf(self, p):
        hp, n = self.hp, self.snarl
        brow = .040 + .004 * n
        skull = melt([
            ell(self.local(p), (0, 0, 0), (.076, .080, .078)),
            cap(p, hp(.045, 0, .004), hp(.076, 0, -.014), .046, .034),
            cap(p, hp(.04 - .012 * n, 0, -.034 - .046 * n), hp(.070 - .020 * n, 0, -.044 - .064 * n), .028, .022),
            ell(self.local(p), (.035, .042, -.018), (.03, .03, .028)), ell(self.local(p), (.035, -.042, -.018), (.03, .03, .028)),
            ell(self.local(p), (.074, .018, -.016), (.028, .022, .020)), ell(self.local(p), (.074, -.018, -.016), (.028, .022, .020)),
            ell(self.local(p), (.034, .030, brow), (.030, .024, .024)), ell(self.local(p), (.034, -.030, brow), (.030, .024, .024)),
        ], .022)
        q = self.local(p)
        if n:                                                # an open mouth
            skull = np.maximum(skull, -ell(q, (.074, 0, -.050 - .024 * n), (.050, .034, .006 + .033 * n)))
        ears = np.min([np.maximum(self.ear(q, e, 0), -self.ear(q, e, 1)) for e in (1, -1)], axis=0)
        for e in (1, -1):                                    # sockets, and a lid that comes down at the inner corner in anger
            skull = -melt([-skull, np.linalg.norm(q - V(.074, e * .040, .014), axis=-1) - .0165], .006)
        lid = np.min([np.maximum(np.linalg.norm(q - V(.0605, e * .0365, .014), axis=-1) - .0198,
                                 .014 + .009 - .013 * n + (.62 * n) * (q[..., 1] * e - .0365) - q[..., 2]) for e in (1, -1)], axis=0)
        skull = melt([skull, lid], .003)
        parts = [melt([self.body(p), skull], .03), ears]
        if self.tail:
            parts.append(np.min([cap(p, a, b, .030 - .002 * i, .028 - .002 * i) for i, (a, b) in enumerate(zip(self.tail, self.tail[1:]))], axis=0))
        return melt(parts, .014)

    def ear(self, q, side, hollow):
        """A rounded triangle, thin front to back; hollow is the scoop taken out of its front."""
        lay = self.snarl * .035                              # laid back when angry
        a, b = V(-.022, side * .046, .040), V(-.030 - lay, side * .074, .122 - lay * .8)
        k = V(1.9, 1, 1)
        if hollow:
            a, b = a + V(.017, side * .004, .010), b + V(.013, side * .001, -.012)
        return cap(q * k, a * k, b * k, .036 - .009 * hollow, .011 - .003 * hollow) / 1.5

    def local(self, p):
        rel = p - self.SK
        return np.stack([rel @ self.F, rel @ self.S, rel @ self.U], -1)

    def coat(self, p):
        x, y, z = p.T
        f, s_, u = self.local(p).T
        rho = np.sqrt(f * f + s_ * s_ + u * u)
        headness = smooth(.105, .085, rho)
        along = z - y * .35 + .10 * np.abs(x) if self.pose != 'leap' else x * .95 + .30 * np.abs(z - .08)
        wob = fbm(x * 9, y * 9, z * 9, octaves=3, seed=14)
        s = np.sin(along * 128 + wob * 4.6) + .35 * wob
        body = smooth(.50, .85, s) * smooth(-.55, .1, noise(x * 11, y * 11, z * 11, seed=15) + .25)
        crown = smooth(.45, .8, np.cos(s_ * 235 + wob * .6)) * smooth(.018, .036, u) * smooth(.075, .045, f - .25 * u)
        cheek = smooth(.4, .8, np.sin(u * 190 + np.abs(s_) * 60 + 1 + wob)) * smooth(.046, .062, np.abs(s_)) * smooth(.05, .02, u) * smooth(.06, .03, f)
        side = smooth(.35, .75, np.sin(f * 150 + u * 40 + wob * 1.5)) * smooth(.03, -.01, f)
        hs = np.maximum(np.maximum(crown, cheek), side * .9)
        ta = np.zeros_like(x)
        if self.pose == 'sit':
            ta = smooth(.2, .6, np.sin(x * 95)) * (z < .075) * (y < -.05) * (x < -.03)
        elif self.pose == 'leap':
            body = body * smooth(-.075, .0, z + .02 * wob)   # pale belly and legs with bands
            legs = (z < -.03) * smooth(.45, .85, np.sin(x * 105 + wob * 2))
            ta = np.maximum(smooth(.2, .6, np.sin((x + z) * 95)) * (x < -.33) * (z > .08), legs * .85)
        dark = np.maximum(body * (1 - headness), np.maximum(hs * headness * .92, ta))[:, None]
        eyeglow = np.exp(-(((np.abs(s_) - .032) / .017) ** 2 + ((u - .034) / .010) ** 2)) * (f > .02) * .8
        lite = np.maximum.reduce([smooth(.050, .078, f) * smooth(.012, -.012, u) * headness, smooth(-.02, -.045, u) * headness * (f > 0), eyeglow])
        if self.pose == 'sit':
            lite = np.maximum(lite, smooth(.09, .02, z) * .35 * (np.abs(x) > .1))
        if self.pose == 'leap':
            lite = np.maximum(lite, smooth(-.02, -.07, z) * (np.abs(x) < .3) * .8)
        if self.pose == 'bust':
            lite = np.maximum(lite, smooth(.40, .33, z) * smooth(.07, .02, np.abs(s_)))
        lite = lite[:, None]
        base = (self.GOLD * (1 - lite) + self.PALE * lite) * (1 + .20 * wob[:, None])
        return base * (1 - dark) + self.INK * dark

    def fur(self, step, dense):
        lo, hi = {'sit': ((-.44, -.30, -.03), (.24, .26, .62)), 'leap': ((-.64, -.17, -.21), (.62, .17, .42)),
                  'bust': ((-.24, -.24, .16), (.24, .24, .64))}[self.pose]
        pts, quads = mesh_of(self.sdf, lo, hi, step)
        tint = self.coat(pts) * .5
        q = self.local(pts)
        self.mouth = lambda q: (np.abs(q[:, 1]) < .036) & (q[:, 0] > .018) & (np.abs(q[:, 2] + .050 + .024 * self.snarl) < .004 + .034 * self.snarl) \
            & (ell(q, (.074, 0, -.050 - .024 * self.snarl), (.050, .034, .006 + .033 * self.snarl)) < .003)
        if self.snarl:
            tint[self.mouth(q)] = V(.20, .018, .022)
        ear = lambda q: (self.ear(q, 1, 1) < .003) | (self.ear(q, -1, 1) < .003)
        tint[ear(q)] = V(.36, .15, .12)
        for e in (1, -1):
            tint[np.linalg.norm(q - V(.062, e * .0370, .014), axis=1) < .0215] = V(.012, .008, .006)
        add_mesh('cub', pts, quads, UNDER, self.at, tint)
        p = roots(pts, quads, int(26000 * HAIR * dense))
        p = p[p[:, 2] > 0] if self.pose == 'sit' else p
        q = self.local(p)
        ok = np.ones(len(p), bool)
        if self.snarl:
            ok &= ~self.mouth(q)
        for s in (1, -1):                                    # no fur over the eyes
            ok &= np.linalg.norm(q - V(.066, s * .038, .014), axis=1) > .0205
        ok &= np.linalg.norm(q - V(.108, 0, .000), axis=1) > .013
        ok &= ~(ear(q) & (rng.random(len(p)) > .25))
        p, q = p[ok], q[ok]
        rho = np.linalg.norm(q, axis=1)
        onhead = smooth(.105, .085, rho)
        back = -self.F + (0 if self.snarl else -.35) * self.U
        out = self.S[None] * np.sign(q[:, 1:2]) * np.minimum(np.abs(q[:, 1:2]) * 14, .9)
        lie = V(0, -.35, -1) if self.pose == 'sit' else V(-1, 0, -.22) if self.pose == 'leap' else -self.U
        comb = np.where(onhead[:, None] > .5, back + out + self.U * np.clip(q[:, 2:] * 10, -1, .8), lie)
        tail = np.zeros(len(p), bool)
        if self.pose == 'sit':
            tail = (p[:, 2] < .08) & (p[:, 1] < -.10)
            comb = np.where(tail[:, None], V(-1, .2, 0), comb)
        elif self.pose == 'leap':
            tail = (p[:, 0] < -.33) & (p[:, 2] > .07)
            comb = np.where(tail[:, None], V(-.6, 0, .8), comb)
        muzzle = smooth(.045, .080, q[:, 0]) * onhead
        ln = (.020 + .012 * rng.random(len(p))) * (1 - .84 * muzzle) * (1 - .40 * onhead) * np.where(tail, 1.3, 1)
        ln = ln * (1 - .6 * onhead * (q[:, 2] < -.045) * (q[:, 0] > .015) * (np.abs(q[:, 1]) < .04))
        ruff = onhead * smooth(.05, .07, np.abs(q[:, 1])) * smooth(.02, -.03, q[:, 2])
        ln = ln * (1 + .9 * ruff)
        g = grow(self.sdf, p, comb, ln, .38, k=6, gravity=.05, wild=.16)
        h = children(g, 14, .0026, .62, .0006)
        tone = np.repeat(self.coat(p), 14, 0)[:, None, :] * jitter(len(h), 6, .16) * np.linspace(.75, 1.2, 6)[None, :, None]
        add_hair('cubfur', h, taper(6, .00024), np.clip(tone, .004, .95), FUR, self.at)

    def fittings(self):
        hp, n, at = self.hp, 26, self.at
        base = [hp(.088 + rng.uniform(-.012, .01), s * .030, -.014 + rng.uniform(-.008, .006)) for s in (1, -1) for _ in range(n // 2)]
        way = [self.S * s * .8 + self.F * rng.uniform(-.1, .5) + self.U * rng.uniform(-.45, .25) for s in (1, -1) for _ in range(n // 2)]
        t = np.linspace(0, 1, 6)[None, :, None]
        wh = np.array(base)[:, None] + unit(np.array(way))[:, None] * t * .085 + V(0, 0, -.022) * t ** 2
        add_hair('whiskers', wh, taper(6, .00035), np.full((n, 6, 3), .85), FUR, at)
        ivory = material('ivory', solid((.80, .69, .49), .22, **{'Subsurface Weight': .2, 'Subsurface Radius': (.01, .006, .003)}))
        black = material('black', solid((.006, .005, .005), .12))
        for s in (1, -1):
            self.fang(hp(.092, s * .022, -.028), .066, .0092, ivory)
            if self.snarl:
                self.fang(hp(.070 - .016 * self.snarl, s * .014, -.052 - .055 * self.snarl), -.030, .0056, ivory)
                for k in range(3):
                    self.fang(hp(.104, s * (.004 + .005 * k), -.030), .010, .0030, ivory)
            self.eye(s, black)
        ball('nose', at + hp(.109, 0, .002), .0100, material('nose', solid((.045, .016, .014), .22)), (1.0, 1.3, .8))

    def fang(self, c0, ln, rad, mat):
        k, m = 14, 12
        t, a = np.meshgrid(np.linspace(0, 1, k), np.linspace(0, 2 * math.pi, m, endpoint=False), indexing='ij')
        c = c0 - self.U * (ln * t)[..., None] - self.F * (.016 * t * t * ln / .066)[..., None]
        r = rad * (1 - t) ** .62 + .0004
        vs = c + (self.F * np.cos(a)[..., None] * 1.25 + self.S * np.sin(a)[..., None] * .8) * r[..., None]
        fs = [((i - 1) * m + j, (i - 1) * m + (j + 1) % m, i * m + (j + 1) % m, i * m + j) for i in range(1, k) for j in range(m)]
        add_mesh('fang', vs.reshape(-1, 3), fs, mat, self.at)

    def eye(self, s, black):
        """Amber with a slit, dark round the rim, wet."""
        def iris(node, out):
            c = node('TexCoord').outputs['Object']
            x = node('SeparateXYZ', {0: c})
            m = lambda op, a, b=0.0: node('Math', {0: a, 1: b}, operation=op).outputs[0]
            r = m('SQRT', m('ADD', m('POWER', x.outputs[0], 2.0), m('POWER', x.outputs[1], 2.0)))
            slit = m('ADD', m('POWER', m('DIVIDE', x.outputs[0], .0030), 2.0), m('POWER', m('DIVIDE', x.outputs[1], .0095), 2.0))
            ramp = node('ValToRGB', {'Fac': m('DIVIDE', r, .0165)})
            e = ramp.color_ramp.elements
            e[0].color, e[0].position, e[1].color, e[1].position = (.95, .62, .10, 1), .25, (.012, .006, .003, 1), .86
            e.new(.70).color = (.62, .22, .02, 1)
            col = node('Mix', {'Factor': node('MapRange', {'Value': slit, 'From Min': .8, 'From Max': 1.15}).outputs[0],
                               6: (.003, .002, .002, 1), 7: ramp.outputs[0]}, data_type='RGBA').outputs[2]
            out(node('BsdfPrincipled', {'Base Color': col, 'Roughness': .25, 'Coat Weight': 1.0, 'Coat Roughness': .02}).outputs[0])
        at = self.at + self.hp(.0605, s * .0365, .014)
        ob = ball('eye', at, .0175, material('iris', iris))
        ob.location = tuple(at)
        # the ball's own +z looks where the cub looks; most of the way to its side of the head
        z = unit(self.gaze * .82 + self.S * s * .34)
        x = unit(np.cross(self.U, z))
        from mathutils import Matrix
        ob.rotation_euler = Matrix(np.stack([x, np.cross(z, x), z], 1).tolist()).to_euler()


# ---------- Oru ----------
def pelt(p, a=V(.085, .048, .026), b=V(.25, .15, .082), c=V(.46, .33, .20)):
    s = noise(p[:, 0] * 4.2, p[:, 1] * 4.2, p[:, 2] * 3.4, seed=3)
    s2 = noise(p[:, 0] * 14, p[:, 1] * 14, p[:, 2] * 9, seed=5)
    m = smooth(-.35, .35, s)[:, None]
    return (a * (1 - m) + b * m) * (1 + .4 * s2[:, None]) + c * (smooth(.45, .8, s2) * .4)[:, None]


def shaggy(name, f, lo, hi, at, n, length=(.045, .040), step=.010, per=16):
    """Wrap a shape in the cloak's pelts."""
    pts, quads = mesh_of(f, lo, hi, step)
    add_mesh(name, pts, quads, UNDER, at, pelt(pts) * .35)
    p = roots(pts, quads, int(n * HAIR))
    p = p[p[:, 2] > lo[2] + .04]
    side = noise(p[:, 0] * 4, p[:, 1] * 4, p[:, 2] * 4, seed=12)[:, None]
    g = grow(f, p, V(0, 0, -1) + V(.6, 0, 0) * side, length[0] + length[1] * rng.random(len(p)), .42, gravity=.12, wild=.22)
    h = children(g, per, .0050, .80, .0011)
    tone = np.repeat(pelt(p), per, 0)[:, None, :] * jitter(len(h), 8, .28) * np.linspace(.65, 1.45, 8)[None, :, None]
    add_hair(name + 'fur', h, taper(8, .00034), np.clip(tone, .004, .9), FUR, at)


def mane(f, p, centre, at, length, color=V(.060, .030, .016), per=15, k=16, lift=.34, gravity=.34, wild=.13, spread=.0045):
    """Long tangled hair from the given roots, falling over whatever f is."""
    away = unit((p - centre) * V(1, 1, 0) + 1e-6) * .55 + V(0, 0, -.70)
    g = grow(f, p, away, length[0] + length[1] * rng.random(len(p)) ** 1.5, lift, k=k, gravity=gravity, wild=wild)
    h = children(g, per, spread, .72, .0011)
    add_hair('locks', h, taper(k, .00030), np.clip(np.tile(color, (len(h), k, 1)) * jitter(len(h), k, .35), .004, .9), LOCKS, at)


def oru_standing(at, hand=(.36, -.05, 1.02), n=9000):
    """Seen from behind (+y is where he looks), a spear in his right hand."""
    HEAD = V(.0, .03, 1.62)
    limbs = lambda p: melt([
        cap(p, (.10, .0, .86), (.12, .02, .47), .085, .058), cap(p, (.12, .02, .47), (.13, -.02, .06), .055, .040), ell(p, (.135, .05, .035), (.05, .13, .045)),
        cap(p, (-.10, .0, .86), (-.13, .05, .47), .085, .058), cap(p, (-.13, .05, .47), (-.15, .03, .06), .055, .040), ell(p, (-.155, .10, .035), (.05, .13, .045)),
        cap(p, (.20, .0, 1.38), (.30, -.06, 1.12), .055, .044), cap(p, (.30, -.06, 1.12), hand, .042, .032), ell(p, hand, (.045, .045, .05)),
        cap(p, (-.20, .0, 1.38), (-.27, -.03, 1.10), .055, .044), cap(p, (-.27, -.03, 1.10), (-.25, .06, .86), .042, .032), ell(p, (-.25, .07, .82), (.035, .045, .055)),
        cap(p, (0, .01, 1.40), HEAD, .062, .058)], .03)
    coat = lambda p: np.maximum(melt([ell(p, (0, .0, 1.24), (.225, .135, .24)), ell(p, (0, 0, .92), (.20, .15, .30)), cap(p, (-.17, 0, 1.40), (.17, 0, 1.40), .075, .075)], .07),
                                .66 + .05 * np.sin(p[..., 0] * 40) - p[..., 2])
    head = lambda p: melt([ell(p, HEAD, (.092, .112, .125)), cap(p, (.0, .01, 1.40), HEAD, .058, .055)], .03)
    pts, quads = mesh_of(limbs, (-.42, -.22, -.03), (.46, .28, 1.75), .010)
    grime = .75 + .35 * fbm(pts[:, 0] * 14, pts[:, 1] * 14, pts[:, 2] * 9, seed=33)[:, None]
    add_mesh('limbs', pts, quads, material('skin', skin), at, V(.27, .135, .078) * grime)
    wraps = lambda p: np.min([cap(p, (.121, .012, .43), (.13, -.02, .07), .070, .058), cap(p, (-.131, .048, .43), (-.15, .03, .07), .070, .058),
                              cap(p, (.310, -.058, 1.09), (hand[0] - .012, hand[1], hand[2] + .02), .050, .044),
                              cap(p, (-.268, -.020, 1.06), (-.253, .045, .90), .050, .044),
                              ell(p, (.135, .05, .045), (.062, .14, .055)), ell(p, (-.155, .10, .045), (.062, .14, .055))], axis=0)
    shaggy('wraps', wraps, (-.42, -.24, -.03), (.50, .30, 1.2), at, n * .55, (.022, .025), .009, 14)
    shaggy('coat', coat, (-.34, -.26, .60), (.34, .26, 1.56), at, n, (.04, .05))
    pts, quads = mesh_of(head, (-.16, -.14, 1.36), (.16, .2, 1.8), .008)
    add_mesh('head', pts, quads, UNDER, at, np.tile(V(.05, .026, .014), (len(pts), 1)))
    p = roots(pts, quads, int(4200 * HAIR))
    p = p[(p[:, 2] > 1.57) & ~((p[:, 1] > HEAD[1] + .055) & (p[:, 2] < HEAD[2] + .045))]
    mane(lambda q: np.minimum(coat(q) - .018, head(q)), p, HEAD, at, (.18, .16))
    spear(V(*at) + V(hand[0] + .05, hand[1], 0), V(*at) + V(hand[0] - .03, hand[1] + .02, 1.95))


def skin(node, out):
    """Weathered: blotched, pored, a little light under the surface."""
    c = node('TexCoord').outputs['Object']
    t = node('Attribute', attribute_name='tint').outputs['Color']
    n1 = node('TexNoise', {'Vector': c, 'Scale': 38.0, 'Detail': 6.0})
    pores = node('TexVoronoi', {'Vector': c, 'Scale': 620.0})
    lines = node('TexNoise', {'Vector': node('Mapping', {'Vector': c, 'Scale': (60.0, 60.0, 260.0)}).outputs[0], 'Detail': 8.0, 'Roughness': .7})
    b1 = node('Bump', {'Height': pores.outputs[0], 'Strength': .25, 'Distance': .0006})
    b2 = node('Bump', {'Height': lines.outputs[0], 'Strength': .45, 'Distance': .0016, 'Normal': b1.outputs[0]})
    mix = node('Mix', {'Factor': node('MapRange', {'Value': n1.outputs[0], 'From Min': .4, 'From Max': .7, 'To Max': .55}).outputs[0],
                       6: t, 7: (.30, .095, .045, 1)}, data_type='RGBA').outputs[2]
    out(node('BsdfPrincipled', {'Base Color': mix, 'Roughness': .46, 'Normal': b2.outputs[0], 'Subsurface Weight': .12,
                                'Subsurface Radius': (.012, .004, .002), 'Subsurface Scale': .5}).outputs[0])
