# knight.py: Sir Rollo, who travels by log-rolling on top of the Round Table.
# He is posed by code at every moment t, matching engine/timeline.js, and baked to sprites.
#   python knight.py ext|hall [test]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *

R = 0.42                       # table radius
L = 2 * math.pi * R / 3        # one stride = two of the table's six repeats, so the roll loops
HALL = 1.23                    # he is drawn bigger indoors
SEAT = 0.36
TAU = 2 * math.pi


class Knight:
    def __init__(self, scale=1.0):
        self.rig = empty('rig'); self.rig.scale = (scale,) * 3
        rig = self.rig
        steel, gold, red, blue, black = STEEL(), GOLD(), RED(), BLUE(), BLACK()
        # Everything on `body` is in body space: x forward, y left, z up from the soles.
        b = self.body = empty('body', rig)
        lathe('tunic', [(.10, .22), (.255, .20), (.235, .30), (.205, .40), (.215, .50), (.19, .62), (.12, .69), (.05, .70)], blue, b, 36, sy=.95)
        lathe('hem', [(.258, .195), (.268, .20), (.258, .235), (.248, .235)], gold, b, 36, cap=False, sy=.95)
        lathe('belt', [(.208, .385), (.222, .39), (.222, .435), (.208, .44)], mat('leather', (.12, .045, .015), .5), b, 36, cap=False, sy=.97)
        box('buckle', (.2, -.04, .38), (.235, .04, .445), gold, b, .01)
        for q in range(6):  # a wheel on the chest
            a = q * math.pi / 6
            tube('sp', (.2, .07 * math.cos(a), .54 + .07 * math.sin(a)), (.2, -.07 * math.cos(a), .54 - .07 * math.sin(a)), .008, .008, gold, b, 8)
        lathe('gorget', [(.14, .66), (.17, .68), (.15, .73)], steel, b, 32)
        # Bucket helm
        h = self.head = empty('head', b, (0, 0, .70))
        lathe('helm', [(.17, .0), (.205, .02), (.215, .2), (.205, .33), (.17, .385), (.05, .41), (.0, .412)], steel, h, 48, cap=False)
        for z, r in ((.015, .206), (.33, .208)):
            lathe('band', [(r, z), (r + .012, z + .006), (r + .012, z + .032), (r, z + .038)], gold, h, 48, cap=False)
        arc = lambda r, z0, z1, a0, a1: (lambda u, v: (r * math.cos(lerp(a0, a1, u)), r * math.sin(lerp(a0, a1, u)), lerp(z0, z1, v)))
        grid('slit', arc(.2185, .185, .262, -1.0, 1.0), 24, 1, black, h)
        grid('slitT', arc(.222, .262, .285, -1.08, 1.08), 24, 1, gold, h, solid=.014)
        grid('slitB', arc(.222, .162, .185, -1.08, 1.08), 24, 1, gold, h, solid=.014)
        grid('nose', arc(.226, .03, .335, -.07, .07), 4, 1, gold, h, solid=.014)
        for a in (-.75, -.55, .55, .75):
            for z in (.07, .11): sphere('hole', .011, black, h, (.214 * math.cos(a), .214 * math.sin(a), z), seg=10)
        self.eyes = [sphere('eye', .03, emitter('eyes', (1, .86, .5), 3.0), h, (.213 * math.cos(a), .213 * math.sin(a), .223), (.35, .8, 1.0), 16) for a in (-.32, .32)]
        self.plume = [sphere('pl', 1, RED(), rig, seg=14) for _ in range(16)]
        # Limbs
        self.arm, self.leg = [], []
        mail = mat('mail', (.32, .34, .39), .42, .9, bump=1.0, bscale=90)
        for i in (0, 1):
            self.arm.append([sphere('pauldron', .088, steel, rig, seg=20), lathe('ua', [(.05, 0), (.05, .16)], mail, rig, 16), sphere('elb', .054, steel, rig, seg=14),
                             lathe('fa', [(.045, 0), (.07, .1), (.075, .13)], steel, rig, 18), sphere('hand', .07, steel, rig, seg=16)])
            self.leg.append([lathe('th', [(.075, 0), (.065, .17)], mail, rig, 16), sphere('knee', .068, steel, rig, seg=16), lathe('sh', [(.06, 0), (.068, .1), (.06, .17)], steel, rig, 18),
                             sphere('boot', .082, steel, rig, scale=(1.45, .85, .72), seg=20)])
        self.cape = grid('cape', lambda u, v: (u, v, 0), 10, 16, RED(), rig, solid=.014, subsurf=1)
        self.trim = None
        self.table()
        star = []
        for i in range(10):
            a = i * math.pi / 5 + math.pi / 2; r = .06 if i % 2 == 0 else .026
            star.append((r * math.cos(a), 0, r * math.sin(a)))
        self.stars = [mesh('star', star, [tuple(range(10))], emitter('star', (1, .5, .03), 1.3), rig, solid=.02) for _ in range(5)]
        # A three-legged stool (only shown indoors)
        self.stool = empty('stool', rig)
        lathe('st', [(.2, SEAT - .07), (.225, SEAT - .06), (.225, SEAT - .015), (.21, SEAT)], WOOD(), self.stool, 28)
        for a in (.6, 2.55, 4.7): tube('sl', (.13 * math.cos(a), .13 * math.sin(a), SEAT - .05), (.21 * math.cos(a), .21 * math.sin(a), 0), .032, .026, DARKWOOD(), self.stool, 12)
        self.show(self.stool, False)

    def show(self, e, on):
        for o in e.children: o.hide_render = not on

    def table(self):
        t = self.tab = empty('table', self.rig)
        green, cream = mat('tgreen', (.035, .20, .075), .42, noise=.35, nscale=9, coat=.4), mat('tcream', (.80, .66, .42), .45, noise=.35, nscale=9, coat=.4)
        for i in range(12):
            a0, a1 = TAU * i / 12, TAU * (i + 1) / 12
            n = 6; P = [(.10 * math.cos(lerp(a0, a1, k / n)), .10 * math.sin(lerp(a0, a1, k / n))) for k in range(n + 1)] + [(R * .87 * math.cos(lerp(a1, a0, k / n)), R * .87 * math.sin(lerp(a1, a0, k / n))) for k in range(n + 1)]
            mesh('wedge', [(x, y, .062) for x, y in P], [tuple(range(len(P)))], cream if i % 2 else green, t)
            s = sphere('stud', .017, GOLD(), t, (R * .935 * math.cos(a0), R * .935 * math.sin(a0), .068), (1, 1, .6), 12)
            tube('inlay', (.13 * math.cos(a0), .13 * math.sin(a0), .063), (R * .86 * math.cos(a0), R * .86 * math.sin(a0), .063), .005, .005, GOLD(), t, 8)
        lathe('rim', [(R * .865, .055), (R * .88, .072), (R * .985, .07), (R, .055), (R, -.055), (R * .985, -.065), (R * .9, -.065)], WOOD(), t, 72, cap=False)
        lathe('tyre', [(R - .002, -.03), (R + .006, -.026), (R + .006, .026), (R - .002, .03)], IRON(), t, 72, cap=False)
        lathe('under', [(R * .95, -.05), (R * .95, .05)], DARKWOOD(), t, 48)
        # The rose in the middle
        for k in range(6):
            a = TAU * k / 6
            sphere('petal', .05, RED(), t, (.075 * math.cos(a), .075 * math.sin(a), .066), (1, 1, .35), 16)
            sphere('petal2', .03, mat('white', (.9, .86, .78), .5), t, (.04 * math.cos(a + .52), .04 * math.sin(a + .52), .078), (1, 1, .35), 14)
        sphere('rosehub', .024, GOLD(), t, (0, 0, .088), seg=14)
        self.ped = empty('ped', t, (0, 0, -.05))
        lathe('pd', [(.05, 0), (.07, -.06), (.045, -.14), (.06, -.26), (.05, -.36), (.16, -.42), (.17, -.45)], DARKWOOD(), self.ped, 28)

    def limb(self, a, c, l0, l1, hint):
        a, c = Vector(a), Vector(c)
        d = c - a
        m = l0 + l1 - .002
        if d.length > m: c = a + d.normalized() * m; d = c - a
        n = max(d.length, .02)
        x = (l0 * l0 - l1 * l1 + n * n) / (2 * n)
        h = math.sqrt(max(0, l0 * l0 - x * x))
        dn = d.normalized(); hv = Vector(hint); hv = hv - dn * hv.dot(dn)
        hv = hv.normalized() if hv.length > 1e-4 else Vector((0, 0, 1))
        return a + dn * x + hv * h, c

    def pose(self, p):
        """p: x y z yaw pitch roll sq | hands (body space) feet (world, from the anchor) | wind wave | table"""
        yaw = p.get('yaw', -.55)
        sq = p.get('sq', 1.0)
        c = .5  # he tumbles about his middle
        M = Matrix.Translation((p.get('x', 0), p.get('y', 0), p.get('z', 0))) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Translation((0, 0, c * sq)) @ Matrix.Rotation(p.get('pitch', 0), 4, 'Y') @ Matrix.Rotation(p.get('roll', 0), 4, 'X') @ Matrix.Diagonal((1 / math.sqrt(sq), 1 / math.sqrt(sq), sq, 1)) @ Matrix.Translation((0, 0, -c))
        self.body.matrix_basis = M
        self.head.rotation_euler = (p.get('hroll', 0), p.get('hpitch', 0), p.get('hyaw', 0))
        for e in self.eyes: e.scale = (.35, .8, 1.0 * p.get('eye', 1))
        F = (Matrix.Rotation(yaw, 3, 'Z') @ Vector((1, 0, 0)))
        for i, s in ((0, -1), (1, 1)):
            sh = M @ Vector((0, s * .205, .60))
            ha = M @ Vector(p['hands'][i])
            el, ha = self.limb(sh, ha, .17, .17, (M.to_3x3() @ Vector((-.5, s * .6, -.6))))
            A = self.arm[i]
            A[0].location = sh; aim(A[1], sh, el); A[2].location = el; aim(A[3], el, ha); A[4].location = ha
            hip = M @ Vector((0, s * .095, .33))
            fw = M @ Vector(p['feetb'][i]) if 'feetb' in p else Vector(p['feet'][i]) + Vector((0, 0, .055))
            kn, ft = self.limb(hip, fw, .17, .17, F + Vector((0, 0, .3)))
            G = self.leg[i]
            aim(G[0], hip, kn); G[1].location = kn; aim(G[2], kn, ft)
            G[3].location = ft + F * .035
            G[3].rotation_euler = (0, p.get('toe', (0, 0))[i], yaw)
        # Cape and plume follow the body and trail in the wind
        w, ph = p.get('wind', 0), p.get('wave', 0)
        th0, th1 = lerp(.10, 1.0, w), lerp(.28, 1.5, w)

        def cape(u, v):
            uu = u * 2 - 1
            th = lerp(th0, th1, v)
            ln = .50 * v
            am = lerp(.012, .055, w) * v
            wob = am * math.sin(ph - v * 5.5 + uu * 1.1)
            x = -.175 - ln * math.sin(th) + .07 * uu * uu * (1 - .5 * v) + wob * math.cos(th)
            z = .675 - ln * math.cos(th) + wob * math.sin(th) + .02 * (1 - uu * uu) * (1 - v)
            y = uu * (.155 + .11 * v) + .025 * v * math.sin(uu * 9)
            return M @ Vector((x, y, z))
        move_grid(self.cape, cape, 10, 16)
        self.cape.hide_render = bool(p.get('nocape'))
        HM = M @ Matrix.Translation((0, 0, .70)) @ self.head.rotation_euler.to_matrix().to_4x4()
        q = Vector((-.03, 0, .40))
        for i, o in enumerate(self.plume):
            s = i / 15
            ang = lerp(1.5, lerp(3.9, 3.25, w), s ** .8) + .22 * s * math.sin(ph - s * 4)
            o.matrix_basis = Matrix.Translation(HM @ (q + Vector((0, .022 * math.sin(i * 2.1), .016 * math.cos(i * 2.9)))))
            r = .034 + .042 * math.sin(math.pi * min(1, s * .85 + .12)) ** 1.0
            f = 1.12 + .22 * math.sin(i * 2.4); o.scale = (r * 1.15 * f, r * .95 * f, r * f)
            q = q + Vector((math.cos(ang), .12 * math.sin(ph * 1 - s * 3) * s, math.sin(ang))) * .031
        # The Round Table
        T = p['table']
        if T.get('back') is not None:  # carried on his back like a shell
            k = T['back']
            A = Matrix.Translation((T['x'], T['y'], T['z'])) @ Matrix.Rotation(math.pi / 2, 4, 'X')
            B = M @ Matrix.Translation((-.33, 0, .50)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2 - .08, 4, 'X')
            loc = A.to_translation().lerp(B.to_translation(), k); rot = A.to_quaternion().slerp(B.to_quaternion(), k)
            TM = Matrix.Translation(loc) @ rot.to_matrix().to_4x4()
        else:
            TM = Matrix.Translation((T['x'], T['y'], T['z'])) @ Matrix.Rotation(T.get('lean', 0), 4, 'Y') @ Matrix.Rotation(math.pi / 2 * (1 - T.get('flat', 0)), 4, 'X')
        self.tab.matrix_basis = TM @ Matrix.Rotation(-T.get('d', 0) / R, 4, 'Z')
        k = T.get('ped', 0)
        self.ped.scale = (1, 1, max(k, .001)); self.show(self.ped, k > .02)
        st = p.get('stars')
        for i, o in enumerate(self.stars):
            o.hide_render = st is None
            if st is not None:
                a = st * 7 + i * TAU / 5
                o.location = HM @ Vector((.30 * math.cos(a), .30 * math.sin(a), .47 + .03 * math.sin(a * 2)))
                o.rotation_euler = (0, a, 0); g = min(1, p.get('stark', 1)); o.scale = (g, g, g)


