# hall.py: the great hall (the classroom), its classmates and the dragon projector.
#   python hall.py [draft]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

D, H = 10.0, 2.9            # the floor line at y = 620 px; horizon at 330 px
WALL = 10.7                 # back wall depth, so it meets the floor at about 470 px
K = D / (D + WALL)          # scale of things on the back wall
DOOR_X, SEAT_X = (115 - 640) / 100, (700 - 640) / 100
SX = 9.0                    # side walls


def wx(px): return (px - 640) / 100 / K          # pixel -> x on the back wall
def wz(px): return H + (330 - px) / 100 / K      # pixel -> z on the back wall


_L = {}


def arch_window(cx, z0, w, h, place, col):
    """A pointed stained-glass window; place(u, d, z) puts it on a wall."""
    n = 10
    prof = [(-w / 2, z0), (w / 2, z0), (w / 2, z0 + h * .62)]
    for i in range(1, n): a = i / n; prof.append((w / 2 - w / 2 * (a ** 1.7), z0 + h * .62 + h * .38 * math.sin(a * math.pi / 2)))
    prof.append((0, z0 + h))
    prof += [(-x, z) for x, z in reversed(prof[2:-1])]
    ob = mesh('win', [place(cx + x, -.10, z) for x, z in prof], [tuple(range(len(prof)))], col)
    ob.data.materials[0] = col
    lead = IRON(); pale = mat('trimstone', (.46, .40, .36), .8, noise=.4, nscale=4, bump=.4, bscale=14, island=.2)
    pts = [place(cx + x * 1.08, -.14, z0 + (z - z0) * 1.03 - .03) for x, z in prof]
    for a, b in zip(pts, pts[1:] + pts[:1]): tube('wt', a, b, .11, .11, pale, n=10)
    for fx in (-.17, .17): tube('ld', place(cx + fx * w, -.13, z0), place(cx + fx * w, -.13, z0 + h * .86), .025, .025, lead, n=6)
    for k in range(1, 8):
        zz = z0 + h * k / 8.5
        ww = w / 2 * (1 if k < 6 else .72 if k == 6 else .5)
        tube('ld', place(cx - ww, -.13, zz), place(cx + ww, -.13, zz), .02, .02, lead, n=6)


def glass_mat():
    m = bpy.data.materials.new('stained'); m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    N.clear()
    tc = N.new('ShaderNodeTexCoord'); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 2.1
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'
    cols = [(.02, .10, .75), (.05, .35, .9), (.6, .03, .10), (.02, .2, .6), (.9, .45, .06), (.03, .3, .45), (.25, .05, .55)]
    e = r.color_ramp.elements
    e[0].color = (*cols[0], 1); e[1].position = 1 / 7; e[1].color = (*cols[1], 1)
    for i in range(2, 7): q = e.new(i / 7); q.color = (*cols[i], 1)
    em = N.new('ShaderNodeEmission'); em.inputs[1].default_value = 1.0; o = N.new('ShaderNodeOutputMaterial')
    Lk.new(tc.outputs['Object'], v.inputs['Vector']); Lk.new(v.outputs['Color'], r.inputs['Fac'])
    Lk.new(r.outputs['Color'], em.inputs[0]); Lk.new(em.outputs[0], o.inputs[0])
    _L['glass'] = em
    return m


def chandelier(x, y, z, r, top):
    e = empty('chan', loc=(x, y, z))
    lathe('cw', [(r, -.05), (r + .05, -.05), (r + .05, .05), (r, .05), (r, -.05)], DARKWOOD(), e, 40, cap=False)
    lathe('cb', [(r + .05, -.02), (r + .06, -.02), (r + .06, .02), (r + .05, .02)], GOLD(), e, 40, cap=False)
    for i in range(4): a = i * math.pi / 2 + .4; tube('ch', (r * math.cos(a), r * math.sin(a), 0), (0, 0, 1.0), .015, .015, IRON(), e, 6)
    tube('ch', (0, 0, 1), (0, 0, top - z), .02, .02, IRON(), e, 6)
    wax = mat('wax', (.85, .72, .5), .5, sub=.3)
    for i in range(10):
        a = i * TAU_ / 10
        p = (r * 1.03 * math.cos(a), r * 1.03 * math.sin(a))
        tube('cd', (*p, .05), (*p, .24), .035, .032, wax, e, 10)
        sphere('fl', .04, _L['flame'], e, (*p, .32), (.7, .7, 1.9), 10)
    l = point((0, 0, .5), (1, .52, .2), 1, .5, e)
    _L['chan'].append((l, 430 * r))


