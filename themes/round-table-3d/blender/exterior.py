# exterior.py: the castle at sunset. build() makes the set; run as a script to render it.
#   python exterior.py [draft]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

D, H = 14.0, 1.0           # horizon at y = 500 px
DOOR = (2.2, 3.3, 0.0, 1.8)  # the fixed door rectangle


def X(px): return (px - 640) / 100


def cone_roof(cx, cy, r, z, h, m, seed=1):
    lathe('roofcore', [(r * 1.2, z), (r * 0.98, z + h * .06), (r * .02, z + h)], mat('roofdark', (0.02, 0.03, 0.05)), loc=(cx, cy, 0))
    n = max(12, int(r * 26))
    blocks('roof', cone(cx, cy, r, z, h), -math.pi, math.pi, 0, 0.97, 2 * math.pi / n, 0.05 if h > 1.5 else 0.08, m, depth=0.035, seed=seed, gap=0.004, bevel=0.006, rough=0.012)
    tube('fin', (cx, cy, z + h * .95), (cx, cy, z + h + .18), .03, .015, GOLD())
    sphere('ball', .055, GOLD(), loc=(cx, cy, z + h + .03))


def merlons(f, u0, u1, z, w, m, seed=3, h=0.24):
    n = int((u1 - u0) / (w * 2))
    pitch = (u1 - u0) / n
    for i in range(n):
        a = u0 + pitch * (i + .22)
        blocks('merlon', f, a, a + pitch * .56, z, z + h, w, .12, m, depth=.1, seed=seed + i)


def tower(cx, cy, r, z1, m, roof=None, rh=1.5, seed=1, win=()):
    lathe('tcore', [(r, 0), (r, z1 + .1)], mat('mortar', (0.12, 0.09, 0.08), 1), loc=(cx, cy, 0))
    f = cyl(cx, cy, r)
    full = math.pi * r
    holes = [(a * r - .09, a * r + .09, z, z + .42) for a, z in win]
    blocks('tower', f, -full * .75, full * .75, 0, z1, .3, .17, m, holes, seed=seed)
    # A corbelled ring, then battlements.
    f2 = cyl(cx, cy, r + .1)
    blocks('ring', f2, -full * .75, full * .75, z1 - .2, z1, .16, .1, m, seed=seed + 7, depth=.1)
    merlons(f2, -full * .75, full * .75, z1, .13, m, seed + 9)
    for a, z in win:
        x, y = cx + (r + .02) * math.sin(a), cy - (r + .02) * math.cos(a)
        o = box('slit', (-.09, -.0, 0), (.09, .02, .42), emitter('winglow', (1, .36, .035), 1.15), bevel=0)
        o.location = (x, y, z); o.rotation_euler = (0, 0, a)
    if roof:
        cone_roof(cx, cy, r * .98, z1 + .12, rh, roof, seed)


def tree(x, y, s, R, m):
    tube('trunk', (x, y, ground(x, y) - .1), (x, y, ground(x, y) + s * .6), .09 * s, .05 * s, DARKWOOD())
    for i in range(7):
        a = R.random() * 6.28
        rr = R.uniform(0, .32) * s
        o = sphere('leaf', R.uniform(.25, .42) * s, m, loc=(x + rr * math.cos(a), y + rr * math.sin(a), ground(x, y) + s * R.uniform(.65, 1.35)), seg=56)
        t = bpy.data.textures.get('leaf') or bpy.data.textures.new('leaf', 'CLOUDS')
        t.noise_scale = .07
        md = o.modifiers.new('d', 'DISPLACE'); md.texture = t; md.strength = .24 * s; md.texture_coords = 'GLOBAL'


def ground(x, y):
    if y < 2.2: return 0.0
    k = min(1, (y - 2.2) / 6)
    k = k * k * (3 - 2 * k)
    return k * (1.15 * math.sin(x * .16 + 1.4) * math.sin(y * .13 + .4) + .55 * math.sin(x * .33 + y * .2) + .55)


