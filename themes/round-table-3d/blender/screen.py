# screen.py: the tapestry on the projector screen, with the Omarchy wordmark in solid gold.
# Also the small loose pieces: sky, clouds, flag, flame, snail, windmill sails.
#   python screen.py [only-name]
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

HERE = os.path.dirname(os.path.abspath(__file__))


def logo_polys():
    """Read the outlines out of engine/omarchy-logo.js (it only uses m, h, v, l and z)."""
    src = open(os.path.join(HERE, '../../../engine/omarchy-logo.js')).read()
    out = []
    for d in re.findall(r"\['(m[^']+)'", src):
        x = y = sx = sy = 0; cur = []; subs = []
        for c, args in re.findall(r'([mMhHvVlLzZ])([^mMhHvVlLzZ]*)', d):
            n = [float(v) for v in re.findall(r'-?(?:\d+\.\d+|\.\d+|\d+)', args)]
            if c in 'zZ':
                subs.append(cur); cur = []; x, y = sx, sy
            elif c in 'mM':
                if cur: subs.append(cur)
                x, y = (x + n[0], y + n[1]) if c == 'm' else (n[0], n[1]); sx, sy = x, y; cur = [(x, y)]
                for i in range(2, len(n), 2): x += n[i]; y += n[i + 1]; cur.append((x, y))
            else:
                if not cur: cur = [(x, y)]
                if c == 'h':
                    for v in n: x += v; cur.append((x, y))
                if c == 'H':
                    for v in n: x = v; cur.append((x, y))
                if c == 'v':
                    for v in n: y += v; cur.append((x, y))
                if c == 'V':
                    for v in n: y = v; cur.append((x, y))
                if c in 'lL':
                    for i in range(0, len(n), 2):
                        x, y = (x + n[i], y + n[i + 1]) if c == 'l' else (n[i], n[i + 1]); cur.append((x, y))
        if len(cur) > 2: subs.append(cur)
        clean = []
        for s in subs:
            q = []
            for p in s:
                if not q or math.hypot(p[0] - q[-1][0], p[1] - q[-1][1]) > .5: q.append(p)
            if len(q) > 1 and math.hypot(q[0][0] - q[-1][0], q[0][1] - q[-1][1]) < .5: q.pop()
            clean.append(q)
        out.append(clean)
    return out


def gold_logo(width, m, z=0.0, depth=.16, y=-.2):
    s = width / 1215
    obs = []
    for subs in logo_polys():
        cu = bpy.data.curves.new('logo', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
        cu.extrude = depth / 2; cu.bevel_depth = .028; cu.bevel_resolution = 2; cu.offset = -.024
        for q in subs:
            sp = cu.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = True
            for p, (a, b) in zip(sp.points, q): p.co = ((a - 607.5) * s, (142.5 - b) * s, 0, 1)
        cu.materials.append(m)
        o = bpy.data.objects.new('logo', cu); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, z); link(o); obs.append(o)
    return obs