TAU_ = 2 * math.pi


def head_gear(kind, e, z):
    steel, gold = STEEL(), GOLD()
    skin = mat('skin', (.62, .36, .24), .55, sub=.1)
    if kind == 'viking':
        sphere('hd', .17, skin, e, (0, 0, z)); lathe('vh', [(.185, 0), (.19, .06), (.15, .15), (.08, .2), (0, .215)], steel, e, loc=(0, 0, z), cap=False)
        lathe('vb', [(.185, -.01), (.2, 0), (.2, .04), (.185, .05)], gold, e, loc=(0, 0, z), cap=False)
        horn = mat('horn', (.85, .75, .55), .4)
        for s in (-1, 1):
            pts = [(s * (.17 + .13 * math.sin(k / 7 * 1.6)), 0, z + .07 + .20 * (1 - math.cos(k / 7 * 1.7))) for k in range(8)]
            for k in range(7): tube('hn', pts[k], pts[k + 1], .05 * (1 - k / 7.6), .05 * (1 - (k + 1) / 7.6), horn, e, 12)
        br = mat('ginger', (.55, .16, .03), .8, noise=.6, nscale=20)
        for s in (-1, 1):
            for k in range(5): sphere('br', .045 - .004 * k, br, e, (s * (.13 + .01 * k), -.12 - .012 * k, z - .10 - .065 * k), seg=12)
        sphere('hair', .175, br, e, (0, -.02, z - .02), (1, 1, .95))
    if kind == 'wizard':
        sphere('hd', .17, mat('whitehair', (.8, .8, .82), .8, noise=.4, nscale=20, bump=.6), e, (0, -.01, z - .02), (1.1, 1, 1.2))
        hat = mat('hat', (.13, .03, .30), .8, noise=.4)
        lathe('brim', [(.0, .05), (.34, .02), (.35, .04), (.2, .09), (.0, .1)], hat, e, loc=(0, 0, z), cap=False)
        q = Vector((0, 0, z + .06)); a = 0
        for k in range(9):
            nq = q + Vector((.07 * math.sin(a), 0, .07 * math.cos(a))); tube('hc', q, nq, .19 * (1 - k / 9.3), .19 * (1 - (k + 1) / 9.3), hat, e, 20); q = nq; a += .10 if k > 3 else 0
        for a, zz in ((-1.2, .16), (-1.9, .28), (-1.5, .4), (-.8, .27)):
            r = .19 * (1 - zz / .66) + .004
            sphere('st', .022, emitter('hatstar', (1, .7, .2), 1.4), e, (r * math.cos(a), r * math.sin(a), z + zz), seg=8)
    if kind == 'king':
        sphere('hd', .17, mat('greyhair', (.45, .38, .3), .8, noise=.5, nscale=20, bump=.6), e, (0, -.01, z - .02), (1.1, 1, 1.15))
        lathe('cr', [(.165, .06), (.18, .06), (.19, .16), (.175, .16)], gold, e, loc=(0, 0, z), cap=False)
        for k in range(8):
            a = TAU_ * k / 8; tube('pt', (.18 * math.cos(a), .18 * math.sin(a), z + .15), (.2 * math.cos(a), .2 * math.sin(a), z + .27), .035, .006, gold, e, 8)
            sphere('jw', .024, emitter('ruby', (.9, .02, .05), .5) if k % 2 else emitter('saph', (.03, .15, .9), .6), e, (.203 * math.cos(a), .203 * math.sin(a), z + .27), seg=10)
        sphere('velvet', .155, RED(), e, (0, 0, z + .13), (1, 1, .7))
    if kind == 'jester':
        sphere('hd', .17, skin, e, (0, 0, z))
        a, b = mat('jA', (.02, .30, .28), .7), mat('jB', (.75, .33, .02), .7)
        lathe('hood', [(.19, -.12), (.2, 0), (.17, .1), (.09, .17), (0, .18)], a, e, loc=(0, 0, z), cap=False)
        for s, m in ((-1, a), (0, b), (1, b)):
            pts = [(s * (.08 + .3 * math.sin(k / 8 * 1.5)), -.05 if s == 0 else 0, z + .12 + (.17 if s else .32) * math.sin(k / 8 * 2.5)) for k in range(9)]
            if s == 0: pts = [(.0, -.02 - .2 * (k / 8) ** 1.5, z + .13 + .26 * math.sin(k / 8 * 2.2)) for k in range(9)]
            for k in range(8): tube('hh', pts[k], pts[k + 1], .085 * (1 - k / 9), .085 * (1 - (k + 1) / 9), m, e, 14)
            sphere('bell', .04, gold, e, pts[-1], seg=14)