def snail():
    """Marginalia: medieval scribes loved a jousting snail."""
    e = empty('snail', loc=(0, 0, 0))
    slime = mat('snailskin', (.45, .33, .16), .35, sub=.1)
    pts = [(-.24 + .005 * i, .035 + .012 * math.sin(i * .04), .018 + .035 * math.sin(min(1, i / 56) * 1.57)) for i in range(98)] + [(.25 + .07 * math.sin(i / 40 * 1.4), .06 + .00325 * i, .045 - .0002 * i) for i in range(41)]
    for x, z, r in pts: sphere('sn', r, slime, e, (x, 0, z), seg=16)
    shell = mat('shell', (.55, .16, .08), .3, noise=.6, nscale=14, coat=.6)
    for i in range(230):
        a = i * .0487; rr = .125 * (1 - i / 263)
        sphere('sh', .066 * (1 - i / 302), shell, e, (.0 + rr * math.cos(a + 3.6), -.00025 * i, .185 + rr * math.sin(a + 3.6)), seg=14)
    for y in (-.02, .025):
        tube('stalk', (.33, y, .19), (.36, y * 2, .25), .008, .006, slime, e, 8); sphere('eye', .014, BLACK(), e, (.36, y * 2, .255), seg=10)
    lathe('snhelm', [(.052, .17), (.055, .2), (.038, .235), (.005, .25)], STEEL(), e, 20, loc=(.315, 0, 0))
    tube('snlance', (.12, -.08, .15), (.85, -.08, .24), .012, .004, mat('lance', (.8, .7, .5)), e, 8)
    mesh('pennon', [(.6, -.085, .21), (.6, -.085, .29), (.42, -.085, .235)], [(0, 1, 2)], RED(), e)
    e.scale = (1.25,) * 3