def tapestry():
    """16 x 9 units of navy damask. Camera sees exactly that."""
    s = reset(192)
    s.render.film_transparent = False
    navy = mat('navy', (.006, .018, .10), .8, noise=.5, nscale=1.4, bump=.5, bscale=55, sheen=.15)
    damask = mat('damask', (.016, .045, .20), .5, noise=.3, nscale=3, bump=.5, bscale=60, sheen=.2)
    grid('cloth', lambda u, v: (-8.6 + 17.2 * u, .10 * math.sin(u * 26) * (.4 + .6 * v) + .05 * math.sin(u * 61 + v * 3), 5 - 10 * v), 160, 8, navy)
    # Woven diamonds, each with a tiny wheel
    def quad(cx, cz, r, m, y): mesh('dm', [(cx, y, cz + r), (cx + r * .72, y, cz), (cx, y, cz - r), (cx - r * .72, y, cz)], [(0, 1, 2, 3)], m, solid=.03, bevel=.01)
    for j in range(-4, 5):
        for i in range(-7, 8):
            cx, cz = i * 1.16 + (.58 if j % 2 else 0), j * .93
            if abs(cx) < 7.2 and abs(cz) < 3.7: quad(cx, cz, .36, damask, -.17); quad(cx, cz, .13, mat('dgold', (.42, .24, .04), .5, .4), -.21)
    red = RED(); gold = GOLD()
    e = .0
    for a, b, c, d in ((-8.2, 8.2, 3.85, 4.7), (-8.2, 8.2, -4.7, -3.85), (-8.2, -7.35, -4.7, 4.7), (7.35, 8.2, -4.7, 4.7)): box('bd', (a, -.30, c), (b, -.05, d), red, bevel=.03)
    for r, w in ((0, .07), (.62, .05)):
        X, Z = 7.32 + r, 3.82 + r
        for p, q in (((-X, Z), (X, Z)), ((X, Z), (X, -Z)), ((X, -Z), (-X, -Z)), ((-X, -Z), (-X, Z))): tube('gt', (p[0], -.32, p[1]), (q[0], -.32, q[1]), w, w, gold, n=10)
    for i in range(-9, 10):
        for sg in (-1, 1): quad(i * .77, sg * 4.14, .19, gold, -.33)
    for i in range(-4, 5):
        for sg in (-1, 1): quad(sg * 7.63, i * .86, .19, gold, -.33)
    camera(60, 0, 16, 0)
    area((-7, -14, 9), (0, 0, 0), (1, .82, .6), 1500, 5, 5); area((9, -12, -2), (0, 0, 0), (.4, .5, 1), 500, 5, 5)
    world((.10, .12, .25), (.2, .12, .08), .5)
    return s


def card():
    """A banded light card behind the camera: it is what the flat gold faces reflect."""
    m = bpy.data.materials.new('card'); m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links; N.clear()
    tc = N.new('ShaderNodeTexCoord'); w = N.new('ShaderNodeTexWave'); w.bands_direction = 'DIAGONAL'
    w.inputs['Scale'].default_value = .035; w.inputs['Distortion'].default_value = 2.5; w.inputs['Detail'].default_value = 1
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.30, .22, .16, 1); r.color_ramp.elements[1].color = (2.4, 2.0, 1.5, 1)
    em = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial')
    Lk.new(tc.outputs['Object'], w.inputs[0]); Lk.new(w.outputs['Fac'], r.inputs[0]); Lk.new(r.outputs[0], em.inputs[0]); Lk.new(em.outputs[0], o.inputs[0])
    c = mesh('card', [(-60, -62, -60), (60, -62, -60), (60, -62, 60), (-60, -62, 60)], [(0, 1, 2, 3)], m)
    c.visible_diffuse = False


def emblems():
    gold, st = GOLD(), STEEL()
    # A crown above the wordmark
    e = empty('crown', loc=(0, -.5, 2.05))
    lathe('cb', [(.62, 0), (.68, .02), (.70, .22), (.64, .24)], gold, e, 48, cap=False, sy=.5)
    for k in range(12):
        a = k * math.pi / 6; x, y = .67 * math.cos(a), .335 * math.sin(a); h = .62 if k % 2 else .42
        tube('pt', (x, y, .18), (x * 1.18, y * 1.18, h), .13, .02, gold, e, 10); sphere('jw', .06, emitter('ruby', (.9, .02, .04), .8) if k % 2 else gold, e, (x * 1.19, y * 1.19, h + .04), seg=14)
    # Crossed swords and the Round Table below
    for sg in (-1, 1):
        a, b = Vector((-sg * 1.75, -.42 - .05 * sg, -1.72)), Vector((sg * 1.55, -.42 - .05 * sg, -3.22))
        d = (b - a).normalized(); n = Vector((-d.z, 0, d.x))
        w = .09
        mesh('blade', [a + n * w, a + d * 3.35 + n * w * .8, a + d * 3.62, a + d * 3.35 - n * w * .8, a - n * w], [(0, 1, 2, 3, 4)], st, solid=.05, bevel=.015)
        g = a + d * .1
        tube('gd', g + n * .32, g - n * .32, .055, .055, gold); tube('gr', g, g - d * .42, .05, .05, RED()); sphere('pm', .1, gold, loc=g - d * .46)
    c = (0, -.62, -2.47)
    e = empty('wheel', loc=c); e.rotation_euler = (math.pi / 2, 0, 0)
    for i in range(12):
        a0, a1 = i * math.pi / 6, (i + 1) * math.pi / 6
        mesh('w', [(0, 0, .05)] + [(.55 * math.cos(lerp(a0, a1, k / 4)), .55 * math.sin(lerp(a0, a1, k / 4)), .05) for k in range(5)], [(0, 1, 2, 3, 4, 5)], mat('tgreen', (.035, .20, .075), .42) if i % 2 else mat('tcream', (.80, .66, .42), .45), e)
    lathe('rim', [(.53, 0), (.53, .10), (.64, .10), (.66, 0)], gold, e, 64, cap=False); sphere('hub', .13, RED(), e, (0, 0, .07), (1, 1, .5))