# ---------------------------------------------------------------- moves
def roll(d, e=1.0, wave=None, **kw):
    """Back-pedalling on top of a wheel that has rolled d units. e = 1 flat out, 0 still, -1 braking hard."""
    feet = []
    th = L / 4 / R
    for i in (0, 1):
        u = (d / L + i / 2) % 1
        y = (-.05, .05)[i]
        if u < .5:  # planted: carried forwards by the rim
            a = lerp(-th, th, u / .5); up = 0
        else:       # lifted and thrown back again
            q = (u - .5) / .5
            a = lerp(th, -th, ease(q)); up = .11 * math.sin(math.pi * q)
        rr = R + .01 + up
        feet.append((rr * math.sin(a), y, R + rr * math.cos(a)))
    ph = TAU * d / L
    run = max(0, e); br = max(0, -e)
    hands = []
    for i, s in ((0, -1), (1, 1)):
        a = ph + math.pi * i
        pump = Vector((.10 + .16 * math.cos(a), s * .30, .60 + .13 * math.sin(a)))
        flail = Vector((.22 * math.cos(ph * .5 + i * 2.4), s * .30, .74 + .20 * math.sin(ph * .5 + i * 2.4)))
        rest = Vector((.02, s * .36, .56))
        v = rest.lerp(pump, run).lerp(flail, br)
        hands.append(v)
    p = dict(x=0, y=0, z=2 * R + .012 + .022 * math.cos(2 * ph) - .02, yaw=-.55, pitch=.17 * run - .30 * br, roll=.05 * math.sin(ph), hands=hands, feet=feet,
             hpitch=-.08 * run + .2 * br, wind=.12 + .80 * run + .25 * br, wave=ph if wave is None else wave, table=dict(x=0, y=0, z=R, d=d))
    p.update(kw)
    return p