def build():
    stone = mat('stone', (0.62, 0.47, 0.35), .85, noise=.5, nscale=2.2, bump=.55, bscale=11, island=.45, color2=(0.24, 0.17, 0.15))
    pale = mat('pale', (0.72, 0.6, 0.47), .8, noise=.4, nscale=4, bump=.4, bscale=16, island=.25, color2=(.36, .28, .23))
    roof = mat('roof', (0.045, 0.13, 0.22), .5, noise=.4, nscale=4, bump=.3, bscale=20, island=.6, color2=(.012, .035, .09))
    grass = mat('grass', (0.12, 0.17, 0.028), .95, noise=.9, nscale=1.3, bump=.5, bscale=9, color2=(.055, .075, .015))
    foliage = [mat('leafA', (.10, .15, .025), .9, noise=.7, nscale=4, color2=(.03, .055, .012)), mat('leafB', (.36, .13, .02), .9, noise=.7, nscale=4, color2=(.13, .04, .01))]
    R = random.Random(5)

    # Land
    gx = lambda u: -34 + 68 * u
    gy = lambda v: -12 + 92 * v ** 1.8
    grid('land', lambda u, v: (gx(u) * (1 + v * 1.5), gy(v), ground(gx(u) * (1 + v * 1.5), gy(v)) - .03), 160, 120, grass)
    blocks('road', lambda u, v, d: (u, v, d - .075), -12, 12, -4.1, -.02, .42, .34, mat('cobble', (.42, .33, .27), .75, noise=.5, nscale=3, bump=.5, bscale=9, island=.6, color2=(.15, .12, .12)), depth=.07, gap=.035, bevel=.035, rough=.025, seed=4)
    # Grass blades and flowers in front of and along the road
    V, F, V2, F2 = [], [], [], []
    for i in range(26000):
        y = R.choice([R.uniform(-7.8, -4.0), R.uniform(-7.8, -4.0), R.uniform(.1, 4)])
        x = R.uniform(-9, 9)
        if y > 0 and x > -1.6: continue
        h = R.uniform(.06, .2) * (1.0 if y < 0 else .8); a = R.uniform(0, 3.14); w = .011; lx, ly = R.uniform(-.06, .08), R.uniform(-.04, .04)
        k = len(V); z = ground(x, y) - .02
        V += [(x - w * math.cos(a), y - w * math.sin(a), z), (x + w * math.cos(a), y + w * math.sin(a), z), (x + lx * .4 + w * .6, y + ly * .4, z + h * .6), (x + lx, y + ly, z + h)]
        F += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
        if i % 90 == 0 and y < 0:
            k = len(V2); r = .022
            for q in range(6): V2.append((x + r * math.cos(q * 1.047), y + r * math.sin(q * 1.047) * .6, z + h + .01 + r * .6 * math.sin(q * 1.047)))
            F2.append(tuple(k + q for q in range(6)))
    mesh('blades', V, F, mat('blade', (.17, .22, .035), .8, island=.8, color2=(.05, .09, .012)))
    mesh('flowers', V2, F2, mat('flower', (.95, .75, .25), .8, island=1, color2=(.8, .12, .12)))

    # The gatehouse
    core = mat('mortar', (0.12, 0.09, 0.08), 1)
    x0, x1, x2, x3 = 1.35, DOOR[0], DOOR[1], 4.15
    top = 3.6
    box('wl', (x0, .06, 0), (x1, 1.2, top), core, bevel=0); box('wr', (x2, .06, 0), (x3, 1.2, top), core, bevel=0)
    box('wt', (x1, .06, DOOR[3]), (x2, 1.2, top), core, bevel=0)
    rose = (2.75, 2.78, .43)
    inrose = lambda u, v: math.hypot(u - rose[0], v - rose[1]) > rose[2] + .1
    blocks('gate', flat(.08), x0, x3, 0, top, .3, .17, stone, [(x1 - .2, x2 + .2, 0, DOOR[3] + .24)], seed=11, test=inrose)
    # Dressed stone round the door: jambs, then a lintel, with the opening exactly on the rectangle.
    f = flat(.0)
    blocks('jl', f, x1 - .2, x1, 0, DOOR[3], .4, .2, pale, seed=2, depth=.07, rough=.008)
    blocks('jr', f, x2, x2 + .2, 0, DOOR[3], .4, .2, pale, seed=3, depth=.07, rough=.008)
    n = 7
    for i in range(n):
        a, b = x1 - .2 + 1.5 * i / n, x1 - .2 + 1.5 * (i + 1) / n
        c = 1.0 if i == n // 2 else .0
        s = (i - (n - 1) / 2) * .03
        mesh('vous', [(a + .008, .1, 1.8), (a + .008, -.07 - c * .05, 1.8), (b - .008, -.07 - c * .05, 1.8), (b - .008, .1, 1.8)] + [(a + .008 + s, .1, 2.05 + c * .1), (a + .008 + s, -.07 - c * .05, 2.05 + c * .1), (b - .008 + s, -.07 - c * .05, 2.05 + c * .1), (b - .008 + s, .1, 2.05 + c * .1)], CUBE_F, pale, bevel=.018)
    # Rose window
    lathe('rosering', [(rose[2] + .1, 0), (rose[2] + .1, .12), (rose[2], .15), (rose[2], 0)], pale, n=48, cap=False, loc=(rose[0], .02, rose[1])).rotation_euler = (math.pi / 2, 0, 0)
    cols = [(1, .2, .02), (.9, .02, .03), (.03, .14, .95), (1, .42, .03)]
    for k in range(12):
        a0, a1 = 2 * math.pi * k / 12, 2 * math.pi * (k + 1) / 12
        for r0, r1, off in ((.12, .27, 0), (.29, rose[2] - .01, 1)):
            q = [(rose[0] + r * math.cos(a), -.01, rose[1] + r * math.sin(a)) for r, a in ((r0, a0 + .06), (r1, a0 + .04), (r1, (a0 + a1) / 2), (r1, a1 - .04), (r0, a1 - .06))]
            c = cols[(k + off * 2) % 4]
            mesh('glass', q, [(0, 1, 2, 3, 4)], emitter('gl%d' % ((k + off * 2) % 4), c, 1.0))
    lathe('rosemid', [(.11, 0), (.09, .03)], emitter('gl3', cols[3], 1.0), n=24, loc=(rose[0], .0, rose[1])).rotation_euler = (math.pi / 2, 0, 0)
    blocks('cornice', flat(0), x0, x3, top - .22, top, .2, .11, pale, seed=5, depth=.14)
    merlons(flat(0), x0 + .1, x3 - .1, top, .17, stone, 21, .3)

    # Flanking towers and the keep behind
    tower(1.05, .55, .62, 4.05, stone, roof, 1.05, 31, [(-.25, 1.3), (.2, 2.9)])
    tower(4.45, .55, .62, 4.05, stone, roof, 1.05, 32, [(.0, 1.3), (-.3, 2.9)])
    box('keepcore', (.6, 5.05, 0), (5.2, 9, 5.45), core, bevel=0)
    f = flat(5)
    kw = [(1.6, 1.85, 4.75, 5.15), (2.6, 2.85, 4.75, 5.15), (3.9, 4.15, 4.75, 5.15)]
    blocks('keep', f, .6, 5.2, 2.5, 5.45, .4, .22, stone, kw, seed=41)
    for a, b, c, d in kw: box('kw', (a, 4.99, c), (b, 5.02, d), emitter('winglow', (1, .36, .035), 1.15), bevel=0)
    merlons(f, .6, 5.2, 5.45, .24, stone, 45, .34)
    tower(.7, 5.4, .68, 5.5, stone, roof, 1.35, 51, [(.1, 4.6)])
    tower(5.1, 5.4, .58, 5.2, stone, roof, 1.25, 52, [(-.1, 4.5)])
    tower(2.9, 7.2, .72, 6.55, stone, roof, 1.35, 53, [(-.25, 5.85), (.3, 5.85)])
    # Curtain wall right and left, with a corner tower
    for a, b, sd in ((-.7, .7, 61), (4.8, 9.5, 62)):
        box('cw', (a, .55, 0), (b, 1.0, 2.35), core, bevel=0)
        blocks('curtain', flat(.5), a, b, 0, 2.35, .3, .17, stone, seed=sd)
        blocks('cwtop', flat(.45), a, b, 2.2, 2.35, .2, .15, pale, seed=sd + 1)
        merlons(flat(.5), a, b, 2.35, .16, stone, sd + 2)
    tower(-.95, .75, .5, 3.0, stone, roof, 1.1, 71, [(.15, 1.7)])
    tower(6.2, .8, .55, 3.2, stone, roof, 1.15, 72, [(-.2, 1.8)])

    # Long banners either side of the rose window
    for bx in (1.86, 3.64):
        def cloth(u, v, bx=bx):
            z = 3.45 - 1.35 * v
            if v > .86: z += .16 * (1 - abs(u - .5) * 2) * ((v - .86) / .14) * -1 + .1 * ((v - .86) / .14)
            return (bx - .17 + .34 * u, -.13 + .03 * math.sin(v * 9 + u * 3 + bx), z)
        grid('banner', cloth, 8, 26, RED(), solid=.01)
        tube('rod', (bx - .23, -.13, 3.46), (bx + .23, -.13, 3.46), .018, .018, GOLD())
        for q in range(6):  # a gold wheel: the round table
            a = q * math.pi / 6
            tube('sp', (bx - .1 * math.cos(a), -.175, 2.95 - .1 * math.sin(a)), (bx + .1 * math.cos(a), -.175, 2.95 + .1 * math.sin(a)), .009, .009, GOLD(), n=8)
        lathe('hoop', [(.13, 0), (.13, .015), (.105, .015), (.105, 0)], GOLD(), n=32, cap=False, loc=(bx, -.165, 2.95)).rotation_euler = (math.pi / 2, 0, 0)

    # Torches
    for tx in (1.93, 3.57):
        tube('br', (tx, -.02, 1.18), (tx, -.2, 1.3), .022, .018, IRON())
        lathe('cup', [(.02, 0), (.05, .06), (.065, .16), (.05, .16)], IRON(), n=16, loc=(tx, -.2, 1.27))
        point((tx, -.32, 1.6), (1, .45, .12), 16, .08)

    # Props
    for bx, by, s in ((4.35, -.55, 1), (4.8, -.45, 1), (4.62, -.85, .8)):
        lathe('barrel', [(.17 * s, 0), (.21 * s, .15 * s), (.22 * s, .25 * s), (.21 * s, .35 * s), (.17 * s, .5 * s), (.15 * s, .5 * s), (.15 * s, .47 * s)], WOOD(), loc=(bx, by, 0), n=20)
        for z in (.1, .37): lathe('hp', [(.208 * s, z * s), (.222 * s, (z + .05) * s)], IRON(), loc=(bx, by, 0), n=24, cap=False)
    hay = mat('hay', (.55, .36, .09), .95, noise=.8, nscale=25, bump=1, bscale=40)
    for hx, hy, r in ((.3, -.35, .3), (.75, -.25, .24)): sphere('hay', r, hay, loc=(hx, hy, r * .5), scale=(1.2, .8, .9))

    # The valley: trees, village, windmill, mountains
    for i in range(46):
        y = R.uniform(5, 30); x = R.uniform(-24, -1.8 if y < 8 else 16)
        px = x * 14 / (14 + y)
        if y < 13 and -6.2 < px < -2.2: continue
        tree(x, y, R.uniform(.8, 1.35), R, foliage[R.random() < .35])
    tree(-7.0, 2.4, 1.9, R, foliage[1]); tree(-7.9, 3.6, 2.1, R, foliage[0]); tree(-3.1, 3.4, 1.0, R, foliage[0]); tree(8.0, -.2 + 3, 1.6, R, foliage[1])
    plaster = mat('plaster', (.75, .6, .42), .9, noise=.4, nscale=3)
    thatch = mat('thatch', (.38, .2, .08), .95, noise=.8, nscale=8, bump=.8, bscale=20)
    for hx, hy, s in ((-7.5, 13, 1), (-5.6, 14, 1.15), (-9.6, 15.5, 1.1), (-3.6, 16, 1), (-11.6, 14, .9), (-6.6, 18, 1.2)):
        z = ground(hx, hy) - .1
        box('house', (hx - .7 * s, hy, z), (hx + .7 * s, hy + 1, z + .8 * s), plaster)
        mesh('hr', [(hx - .85 * s, hy - .15, z + .75 * s), (hx + .85 * s, hy - .15, z + .75 * s), (hx + .85 * s, hy + 1.15, z + .75 * s), (hx - .85 * s, hy + 1.15, z + .75 * s), (hx - .7 * s, hy + .5, z + 1.6 * s), (hx + .7 * s, hy + .5, z + 1.6 * s)], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)], thatch, bevel=.03)
        for wx in (-.35, .3): box('hw', (hx + wx * s - .11, hy - .02, z + .3 * s), (hx + wx * s + .11, hy + .01, z + .58 * s), emitter('winglow', (1, .36, .035), 1.15), bevel=0)
    mz = ground(-7.6, 9) - .1
    lathe('mill', [(.5, 0), (.34, 1.55), (.36, 1.6)], plaster, loc=(-7.6, 9, mz), n=24)
    lathe('millcap', [(.42, 1.58), (.3, 1.85), (.02, 2.1)], thatch, loc=(-7.6, 9, mz), n=24)
    rock = mat('mount', (.20, .15, .24), .95, noise=.6, nscale=.25, bump=.6, bscale=1.2, color2=(.34, .22, .28))
    def mount(u, v):
        x = -110 + 220 * u; y = 62 + 24 * v
        r = 1 - abs(v * 2 - 1)
        n = 6 + 4 * math.sin(x * .09 + 1) + 3.2 * abs(math.sin(x * .17 + 2.1)) + 1.6 * abs(math.sin(x * .51 + v * 3)) + .8 * math.sin(x * 1.3 + v * 9)
        return (x, y, -2 + r * n * (.85 if x > -10 else 1.1))
    grid('mountains', mount, 260, 16, rock, smooth=False)

    # Light
    sun((1, .47, .19), 5.2, (71, 0, -64), 1.5)
    world((.07, .11, .42), (.55, .24, .30), .62)
    return dict(mill=(-7.6, 9, mz + 1.62))