def do_screen():
    s = tapestry()
    render('screen_off.png', 1440, 810)
    emblems()
    hot = gold_logo(12.2, mat('logogold', (1.0, .62, .14), 0.09, 1.0, bump=.10, bscale=1.4, emit=(1, .36, .03), power=.10))
    card()
    area((0, -9, 6), (0, 0, 0), (1, .75, .45), 520, 10, 2); area((0, -10, -6), (0, 0, 0), (1, .45, .15), 260, 10, 2)
    render('screen_on.png', 1440, 810)
    # The same letters white hot, alone
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE') and o not in hot: o.hide_render = True
    for o in hot: o.data.materials.clear(); o.data.materials.append(emitter('hot', (1, .55, .14), 6))
    s.render.film_transparent = True
    render('screen_hot.png', 1440, 810)


def do_sky():
    s = reset(64, look='AgX - Medium High Contrast')
    s.render.film_transparent = False
    m = bpy.data.materials.new('sky'); m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links; N.clear()
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeValToRGB'); em = N.new('ShaderNodeEmission'); o = N.new('ShaderNodeOutputMaterial')
    Lk.new(tc.outputs['Window'], sp.inputs[0]); Lk.new(sp.outputs['Y'], r.inputs['Fac'])
    e = r.color_ramp.elements
    e[0].position = .30; e[0].color = (1.0, .30, .05, 1); e[1].position = 1; e[1].color = (.022, .035, .17, 1)
    for p, c in ((.40, (.85, .18, .07)), (.52, (.46, .10, .15)), (.70, (.17, .08, .27))): q = e.new(p); q.color = (*c, 1)
    # Sunset glow low on the left
    vm = N.new('ShaderNodeVectorMath'); vm.operation = 'DISTANCE'; vm.inputs[1].default_value = (.13, .36, 0)
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .5; mr.inputs['From Max'].default_value = 0; mr.interpolation_type = 'SMOOTHERSTEP'
    Lk.new(tc.outputs['Window'], vm.inputs[0]); Lk.new(vm.outputs['Value'], mr.inputs['Value'])
    ad = N.new('ShaderNodeMix'); ad.data_type = 'RGBA'; ad.blend_type = 'ADD'; ad.inputs['B'].default_value = (1.1, .42, .07, 1)
    Lk.new(mr.outputs['Result'], ad.inputs['Factor']); Lk.new(r.outputs['Color'], ad.inputs['A']); Lk.new(ad.outputs['Result'], em.inputs[0]); Lk.new(em.outputs[0], o.inputs[0])
    mesh('plane', [(-20, 5, -20), (20, 5, -20), (20, 5, 20), (-20, 5, 20)], [(0, 1, 2, 3)], m)
    camera(14, 1, 12.8, 2.4)
    R = random.Random(2)
    for i in range(110):
        x, z = R.uniform(-9, 9), R.uniform(4.5, 8.5)
        sphere('star', R.uniform(.006, .016), emitter('st', (1, .9, .75), 1.6), loc=(x, 4.8, z), seg=8)
    render('sky.png', 1280, 720)