class Mate:
    """A classmate on a stool, seen from behind. pose(t, joy) sways, then throws the arms up."""
    def __init__(self, x, y, kind, cloth, seed):
        self.k, self.s = kind, seed
        self.root = empty('mate', loc=(x, y, 0)); self.root.scale = (1.18,) * 3
        z = .36
        lathe('st', [(.2, z - .07), (.225, z - .06), (.225, z - .015), (.21, z)], WOOD(), self.root, 24)
        for a in (.6, 2.55, 4.7): tube('sl', (.13 * math.cos(a), .13 * math.sin(a), z - .05), (.21 * math.cos(a), .21 * math.sin(a), 0), .032, .026, DARKWOOD(), self.root, 10)
        b = self.body = empty('mb', self.root, (0, 0, z))
        w = 1.12 if kind in ('viking', 'king') else .95
        lathe('robe', [(.27 * w, -.12), (.28 * w, -.02), (.24 * w, .1), (.21 * w, .25), (.2 * w, .38), (.12, .47), (.06, .5)], cloth, b, 32)
        lathe('mbelt', [(.225 * w, .13), (.24 * w, .135), (.235 * w, .18), (.22 * w, .185)], GOLD(), b, 32, cap=False)
        if kind == 'king': lathe('ermine', [(.2, .36), (.25, .37), (.24, .43), (.12, .49)], mat('ermine', (.85, .82, .75), .9, noise=.5, nscale=22, bump=1), b, 32, cap=False)
        self.head = empty('mh', b, (0, 0, .62)); head_gear(kind, self.head, 0)
        self.arms = []
        skin = mat('skin', (.62, .36, .24), .55, sub=.1)
        for s in (-1, 1):
            self.arms.append((s, tube('ua', (0, 0, 0), (0, 0, .2), .07, .06, cloth, b, 14), tube('fa', (0, 0, 0), (0, 0, .2), .06, .075, cloth, b, 14), sphere('hn', .055, skin, b, seg=14), sphere('el', .062, cloth, b, seg=12)))
        self.w = w
        self.mug = None
        if kind in ('viking', 'jester'):
            m = self.mug = empty('mug', b)
            lathe('mg', [(.06, 0), (.065, .02), (.06, .14), (.05, .14), (.05, .02)], WOOD() if kind == 'viking' else GOLD(), m, 20)
            sphere('foam', .058, mat('foam', (.9, .85, .7), .9), m, (0, 0, .14), (1, 1, .5), 14)

    def pose(self, t, joy):
        s0 = self.s
        beat = abs(math.sin(math.pi * 2 * t + s0))
        self.body.location.z = .36 + joy * (.07 * beat)
        self.body.rotation_euler = (.02, .05 * math.sin(TAU_ * t / 2 + s0) * (1 + joy), 0)
        self.head.rotation_euler = (-.10 * joy, .10 * math.sin(TAU_ * t / 2 + s0 * 2), .28 * math.sin(TAU_ * t / 2 + s0) * (1 - joy))
        for s, ua, fa, hn, el in self.arms:
            sh = Vector((s * .19 * self.w, 0, .38))
            low = Vector((s * .30, .20, .12)); up = Vector((s * (.42 + .05 * math.sin(TAU_ * t + s0 + s)), .02, .70 + .07 * beat))
            if self.k == 'king' and s < 0: up = Vector((-.34, .06, .40))
            h = low.lerp(up, joy) + Vector((s * .16 * math.sin(math.pi * joy), 0, 0))
            d = h - sh; ln = min(d.length, .43); h = sh + d.normalized() * ln
            out = Vector((s, -.2, -.25)); out = (out - d.normalized() * out.dot(d.normalized())).normalized()
            e = (sh + h) / 2 + out * math.sqrt(max(0, .22 ** 2 - (ln / 2) ** 2))
            aim(ua, sh, e); aim(fa, e, h); hn.location = h; el.location = e
            if self.mug and s > 0: self.mug.location = h + Vector((.0, 0, -.02))