def mixp(a, b, k):
    """Blend two poses (numbers and point lists)."""
    if k <= 0: return a
    if k >= 1: return b
    o = dict(b)
    for key in ('x', 'y', 'z', 'yaw', 'pitch', 'roll', 'sq', 'hpitch', 'hyaw', 'hroll', 'wind', 'wave', 'eye'):
        df = dict(sq=1, eye=1, yaw=-.55).get(key, 0)
        o[key] = lerp(a.get(key, df), b.get(key, df), k)
    for key in ('hands', 'feet'):
        o[key] = [Vector(p).lerp(Vector(q), k) for p, q in zip(a[key], b[key])]
    return o


def dist_ext(t):
    q = min(t, 4) / 4; b = .85; v = 1 / (b + (1 - b) / 2); k = max(0, q - b)
    return 9.75 * (v * q - v * k * k / (2 * (1 - b)))


def dist_hall(t):
    return 5.85 * ease(prog(t, 7.2, 9.4)) / HALL


def stand_pose(yaw, y=0, x=0, hands=None, **kw):
    f = Matrix.Rotation(yaw, 3, 'Z')
    feet = [f @ Vector((0, s * .10, 0)) + Vector((x, y, 0)) for s in (-1, 1)]
    p = dict(x=x, y=y, z=0, yaw=yaw, hands=hands or [(.08, -.29, .36), (.08, .29, .36)], feet=feet, wind=.05, wave=0)
    p.update(kw)
    return p