def do_clouds():
    s = reset(128)
    cm = mat('cloud', (.95, .85, .82), 1, sub=.5)
    t = bpy.data.textures.new('cl', 'CLOUDS'); t.noise_scale = .5
    R = random.Random(9)
    for cx, cz, w in ((-4.8, 3.9, 1.5), (-1.7, 4.75, 1.1), (1.6, 3.5, 1.3), (4.6, 4.5, 1.7), (-3.0, 2.75, .8)):
        for i in range(15):
            a = R.uniform(-1, 1); r = (1 - a * a * .8) * R.uniform(.24, .44) * w
            o = sphere('c', r, cm, loc=(cx + a * w, R.uniform(-.2, .3), cz + r * .45 * R.uniform(.4, 1.3)), scale=(1.25, 1, .85), seg=48)
            md = o.modifiers.new('d', 'DISPLACE'); md.texture = t; md.strength = .2 * w; md.texture_coords = 'GLOBAL'
    sun((1, .48, .22), 4.5, (98, 0, -48), 6); world((.12, .10, .34), (.8, .28, .22), .8)
    camera(14, 1, 12.8, 2.4)
    render('clouds.png', 1280, 720)


def do_bits():
    # Pennants for the spires: a looping wave
    reset(64)
    sun((1, .47, .19), 5.2, (71, 0, -64), 1.5); world((.07, .11, .42), (.55, .24, .30), .62)
    N_ = 16
    f = lambda ph: (lambda u, v: (.62 * u, .06 * u * math.sin(ph - u * 7), (.5 - v) * .26 * (1 - u * .75) + .05 * u * math.sin(ph - u * 6 + 1) - .03 * u))
    g = grid('flag', f(0), 20, 6, RED(), solid=.008)
    tube('pole', (0, 0, -.5), (0, 0, .22), .014, .012, GOLD()); sphere('pb', .028, GOLD(), loc=(0, 0, .23))
    for i in range(N_):
        move_grid(g, f(TAU * i / N_), 20, 6)
        camera(14, 0, .84, -.06, .34); render('flag/%02d.png' % i, 168, 160)
    # The snail
    reset(96)
    import exterior as E
    sun((1, .47, .19), 5.2, (71, 0, -64), 1.5); world((.07, .11, .42), (.55, .24, .30), .8)
    E.snail(); camera(14, 1, 1.6, .25, .35); render('snail.png', 480, 210)
    # Windmill sails, face on
    reset(96)
    sun((1, .47, .19), 5.2, (71, 0, -64), 1.5); world((.07, .11, .42), (.55, .24, .30), .7)
    cloth = mat('sail', (.85, .7, .5), .9)
    for k in range(4):
        e = empty('s'); e.rotation_euler = (0, k * math.pi / 2, 0)
        tube('sp', (0, 0, 0), (0, 0, 1.0), .022, .014, DARKWOOD(), e, 8)
        for i in range(8): tube('r', (0, 0, .2 + i * .11), (.2, 0, .2 + i * .11), .008, .008, DARKWOOD(), e, 6)
        box('sl', (.015, -.005, .2), (.2, .005, .97), cloth, e, bevel=0)
    sphere('hub', .06, DARKWOOD()); camera(14, 0, 2.1, 0); render('sails.png', 210, 210)
    # Torch flame: a loop of glowing, licking blobs
    s = reset(48, look='None')
    outer, mid, core = emitter('fo', (1, .13, .005), .9), emitter('fm', (1, .36, .02), 1.8), emitter('fc', (1, .75, .25), 4)
    obs = []
    for m, sc, y in ((outer, 1, .1), (mid, .66, 0), (core, .36, -.1)):
        obs.append((grid('fl', lambda u, v: (0, 0, 0), 24, 20, m), sc, y))
    for i in range(16):
        ph = TAU * i / 16
        for j, (g, sc, y) in enumerate(obs):
            def fl(u, v, sc=sc, y=y, j=j):
                w = .16 * math.sin(math.pi * min(1, v ** .62)) ** .9 * (1 - v * .25)
                x = (u * 2 - 1) * w + (.09 * v ** 1.5) * math.sin(ph - v * 5 + j) + .04 * v * math.sin(2 * ph - v * 9 + u * 2)
                return (x * (sc ** .8), y, v * (.54 + .05 * math.sin(ph * 2 + j * 2)) * sc)
            move_grid(g, fl, 24, 20)
        camera(14, 0, .5, .33); render('flame/%02d.png' % i, 100, 144)


TAU = 2 * math.pi
if __name__ == '__main__':
    only = sys.argv[1:] or ['screen', 'sky', 'clouds', 'bits']
    for n in only: globals()['do_' + n]()