class Dragon:
    """The projector: a baby dragon on a cushion. Faces the tapestry, back to us."""
    def __init__(self, x=(560 - 640) / 129.7, y=-2.29):
        e = self.root = empty('dragon', loc=(x, y, 0)); e.scale = (.92,) * 3
        sk = mat('dragon', (.03, .26, .10), .45, noise=.6, nscale=9, bump=.6, bscale=26, coat=.3, color2=(.01, .10, .09))
        be, sp = mat('belly', (.75, .55, .2), .5), mat('spike', (.85, .32, .05), .5)
        sphere('cush', .34, RED(), e, (0, 0, .03), (1.15, 1, .32))
        for a in range(4): sphere('tas', .035, GOLD(), e, (.38 * math.cos(a * 1.57 + .78), .3 * math.sin(a * 1.57 + .78), .03), seg=12)
        b = self.body = empty('db', e, (0, 0, .1))
        sphere('bd', .2, sk, b, (0, 0, .13), (1, .95, 1.1)); sphere('ch', .15, sk, b, (0, .06, .3))
        for s in (-1, 1): sphere('hip', .11, sk, b, (s * .16, .02, .05), (1, 1.2, .9))
        self.head = empty('dh', b, (0, .12, .46))
        sphere('hd', .15, sk, self.head, (0, 0, 0), (1, 1.05, .92)); sphere('sn', .095, sk, self.head, (0, .15, -.02), (1, 1.2, .75))
        for s in (-1, 1):
            tube('hn', (s * .07, -.03, .1), (s * .15, -.12, .24), .032, .004, be, self.head, 12)
            tube('er', (s * .13, 0, .02), (s * .26, -.05, .07), .05, .005, sk, self.head, 12)
        for k in range(8):
            z = .5 - k * .07; y = [.02, -.08, -.13, -.175, -.2, -.2, -.17, -.13][k]
            tube('sp', (0, y + .03, z), (0, y - .07, z + .05), .04 - .002 * k, .003, sp, b, 8)
        for k in range(16):
            a = k * .19; sphere('tl', .085 * (1 - k / 18), sk, e, (.06 + .34 * math.sin(a), -.10 - .27 * (1 - math.cos(a * .8)) * .6, .10 + .0 * k), seg=14)
        o = tube('tip', (.12, -.40, .1), (-.03, -.44, .14), .06, .003, sp, e, 8)
        self.wings = []
        for s in (-1, 1):
            w = empty('wg', b, (s * .10, -.1, .30)); self.wings.append((s, w))
            P = [(0, 0, 0), (s * .17, -.03, .24), (s * .42, -.03, .20), (s * .34, -.03, .06), (s * .25, -.03, .07), (s * .18, -.02, -.05), (s * .09, -.01, -.02)]
            mesh('mem', P, [tuple(range(7))], mat('membrane', (.80, .25, .04), .6, sub=.2), w, solid=.012)
            tube('wb', P[0], P[1], .026, .02, sk, w, 10); tube('wb', P[1], P[2], .02, .005, sk, w, 10); tube('wb', P[1], P[4], .012, .004, sk, w, 8)

    def pose(self, t, fire):
        q = math.sin(TAU_ * t)
        self.body.scale = (1 + .02 * q + .05 * fire, 1 + .02 * q, 1 + .015 * q)
        self.head.rotation_euler = (.12 + .32 * fire + .03 * q, 0, .16 * math.sin(TAU_ * t) * (1 - fire))
        for s, w in self.wings: w.rotation_euler = (0, -s * (.12 + .06 * q + .35 * fire + .12 * fire * math.sin(TAU_ * 2 * t)), 0)