def ext(t):
    d = dist_ext(t)
    if t < 4.0:
        e = lerp(1, -1, ease(prog(t, 3.35, 3.7))) if t < 3.8 else lerp(-1, 0, ease(prog(t, 3.8, 4.0)))
        return roll(d, e, wave=TAU * d / L)
    w = TAU * d / L + (t - 4) * 9
    away = math.pi / 2
    base = roll(d, 0, wave=w)
    # The table stops dead under him, then trundles off and comes back.
    tx = .66 * ease(prog(t, 4.12, 4.55)) - .66 * ease(prog(t, 4.68, 5.05))
    ty = -.92 * ease(prog(t, 4.68, 5.0))
    tab = dict(x=tx, y=ty, z=R, d=d + tx)
    if t < 4.14:
        q = math.sin(math.pi / 2 * prog(t, 4.0, 4.14))
        base.update(sq=1 - .22 * q, pitch=.35 * q, table=tab, hands=[(-.2, -.3, .5), (-.2, .3, .5)])
        return base
    if t < 4.45:  # hurled at the door, helmet first
        q = prog(t, 4.14, 4.45)
        z = lerp(2 * R, .30, q * q) + .42 * math.sin(math.pi * q) * (1 - q * .4)
        yaw = lerp(-.55, away, ease(min(1, q * 1.5)))
        y = lerp(0, -.62, q)
        F = Vector((math.cos(yaw), math.sin(yaw), 0))
        back = [Vector((0, y, z + .45)) - F * .30 + Vector((s * .10, 0, .02 * s)) for s in (1, -1)]
        return dict(x=0, y=y, z=z, yaw=yaw, pitch=1.25 * ease(q), sq=1.08, hands=[(.12, -.2, .95), (.12, .2, .95)], feet=back, feetb=[(-.03, -.12, -.03 + .05 * math.sin(t * 40)), (-.03, .12, -.03 - .05 * math.sin(t * 40))], wind=.55, wave=w, table=tab)
    # BONK. He drops to his feet, seeing stars, while the door gives way.
    q = prog(t, 4.45, 4.68)
    daze = 1 - ease(prog(t, 4.95, 5.2))
    sway = .16 * daze * math.sin((t - 4.45) * 11)
    zz = .30 * (1 - q * q)
    sp = [(.0, -.40, .48), (.0, .40, .48)]
    p = stand_pose(away, y=lerp(-.62, -.55, q), hands=sp, wind=.1 + .5 * (1 - q), wave=w, roll=sway, hroll=-sway * 1.3, stars=t if t < 5.25 else None, stark=prog(t, 4.45, 4.55) * (1 - prog(t, 5.05, 5.25)))
    p['z'] = zz
    p['pitch'] = lerp(1.0, -.12, ease(q)) if q < 1 else -.12 * daze
    p['sq'] = lerp(.68, 1.08, ease(q)) if q < 1 else 1 + .10 * math.cos((t - 4.68) * 22) * math.exp(-(t - 4.68) * 9)
    if q < 1: p['feet'] = [Vector(f) + Vector((0, -.12 * (1 - q), zz * .8)) for f in p['feet']]
    p['table'] = tab
    grab = ease(prog(t, 4.95, 5.12)); lift = ease(prog(t, 5.12, 5.32))
    if grab > 0:
        p = mixp(p, dict(p, hands=[(-.27, -.36, .52), (-.27, .36, .52)], sq=.86, pitch=-.05), grab)
        p = mixp(p, dict(p, sq=1.0, pitch=.10), lift)
        p['table'] = dict(tab, back=lift); p['nocape'] = grab > .5
    if t >= 5.3:  # in he waddles, wearing the table
        q = prog(t, 5.3, 6.5)
        y = -.55 + 3.5 * (q ** 1.25)
        ph = (t - 5.3) * TAU * 2.1
        p['y'] = y; p['roll'] = .13 * math.sin(ph); p['hroll'] = -.1 * math.sin(ph)
        p['z'] = .035 * abs(math.sin(ph))
        p['feet'] = [Vector((-s * .11 * -1, y + .13 * math.cos(ph) * -s, .10 * max(0, math.sin(ph) * -s))) for s in (-1, 1)]
        p['feet'] = [p['feet'][1], p['feet'][0]] if p['feet'][0][0] < 0 else p['feet']
        p['wave'] = w
    return p