def interior():
    """The entrance hall you glimpse through the door. It stops short of the hill behind the castle."""
    w = mat('inwall', (.42, .30, .21), .85, noise=.5, nscale=3, bump=.45, bscale=12, island=.35)
    core = mat('mortar', (0.12, 0.09, 0.08), 1)
    x0, x1, yb = DOOR[0], DOOR[1], 2.1
    box('inL', (x0 - .5, .1, -.05), (x0 - .06, yb, 2.4), core, bevel=0); box('inR', (x1 + .06, .1, -.05), (x1 + .5, yb, 2.4), core, bevel=0)
    box('inB', (x0 - .5, yb, -.05), (x1 + .5, yb + .1, 2.4), core, bevel=0); box('inT', (x0 - .5, 1.2, 1.95), (x1 + .5, yb, 2.4), core, bevel=0)
    blocks('bL', lambda u, v, d: (x0 - .06 + d, u, v), .62, yb, 0, 1.95, .3, .17, w, seed=91, depth=.05); blocks('bR', lambda u, v, d: (x1 + .06 - d, u, v), .62, yb, 0, 1.95, .3, .17, w, seed=92, depth=.05)
    blocks('bB', flat(yb), x0 - .1, x1 + .1, 0, 1.95, .3, .17, w, seed=93, depth=.05)
    blocks('bF', lambda u, v, d: (u, v, d - .06), x0 - .1, x1 + .1, 0, yb, .36, .3, mat('inflag', (.34, .26, .2), .5, noise=.5, bump=.3, bscale=9, island=.5), seed=94, depth=.06)
    grid('runner', lambda u, v: (2.47 + .56 * u, .02 + (yb - .1) * v, .012), 1, 1, RED())
    grid('inban', lambda u, v: (2.91 + .44 * u, yb - .09, 1.62 - (1.0 + .12 * (1 - abs(2 * u - 1))) * v), 8, 8, BLUE(), solid=.01)
    tube('inrod', (2.85, yb - .09, 1.63), (3.41, yb - .09, 1.63), .018, .018, GOLD())
    lathe('inhoop', [(.15, 0), (.15, .015), (.12, .015), (.12, 0)], GOLD(), n=32, cap=False, loc=(3.13, yb - .11, 1.2)).rotation_euler = (math.pi / 2, 0, 0)
    for q in range(3):
        a = q * math.pi / 3; tube('insp', (3.13 - .13 * math.cos(a), yb - .12, 1.2 - .13 * math.sin(a)), (3.13 + .13 * math.cos(a), yb - .12, 1.2 + .13 * math.sin(a)), .011, .011, GOLD(), n=8)
    point((2.75, 1.45, 1.75), (1, .5, .16), 60, .12); point((2.75, .75, 1.6), (1, .55, .2), 20, .1)