def build():
    stone = mat('hstone', (.40, .33, .30), .85, noise=.5, nscale=2.0, bump=.5, bscale=9, island=.45, color2=(.15, .12, .13))
    pale = mat('trimstone', (.46, .40, .36), .8, noise=.4, nscale=4, bump=.4, bscale=14, island=.2)
    core = mat('mortar2', (.07, .055, .05), 1)
    _L.clear(); _L['chan'] = []
    _L['flame'] = emitter('candle', (1, .5, .12), 9)
    top = 11.0
    # Floor: big worn flags, with a red runner down the middle to the tapestry
    box('fl', (-SX - 2, -8, -.3), (SX + 2, WALL + .2, -.03), core, bevel=0)
    blocks('flags', lambda u, v, d: (u, v, d - .07), -SX, SX, -5.2, WALL, .95, .62, mat('flag', (.30, .23, .19), .38, noise=.6, nscale=1.6, bump=.25, bscale=7, island=.5, color2=(.11, .085, .08)), depth=.07, gap=.025, bevel=.02, rough=.006, seed=8)
    # Back wall, side walls
    box('bwc', (-SX, WALL + .05, 0), (SX, WALL + .4, top), core, bevel=0)
    s0, s1, z0, z1 = wx(400), wx(880), wz(340), wz(70)
    blocks('back', flat(WALL + .06), -SX, SX, 0, top, .72, .42, stone, seed=3, depth=.08, bevel=.03, gap=.025)
    left, right = (lambda u, v, d: (-SX - .06 + d, u, v)), (lambda u, v, d: (SX + .06 - d, u, v))
    for f, sd in ((left, 4), (right, 5)):
        blocks('side', f, -4, WALL, 0, top, .72, .42, stone, seed=sd, depth=.08, bevel=.03, gap=.025)
    box('sl', (-SX - .4, -4, 0), (-SX - .05, WALL, top), core, bevel=0); box('sr', (SX + .05, -4, 0), (SX + .4, WALL, top), core, bevel=0)
    # Tall windows: two on the back wall, more down the sides
    g = glass_mat()
    bk = lambda u, d, z: (u, WALL + d, z)
    for px in (302, 978): arch_window(wx(px), wz(322), 1.55, 5.6, bk, g)
    for sg in (-1, 1):
        pl = lambda u, d, z, sg=sg: (sg * (SX + d), u, z)
        for y in (1.6, 5.0, 8.4): arch_window(y, 3.6, 1.5, 5.2, pl, g)
        for y in (-.1, 3.3, 6.7, 10.2):
            tube('col', (sg * (SX - .15), y, 0), (sg * (SX - .15), y, 7.4), .28, .26, pale, n=24)
            lathe('cap', [(.28, 0), (.45, .25), (.45, .4)], pale, loc=(sg * (SX - .15), y, 7.3), n=24); lathe('bas', [(.45, 0), (.45, .3), (.3, .5)], pale, loc=(sg * (SX - .15), y, 0), n=24)
    # Timber roof
    for y in (-.1, 3.3, 6.7, 10.2):
        for sg in (-1, 1):
            tube('arc1', (sg * (SX - .2), y, 7.6), (sg * 4.6, y, 9.6), .2, .2, DARKWOOD(), n=8); tube('arc2', (sg * 4.6, y, 9.6), (0, y, 10.7), .2, .2, DARKWOOD(), n=8)
        box('tie', (-SX, y - .17, 9.3), (SX, y + .17, 9.65), DARKWOOD(), bevel=.04)
    box('ceil', (-SX, -4, top - .1), (SX, WALL, top), DARKWOOD(), bevel=0)
    # The tapestry's frame: opening exactly on the screen rectangle
    fr = .2
    y0, y1 = WALL - .22, WALL - .02
    for a, b, c, d in ((s0 - fr, s1 + fr, z1, z1 + fr), (s0 - fr, s1 + fr, z0 - fr, z0), (s0 - fr, s0, z0, z1), (s1, s1 + fr, z0, z1)): box('fr', (a, y0, c), (b, y1, d), GOLD(), bevel=.05)
    for a in (s0 - fr / 2, s1 + fr / 2):
        for z in (z0 - fr / 2, z1 + fr / 2): sphere('kn', .2, GOLD(), loc=(a, y0, z), seg=20)
    box('scr', (s0, WALL - .1, z0), (s1, WALL - .02, z1), mat('scr', (.012, .02, .06), .9), bevel=0)
    for bx in (s0 + 1.2, s1 - 1.2): tube('rope', (bx, y0 + .1, z1 + fr), (bx, y0 + .1, 9.4), .04, .04, mat('rope', (.45, .3, .12), .9), n=8)
    # Banners between window and tapestry, and shields under the windows
    for px, m in ((372, BLUE()), (908, BLUE())):
        cx = wx(px)
    for sg in (-1, 1):
        for y, m in ((3.3, RED()), (6.7, BLUE()), (10.0, RED())):
            grid('hb', lambda u, v, y=y, sg=sg: (sg * (SX - .62) + .06 * math.sin(v * 8 + u * 3), y - .1 + 0 * u, 6.9 - 2.9 * v) if False else (sg * (SX - 1.35 + .95 * u), y - .35 + .05 * math.sin(v * 7 + u * 4), 7.2 - (2.9 + .45 * (1 - abs(2 * u - 1))) * v), 8, 22, m, solid=.02)
            tube('hr', (sg * (SX - 1.5), y - .35, 7.24), (sg * (SX - .2), y - .35, 7.24), .04, .04, GOLD(), n=10)
            lathe('hw', [(.34, 0), (.34, .03), (.27, .03), (.27, 0)], GOLD(), n=32, cap=False, loc=(sg * (SX - .87), y - .42, 5.7)).rotation_euler = (math.pi / 2, 0, 0)
            for q in range(3): a = q * math.pi / 3 + .5; tube('hs', (sg * (SX - .87) - .3 * math.cos(a), y - .44, 5.7 - .3 * math.sin(a)), (sg * (SX - .87) + .3 * math.cos(a), y - .44, 5.7 + .3 * math.sin(a)), .025, .025, GOLD(), n=8)
    # A fireplace-less wall gets a dais, a long high table and candles under the tapestry
    box('dais', (-6.2, WALL - 2.3, -.03), (6.2, WALL, .22), pale, bevel=.05)
    # The near left wall: a gatehouse holding the classroom door, exactly on its rectangle
    dx0, dx1, dz = (60 - 640) / 100, (170 - 640) / 100, 2.4
    box('gc1', (-8, .06, 0), (dx0, 1.6, 3.35), core, bevel=0); box('gc2', (dx1, .06, 0), (dx1 + .42, 1.6, 3.35), core, bevel=0); box('gc3', (dx0, .06, dz), (dx1, 1.6, 3.35), core, bevel=0)
    blocks('gw', flat(.07), -8, dx1 + .42, 0, 3.3, .34, .2, stone, [(dx0 - .2, dx1 + .2, 0, dz + .2)], seed=12)
    blocks('gs', lambda u, v, d: (dx1 + .40 + d, u, v), .05, 1.65, 0, 3.3, .3, .2, stone, seed=14)
    for a in (dx0 - .2, dx1): blocks('gj', flat(0), a, a + .2, 0, dz, .5, .24, pale, seed=int(a * 10) % 7, depth=.05, rough=.008)
    blocks('gl', flat(0), dx0 - .2, dx1 + .2, dz, dz + .2, .3, .2, pale, seed=5, depth=.07, rough=.008)
    n = 7
    for i in range(n):
        a = -6.6 + i * .37
        if a < dx1 + .3: blocks('gm', flat(.05), a, min(a + .21, dx1 + .44), 3.3, 3.56, .3, .13, pale, seed=i, depth=.1)
    r = mat('inwall2', (.05, .03, .025), .9)
    box('rb', (dx0 - .1, 1.5, 0), (dx1 + .1, 1.59, dz), r, bevel=0) 
    point((-5.25, 1.1, 1.9), (1, .55, .22), 22, .1)
    # Carpet up to the tapestry, with gold edges
    grid('carpet', lambda u, v: (-1.15 + 2.3 * u, -5 + 13.42 * v, .012), 1, 1, mat('carpet', (.26, .006, .012), 1, noise=.5, nscale=3, bump=.6, bscale=30))
    for a in (-1.08, .98): grid('cedge', lambda u, v, a=a: (a + .1 * u, -5 + 13.42 * v, .018), 1, 1, mat('goldcloth', (.45, .24, .04), .9, noise=.3))
    grid('carpet2', lambda u, v: (-1.15 + 2.3 * u, WALL - 2.31 + 2.2 * v, .235), 1, 1, mat('carpet'))
    # A row of shields under the tapestry
    pals = [RED(), BLUE(), mat('sgreen', (.03, .20, .07), .5), mat('spurple', (.16, .03, .30), .5)]
    for i, px in enumerate((420, 493, 567, 640, 713, 787, 860)):
        cx, cz = wx(px), wz(405); w, hh = .46, .62
        out = [(-w, hh), (w, hh), (w, .05)] + [(w * math.cos(k / 8 * math.pi / 2) , .05 - (hh + .15) * math.sin(k / 8 * math.pi / 2)) for k in range(1, 8)]
        out += [(-x, z) for x, z in [(0, -hh - .1)] + out[:2:-1]] + [(-w, .05)]
        mesh('sh', [(cx + x * 1.13, WALL - .1, cz + z * 1.1) for x, z in out], [tuple(range(len(out)))], GOLD(), solid=.10, bevel=.02)
        mesh('sh', [(cx + x, WALL - .17, cz + z) for x, z in out], [tuple(range(len(out)))], pals[i % 4], solid=.06, bevel=.02)
        if i % 2: 
            for sg in (-1, 1): tube('sw', (cx - sg * .3, WALL - .24, cz + .42), (cx + sg * .25, WALL - .24, cz - .38), .045, .045, GOLD(), n=8)
        else:
            tube('sw', (cx, WALL - .24, cz + .58), (cx, WALL - .24, cz - .62), .05, .05, GOLD(), n=8); tube('sw', (cx - .44, WALL - .24, cz + .14), (cx + .44, WALL - .24, cz + .14), .05, .05, GOLD(), n=8)
    # Torch by the door
    tx = dx1 + .21
    tube('br', (tx, -.06, 1.75), (tx, -.2, 1.86), .024, .02, IRON()); lathe('cup', [(.02, 0), (.05, .06), (.07, .17), (.05, .17)], IRON(), n=16, loc=(tx, -.2, 1.83))
    point((tx + .05, -.45, 2.2), (1, .45, .13), 22, .1)
    # Near right: a suit of armour on a plinth
    ax = (1212 - 640) / 100
    box('pl', (ax - .42, -.35, 0), (ax + .42, .45, .28), pale, bevel=.03)
    a = empty('armour', loc=(ax, 0, .28)); st = STEEL()
    lathe('cu', [(.15, .78), (.2, .82), (.25, 1.1), (.23, 1.3), (.1, 1.4)], st, a, 28, sy=.8); lathe('fa', [(.27, .62), (.2, .82), (.15, .84)], st, a, 28, sy=.85, cap=False)
    lathe('hm', [(.1, 1.36), (.15, 1.44), (.165, 1.6), (.12, 1.74), (0, 1.8)], st, a, 28); tube('vz', (0, -.1, 1.58), (0, -.27, 1.54), .1, .015, st, a, 20)
    box('sl', (-.1, -.19, 1.625), (.1, -.13, 1.645), BLACK(), a, bevel=0)
    for k in range(7): sphere('ap', .05 - .003 * k, BLUE(), a, (.0, .02 + .04 * k, 1.84 + .06 * math.sin(k * .5)), seg=12)
    for s in (-1, 1):
        sphere('pa', .12, st, a, (s * .28, 0, 1.24), (1, 1, .85)); tube('ua', (s * .3, 0, 1.2), (s * .34, -.03, .94), .07, .06, st, a); tube('la', (s * .34, -.03, .94), (s * .16 if s < 0 else s * .3, -.2, .78), .06, .055, st, a); sphere('ha', .065, st, a, (s * .16 if s < 0 else s * .3, -.22, .77))
        tube('th', (s * .12, 0, .68), (s * .14, 0, .38), .1, .075, st, a); sphere('kn', .08, st, a, (s * .14, -.02, .38)); tube('sh', (s * .14, 0, .36), (s * .14, 0, .05), .07, .06, st, a); sphere('ft', .08, st, a, (s * .14, -.08, .04), (.8, 1.7, .6))
    tube('hal', (-.2, -.24, 0), (-.2, -.24, 2.15), .022, .02, DARKWOOD(), a); tube('hp', (-.2, -.24, 2.1), (-.2, -.24, 2.5), .04, .003, st, a, 8)
    mesh('axe', [(-.2, -.25, 2.12), (-.44, -.25, 2.2), (-.47, -.25, 2.0), (-.41, -.25, 1.84), (-.2, -.25, 1.95)], [(0, 1, 2, 3, 4)], st, a, solid=.02)
    # Desks for the classmates (his own will arrive with him)
    R = random.Random(3)
    for px in (340, 520, 880, 1060):
        x = (px - 640) / 100 * (D + 1.0) / D; y = 1.75
        box('dt', (x - .68, y - .3, .62), (x + .68, y + .3, .70), WOOD(), bevel=.02)
        for s in (-1, 1): box('dl', (x + s * .55 - .05, y - .22, 0), (x + s * .55 + .05, y + .22, .62), DARKWOOD(), bevel=.02)
        box('dr', (x - .55, y - .03, .2), (x + .55, y + .03, .28), DARKWOOD(), bevel=.01)
        cs = -1 if px < 640 else 1
        tube('cs', (x + .5 * cs, y, .7), (x + .5 * cs, y, .74), .09, .06, GOLD()); tube('c', (x + .5 * cs, y, .74), (x + .5 * cs, y, .95), .035, .032, mat('wax', (.85, .72, .5), .5, sub=.3)); sphere('f', .035, _L['flame'], loc=(x + .5 * cs, y, 1.02), scale=(.7, .7, 1.9), seg=10)
        point((x + .5 * cs, y - .05, 1.12), (1, .5, .16), 5, .05)
        lathe('gob', [(.05, 0), (.05, .01), (.012, .03), (.012, .09), (.05, .12), (.055, .2), (.045, .2)], GOLD(), n=18, loc=(x - .48 * cs, y - .1, .7))
        for k in range(2):
            o = box('bk', (-.16, -.11, 0), (.16, .11, .07), [RED(), BLUE()][(k + px // 180) % 2], bevel=.012); o.location = (x - .1 * cs, y + .1, .7 + .075 * k); o.rotation_euler = (0, 0, R.uniform(-.4, .4))
    # Chandeliers
    for x, y, z, rr in ((-4.6, 2.4, 6.0, .85), (4.6, 2.4, 6.0, .85), (-5.4, 7.2, 6.9, .95), (5.4, 7.2, 6.9, .95)): chandelier(x, y, z, rr, 10.5)
    # Light: the dusk through the glass, the candles, and (after 10.5s) the tapestry
    _L['moonL'] = area((-SX + .5, 4.5, 7), (1, 3, 0), (.28, .42, 1), 1, 6, 5); _L['moonR'] = area((SX - .5, 4.5, 7), (-1, 3, 0), (.35, .4, 1), 1, 6, 5)
    _L['front'] = area((-1.5, -7, 6.5), (0, 1, .8), (1, .68, .45), 1, 5, 3)
    _L['screen'] = area((0, WALL - .5, (z0 + z1) / 2), (0, 0, 1.2), (1, .60, .20), 1, 9, 5)
    for k in ('moonL', 'moonR', 'front', 'screen'): _L[k].visible_camera = False
    _L['world'] = world((.10, .13, .3), (.16, .10, .10), .5)


def light(on):
    """on = 0: candlelight. on = 1: the hall lit by the burning tapestry."""
    for l, e in _L['chan']: l.data.energy = e * (.45 if on else 1)
    _L['moonL'].data.energy = 420; _L['moonR'].data.energy = 330
    _L['front'].data.energy = 170 if on else 430
    _L['screen'].data.energy = 2300 if on else 0
    _L['world'].inputs['Strength'].default_value = .3 if on else .5
    _L['glass'].inputs[1].default_value = .55 if on else .9


def mates():
    out = []
    for px, kind, c, s in ((340, 'viking', mat('fur', (.22, .11, .05), .95, noise=.7, nscale=14, bump=1), .3), (520, 'wizard', mat('robe', (.13, .03, .30), .8, noise=.4), 1.7),
                           (880, 'king', RED(), 3.1), (1060, 'jester', mat('jC', (.75, .33, .02), .7), 4.4)):
        out.append(Mate((px - 640) / 100 * (D + 1.0) / D, 1.0, kind, c, s))
    return out


MATE_BOX = (225, 395, 1175, 625)  # px crop holding all four classmates
DRAGON_BOX = (480, 590, 645, 720)

if __name__ == '__main__':
    draft = 'draft' in sys.argv
    reset(48 if draft else 256)
    build()
    import exterior as E
    rect = ((60 - 640) / 100, (170 - 640) / 100, 0, 2.4)
    doors = E.door_leaves(rect, .06)
    camera(D, H, 12.8, 2.6)
    before = list(bpy.data.objects)
    if draft:
        ms = mates(); dr = Dragon()
        for on in (0, 1):
            light(on); E.swing(doors, 1 - on)
            for m in ms: m.pose(.4, on)
            dr.pose(.2, on)
            render('hall_draft%d.png' % on, 1280, 720)
        sys.exit()
    E.swing(doors, 0)
    for on in (0, 1): light(on); render('hall_%d.png' % on, 2560, 1440)
    light(0)
    for i in range(12):
        E.swing(doors, i / 11)
        render('hdoor/%02d.png' % i, 1920, 1080, (45, 540, 285, 990), 128)
    E.swing(doors, 0)
    hide_from_camera(before)
    ms = mates()
    bpy.context.scene.cycles.samples = 96
    b = tuple(v * 1.5 for v in MATE_BOX)
    for i in range(24):  # a 2 s sway
        for m in ms: m.pose(i / 12, 0)
        render('mates/idle_%02d.png' % i, 1920, 1080, b)
    light(1)
    for i in range(36):  # arms go up over the first third of a second, then a 1 s bounce loops from frame 12
        t = i / 24
        for k, m in enumerate(ms): m.pose(t, ease(prog(t, .06 + .06 * k, .36 + .06 * k)) if i < 14 else 1)
        render('mates/cheer_%02d.png' % i, 1920, 1080, b)
    hide_from_camera(o for o in bpy.data.objects if o not in before)
    now = set(bpy.data.objects)
    dr = Dragon()
    b = tuple(v * 1.5 for v in DRAGON_BOX)
    for on in (0, 1):
        light(on)
        for i in range(16): dr.pose(i / 16, on); render('dragon/%d_%02d.png' % (on, i), 1920, 1080, b)