def hall(t):
    d = dist_hall(t)
    away = math.pi / 2
    if t < 7.14:
        # Peeking over the table, then a vault up on to it.
        hop = prog(t, 6.84, 7.1)
        a = stand_pose(-.75, y=.30, hands=[(.27, -.2, .72), (.27, .2, .72)], hyaw=.5 * math.sin(max(0, t - 6.5) * 9), wave=t * 5, sq=1 - .18 * ease(prog(t, 6.74, 6.84)))
        b = roll(0, 0, wave=t * 5)
        p = mixp(a, b, ease(hop))
        p['z'] = lerp(0, 2 * R, ease(hop)) + .38 * math.sin(math.pi * hop)
        p['feet'] = [Vector(f) + Vector((0, 0, .36 * math.sin(math.pi * hop))) for f in p['feet']]
        if hop > 0: p['hands'] = [Vector(h).lerp(Vector((.05, s * .34, .85)), math.sin(math.pi * hop)) for h, s in zip(p['hands'], (-1, 1))]
        p['table'] = dict(x=0, y=0, z=R, d=0)
        return p
    if t < 9.4:
        e = ease(prog(t, 7.14, 7.55)) if t < 8.95 else lerp(1, -1, ease(prog(t, 8.95, 9.2))) if t < 9.2 else lerp(-1, 0, ease(prog(t, 9.2, 9.4)))
        p = roll(d, e, wave=TAU * d / L)
        if t < 7.3: p['sq'] = 1 - .16 * math.sin(math.pi * prog(t, 7.1, 7.3))
        return p
    w = TAU * d / L + (t - 9.4) * 7
    # The table flips flat, sprouts its pedestal and lands as his desk.
    k = prog(t, 9.48, 9.92)
    thud = math.exp(-max(0, t - 9.92) * 14) * math.sin(max(0, t - 9.92) * 40) * .03
    flat_z = .50
    tab = dict(x=0, y=lerp(0, .80, ease(k)), z=lerp(R, flat_z, k) + .42 * math.sin(math.pi * k) + thud, flat=ease(prog(t, 9.5, 9.86)), d=d + .5 * ease(k), ped=ease(prog(t, 9.62, 9.86)))
    if t < 9.5:
        q = prog(t, 9.4, 9.5)
        p = roll(d, 0, wave=w); p.update(sq=1 - .24 * q, hands=[(-.15, -.3, .42), (-.15, .3, .42)], table=tab)
        return p
    seat_z = SEAT - .20
    sitf = lambda z: [Vector((s * .11, .27, .0 + z)) for s in (1, -1)]
    if t < 10.02:  # up, a full spin, and down on to the stool
        q = prog(t, 9.5, 10.02)
        z = lerp(2 * R, seat_z, q) + .72 * math.sin(math.pi * q)
        yaw = lerp(-.55, away + TAU, ease(q))
        F = Vector((math.cos(yaw), math.sin(yaw), 0)); S = Vector((-F.y, F.x, 0))
        feet = [Vector((0, 0, z + .10)) + F * (.16 + .1 * q) + S * s * .1 for s in (-1, 1)]
        feet = [f.lerp(g, ease(prog(q, .75, 1))) for f, g in zip(feet, sitf(0))]
        up = math.sin(math.pi * q)
        return dict(x=0, y=0, z=z, yaw=yaw, pitch=-.1 * up, sq=1 + .06 * up, hands=[(.05, s * .33, .5 + .35 * up) for s in (-1, 1)], feet=feet, wind=.15 + .45 * up, wave=w, table=tab)
    s0 = t - 10.02
    sq = 1 - .26 * math.exp(-s0 * 9) * math.cos(s0 * 24)
    calm = [(.27, -.17, .50), (.27, .17, .50)]
    p = dict(x=0, y=0, z=seat_z, yaw=away, sq=sq, hands=[Vector((.05, s * .33, .5)).lerp(Vector(c), ease(prog(t, 10.1, 10.3))) for s, c in zip((-1, 1), calm)], feet=sitf(0), wind=.04, wave=w, table=tab,
             hroll=.12 * math.sin(max(0, t - 10.2) * 9) * (t < 10.5))
    if t >= 10.5:  # the reveal: a jolt, then both fists in the air
        j = t - 10.5
        jump = .22 * math.sin(math.pi * prog(j, .02, .32))
        cheer = ease(prog(j, .1, .35))
        beat = abs(math.sin(math.pi * 2.0 * max(0, j - .35)))
        p['z'] = seat_z + jump + .07 * beat * cheer
        p['sq'] = 1 + .10 * math.sin(math.pi * prog(j, 0, .3)) - .05 * (1 - beat) * cheer
        up = [(.02, s * (.36 + .02 * beat), .86 + .05 * beat) for s in (-1, 1)]
        p['hands'] = [Vector(a).lerp(Vector(b), cheer) for a, b in zip(p['hands'], up)]
        p['hroll'] = .14 * math.sin(math.pi * 2 * j) * cheer
        p['feet'] = sitf(jump * .8)
        p['wind'] = .04 + .3 * jump / .22 + .08 * beat
        p['wave'] = w
    return p