def door_leaves(rect=DOOR, y=.05, knob=True):
    """Two planked, iron-strapped leaves hinged at the sides. Returns the hinge empties."""
    x0, x1, z0, z1 = rect
    w = (x1 - x0) / 2
    hinges = []
    for side in (0, 1):
        e = empty('hinge%d' % side, loc=(x0 if side == 0 else x1, y, z0))
        sg = 1 if side == 0 else -1
        n = 4
        for i in range(n):
            a, b = sg * (w * i / n + .003), sg * (w * (i + 1) / n - .003)
            box('plank', (min(a, b), 0, .0), (max(a, b), .06, z1 - z0), WOOD(), e, .012)
        for z in (.22, .5, .8):
            zz = z * (z1 - z0)
            a, b = 0, sg * w * .9
            box('strap', (min(a, b), -.022, zz - .035), (max(a, b), .0, zz + .035), IRON(), e, .008)
            for i in range(4): sphere('stud', .022, IRON(), e, (sg * w * (.12 + .24 * i), -.025, zz), (1, .7, 1), 12)
        o = lathe('ring', [(.055, -.008), (.065, 0), (.055, .008), (.045, 0), (.055, -.008)], GOLD(), e, 24, cap=False, loc=(sg * w * .8, -.04, .43 * (z1 - z0)))
        o.rotation_euler = (math.pi / 2, 0, 0)
        hinges.append(e)
    return hinges


def swing(h, open_):
    a = math.radians(84) * open_
    h[0].rotation_euler = (0, 0, a); h[1].rotation_euler = (0, 0, -a)


def main_camera(): return camera(D, H, 12.8, 2.4)


if __name__ == '__main__':
    draft = 'draft' in sys.argv
    reset(48 if draft else 256)
    info = build(); interior(); h = door_leaves(); swing(h, 0)
    main_camera()
    k = 1 if draft else 2
    if 'door' not in sys.argv: render('ext_scene.png', 1280 * k, 720 * k)
    if draft: sys.exit()
    # The door opening, with the light it lets out: a crop round the door.
    for i in range(16):
        swing(h, i / 15)
        render('door/%02d.png' % i, 2560, 1440, (780 * 2, 380 * 2, 1050 * 2, 690 * 2), 160)