# ---------------------------------------------------------------- baking
EXT_BOX = (2.7, 2.85, 1.18)    # width, height, centre z (units)
HALL_BOX = (3.0, 3.5, 1.55)
EXT_PX, HALL_PX = 200, 150      # pixels per unit


def shoot(path, box, D, H, px, x, sub=None):
    W, Hh, cz = box
    camera(D, H, W, cz, x)
    render(path, W * px, Hh * px, None, sub)


def bake(kind, test):
    draft = test
    reset(32 if draft else 96)
    if kind == 'ext':
        import exterior as E
        E.build(); castle = list(bpy.data.objects); E.interior(); hinges = E.door_leaves()
        for o in castle: o.visible_shadow = False   # the towers would throw hard shadows across him
        lamps = [(o, o.data.energy) for o in bpy.data.objects if o.type == 'LIGHT' and o not in castle]

        def door(q):
            E.swing(hinges, q)
            for o, e in lamps: o.data.energy = e * q
        hide_from_camera(bpy.data.objects)
        k = Knight(1.0); k.rig.location = (2.75, -.12, 0)
        fill = area((0.5, -5, 3), (2.75, 0, 1), (1, .72, .5), 60, 2, 2); fill.visible_camera = False
        go = lambda p, path: (k.pose(p), shoot(path, EXT_BOX, E.D, E.H, EXT_PX, 2.75))
        if test:
            for i, t in enumerate((0.33, 1.0, 1.1, 3.7, 4.1, 4.3, 4.42, 4.5, 4.75, 5.05, 5.35, 5.8)):
                door(ease(prog(t, 4.4, 5.3))); go(ext(t), 'test/ext_%02d.png' % i)
            return
        door(0)
        for i in range(20): go(roll(i / 20 * L), 'kn/run_%03d.png' % i)
        for i in range(93):
            t = 3.4 + i / 30
            door(ease(prog(t, 4.4, 5.3))); go(ext(t), 'kn/ext_%03d.png' % i)
    else:
        import hall as HL
        HL.build(); sw = HL.light(0)
        hide_from_camera(bpy.data.objects)
        for o in bpy.data.objects: o.visible_shadow = False
        k = Knight(HALL)
        go = lambda p, path: (k.pose(p), shoot(path, HALL_BOX, HL.D, HL.H, HALL_PX, k.rig.location.x))
        k.rig.location = (0.2, 0, 0)
        if test:
            for i, t in enumerate((6.6, 6.95, 7.3, 8.3, 9.2, 9.45, 9.65, 9.8, 9.95, 10.3, 10.7, 11.6)):
                k.show(k.stool, t >= 9.4)
                k.rig.location = (HL.SEAT_X if t > 9 else .2 if t > 7.2 else HL.DOOR_X, 0, 0)
                if t >= 10.5: HL.light(1)
                go(hall(t), 'test/hall_%02d.png' % i)
            return
        for i in range(20): go(roll(i / 20 * L), 'kn/walk_%03d.png' % i)
        for i in range(33):  # 6.5 to 7.6
            t = 6.5 + i / 30; k.rig.location = (HL.DOOR_X + dist_hall(t) * HALL, 0, 0)
            go(hall(t), 'kn/in_%03d.png' % i)
        for i in range(46):  # 9.0 to 10.5
            t = 9.0 + i / 30; k.rig.location = (HL.SEAT_X, 0, 0); k.show(k.stool, t >= 9.4 - 1e-6)
            go(hall(t), 'kn/sit_%03d.png' % i)
        HL.light(1)
        for i in range(60):  # 10.5 to 12.5, then it repeats its cheering
            go(hall(10.5 + i / 30), 'kn/cheer_%03d.png' % i)
        # The stool on its own, waiting for him
        for o in list(k.rig.children_recursive): o.hide_render = o.parent is not k.stool
        HL.light(0); shoot('stool.png', HALL_BOX, HL.D, HL.H, HALL_PX, HL.SEAT_X)


if __name__ == '__main__':
    bake(sys.argv[1], 'test' in sys.argv)
