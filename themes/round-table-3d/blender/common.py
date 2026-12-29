# common.py: shared toolkit for the Round Table 3D renders (Blender 5 as a module).
# 1 unit = 100 px of the 1280x720 set, measured on the plane the character runs on (y = 0).
# x goes right, y goes away from the camera, z goes up; z = 0 is the ground line.
import bpy, math, random, os, addon_utils
import numpy as np
from mathutils import Vector, Matrix

OUT = os.environ.get('RT3D_OUT', '/tmp/rt3d/out')
os.makedirs(OUT, exist_ok=True)


def reset(samples=128, look='AgX - Medium High Contrast', exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable('cycles')
    p = bpy.context.preferences.addons['cycles'].preferences
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    try:
        p.compute_device_type = 'OPTIX'
        p.get_devices()
        for d in p.devices:
            d.use = d.type == 'OPTIX'
        s.cycles.device = 'GPU'
        s.cycles.denoiser = 'OPTIX'
    except Exception:
        s.cycles.device = 'CPU'
        s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.cycles.sample_clamp_indirect = 4
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.use_persistent_data = True
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = look
    s.view_settings.exposure = exposure
    return s


def link(ob, parent=None):
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def empty(name, parent=None, loc=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    return link(e, parent)


# ---------------------------------------------------------------- materials
_m = {}


def mat(name, color=(0.5, 0.5, 0.5), rough=0.6, metal=0.0, noise=0.0, nscale=6.0, bump=0.0, bscale=30.0,
        island=0.0, emit=None, power=0.0, sheen=0.0, color2=None, coat=0.0, sub=0.0):
    """One principled material. `island` varies brightness per stone/plank, `noise` mottles, `bump` roughens."""
    if name in _m:
        try:
            _m[name].name
            return _m[name]
        except ReferenceError:
            pass
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    if name == 'carpet': m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .1
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N['Principled BSDF']
    c = (*color, 1)
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Subsurface Weight'].default_value = sub
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = power
    tc = N.new('ShaderNodeTexCoord')
    if noise or island:
        c2 = (*(color2 or tuple(x * 0.45 for x in color)), 1)
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        mix.inputs['A'].default_value = c
        mix.inputs['B'].default_value = c2
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = nscale; n.inputs['Detail'].default_value = 6
        L.new(tc.outputs['Object'], n.inputs['Vector'])
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0.35; mr.inputs['From Max'].default_value = 0.68
        mr.inputs['To Max'].default_value = noise
        L.new(n.outputs['Fac'], mr.inputs['Value'])
        fac = mr.outputs['Result']
        if island:
            g = N.new('ShaderNodeNewGeometry')
            ma = N.new('ShaderNodeMath'); ma.operation = 'MULTIPLY_ADD'
            ma.inputs[1].default_value = island
            L.new(g.outputs['Random Per Island'], ma.inputs[0]); L.new(fac, ma.inputs[2])
            ma.use_clamp = True
            fac = ma.outputs[0]
        L.new(fac, mix.inputs['Factor'])
        L.new(mix.outputs['Result'], b.inputs['Base Color'])
    if bump:
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = bscale; n2.inputs['Detail'].default_value = 8
        L.new(tc.outputs['Object'], n2.inputs['Vector'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.03
        L.new(n2.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    _m[name] = m
    return m


def emitter(name, color, power):
    if name in _m:
        try:
            _m[name].name
            return _m[name]
        except ReferenceError:
            pass
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = power
    nt.links.new(e.outputs[0], o.inputs[0])
    _m[name] = m
    return m


STEEL = lambda: mat('steel', (0.56, 0.59, 0.66), 0.28, 1.0, bump=0.12, bscale=14)
GOLD = lambda: mat('gold', (0.95, 0.6, 0.16), 0.25, 1.0, bump=0.1, bscale=18)
IRON = lambda: mat('iron', (0.10, 0.10, 0.12), 0.45, 0.9, bump=0.4, bscale=25)
WOOD = lambda: mat('wood', (0.30, 0.14, 0.055), 0.6, noise=0.8, nscale=7, bump=0.35, bscale=22, island=0.45)
DARKWOOD = lambda: mat('darkwood', (0.13, 0.06, 0.028), 0.55, noise=0.7, nscale=6, bump=0.35, bscale=18, island=0.4)
RED = lambda: mat('red', (0.55, 0.012, 0.02), 0.72, noise=0.35, sheen=0.12)
BLUE = lambda: mat('blue', (0.008, 0.045, 0.27), 0.7, noise=0.3, sheen=0.05)
BLACK = lambda: mat('black', (0.006, 0.006, 0.008), 0.9)


# ---------------------------------------------------------------- meshes
def mesh(name, verts, faces, m=None, parent=None, smooth=False, bevel=0, seg=2, subsurf=0, solid=0):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.update()
    ob = bpy.data.objects.new(name, me)
    if m:
        me.materials.append(m)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    link(ob, parent)
    if solid:
        md = ob.modifiers.new('s', 'SOLIDIFY'); md.thickness = solid; md.offset = 0
    if bevel:
        md = ob.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'
        md.harden_normals = False
    if subsurf:
        md = ob.modifiers.new('ss', 'SUBSURF'); md.levels = md.render_levels = subsurf
    return ob


CUBE_F = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]


def box(name, lo, hi, m, parent=None, bevel=0.015):
    (a, b, c), (d, e, f) = lo, hi
    v = [(a, b, c), (a, e, c), (d, e, c), (d, b, c), (a, b, f), (a, e, f), (d, e, f), (d, b, f)]
    return mesh(name, v, CUBE_F, m, parent, bevel=bevel)


def lathe(name, prof, m, parent=None, n=40, smooth=True, loc=(0, 0, 0), cap=True, sy=1.0, ang=None):
    """Spin a list of (radius, z) round the z axis."""
    V, F = [], []
    for r, z in prof:
        for i in range(n):
            a = 2 * math.pi * i / n
            V.append((r * math.cos(a), r * math.sin(a) * sy, z))
    for j in range(len(prof) - 1):
        for i in range(n):
            k = (i + 1) % n
            F.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    if cap:
        F.append(tuple(reversed(range(n))))
        F.append(tuple((len(prof) - 1) * n + i for i in range(n)))
    ob = mesh(name, V, F, m, parent, smooth)
    ob.location = loc
    if smooth:
        md = ob.modifiers.new('es', 'EDGE_SPLIT'); md.split_angle = math.radians(38)
    return ob


def sphere(name, r, m, parent=None, loc=(0, 0, 0), scale=(1, 1, 1), seg=24):
    n, k = seg, seg // 2
    V = [(0, 0, r)] + [(r * math.sin(math.pi * j / k) * math.cos(2 * math.pi * i / n), r * math.sin(math.pi * j / k) * math.sin(2 * math.pi * i / n), r * math.cos(math.pi * j / k)) for j in range(1, k) for i in range(n)] + [(0, 0, -r)]
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for j in range(k - 2):
        for i in range(n):
            a, b = 1 + j * n + i, 1 + j * n + (i + 1) % n
            F.append((a, a + n, b + n, b))
    e = len(V) - 1
    F += [(e, 1 + (k - 2) * n + (i + 1) % n, 1 + (k - 2) * n + i) for i in range(n)]
    ob = mesh(name, V, F, m, parent, True)
    ob.location = loc; ob.scale = scale
    return ob


def tube(name, a, b, r0, r1, m, parent=None, n=16):
    """A tapered rod from a to b."""
    a, b = Vector(a), Vector(b)
    ob = lathe(name, [(r0, 0), (r1, (b - a).length)], m, parent, n)
    aim(ob, a, b)
    return ob


def aim(ob, a, b):
    a, b = Vector(a), Vector(b)
    ob.rotation_mode = 'QUATERNION'
    ob.location = a
    ob.rotation_quaternion = (b - a).to_track_quat('Z', 'Y')


def grid(name, f, nu, nv, m, parent=None, solid=0, subsurf=0, smooth=True):
    V = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    F = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
    return mesh(name, V, F, m, parent, smooth, solid=solid, subsurf=subsurf)


def move_grid(ob, f, nu, nv):
    co = np.array([f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)], dtype=np.float32)
    ob.data.vertices.foreach_set('co', co.ravel())
    ob.data.update()


# Masonry: real bevelled blocks laid in courses over any surface.
def blocks(name, f, u0, u1, v0, v1, bw, bh, m, holes=(), depth=0.08, seed=1, gap=0.014, bevel=0.018, parent=None, rough=0.02, test=None):
    """f(u, v, d) -> point; d is how far a block sticks out. holes = [(u0, u1, v0, v1)]."""
    R = random.Random(seed)
    V, F = [], []
    rows = max(1, round((v1 - v0) / bh))
    h = (v1 - v0) / rows
    for j in range(rows):
        z0, z1 = v0 + j * h, v0 + (j + 1) * h
        u = u0 - (R.random() * 0.5 + (0.5 if j % 2 else 0)) * bw * 0.8
        cuts = []
        while u < u1:
            w = bw * R.uniform(0.7, 1.35)
            cuts.append((max(u, u0), min(u + w, u1)))
            u += w
        zm = (z0 + z1) / 2
        for (a, b, c, d) in holes:
            if d - 1e-4 > zm > c + 1e-4:
                n = []
                for p, q in cuts:
                    if q <= a or p >= b:
                        n.append((p, q))
                    else:
                        if p < a: n.append((p, a))
                        if q > b: n.append((b, q))
                cuts = n
        for p, q in cuts:
            if q - p < 0.045 or (test and not test((p + q) / 2, zm)):
                continue
            d = depth + R.uniform(-1, 1) * rough
            k = len(V)
            g = gap / 2
            steps = [(p + g, z0 + g), (q - g, z0 + g), (q - g, z1 - g), (p + g, z1 - g)]
            V += [f(x, z, -0.05) for x, z in steps] + [f(x, z, d) for x, z in steps]
            F += [tuple(k + i for i in face) for face in CUBE_F]
    ob = mesh(name, V, F, m, parent, bevel=bevel)
    return ob


def flat(y):
    return lambda u, v, d: (u, y - d, v)


def cyl(cx, cy, r):
    return lambda u, v, d: (cx + (r + d) * math.sin(u / r), cy - (r + d) * math.cos(u / r), v)


def cone(cx, cy, r, z0, h, flare=0.25):
    """Roof surface: v runs 0..1 from eaves to tip, u is an angle."""
    def f(u, v, d):
        rr = r * ((1 - v) + flare * (1 - v) ** 4) + d
        return (cx + rr * math.sin(u), cy - rr * math.cos(u), z0 + h * v + d * 0.4)
    return f


# ---------------------------------------------------------------- light, camera, render
def sun(color, power, rot, angle=3):
    l = bpy.data.lights.new('sun', 'SUN'); l.color = color; l.energy = power; l.angle = math.radians(angle)
    o = bpy.data.objects.new('sun', l); o.rotation_euler = [math.radians(a) for a in rot]
    return link(o)


def point(loc, color, power, r=0.1, parent=None):
    l = bpy.data.lights.new('pt', 'POINT'); l.color = color; l.energy = power; l.shadow_soft_size = r
    o = bpy.data.objects.new('pt', l); o.location = loc
    return link(o, parent)


def area(loc, target, color, power, sx, sy):
    l = bpy.data.lights.new('ar', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.color = color; l.energy = power
    o = bpy.data.objects.new('ar', l); o.location = loc
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y')
    return link(o)


def world(top, bottom, power=1.0):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w
    w.use_nodes = True
    N, L = w.node_tree.nodes, w.node_tree.links
    tc = N.new('ShaderNodeTexCoord'); sx = N.new('ShaderNodeSeparateXYZ'); mr = N.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -0.1; mr.inputs['From Max'].default_value = 0.8
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (*bottom, 1); mix.inputs['B'].default_value = (*top, 1)
    bg = N['Background'] if 'Background' in N else N.new('ShaderNodeBackground')
    L.new(tc.outputs['Generated'], sx.inputs[0]); L.new(sx.outputs['Z'], mr.inputs['Value'])
    L.new(mr.outputs['Result'], mix.inputs['Factor']); L.new(mix.outputs['Result'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = power
    return bg


def camera(D, H, W, centre_z, x=0.0):
    """Straight-on camera (verticals and door rectangles stay square). W units wide at y = 0."""
    c = bpy.data.objects.get('cam')
    if not c:
        c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(c)
    c.location = (x, -D, H); c.rotation_euler = (math.pi / 2, 0, 0)
    d = c.data
    d.sensor_fit = 'HORIZONTAL'; d.sensor_width = 36
    d.lens = 36 * D / W
    d.shift_y = (centre_z - H) / W
    d.clip_end = 1000; d.clip_start = 0.1
    bpy.context.scene.camera = c
    return c


def render(path, w, h, border=None, samples=None):
    """border = (x0, y0, x1, y1) in pixels of the full w x h frame, top-left origin."""
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = int(w), int(h), 100
    s.render.use_border = bool(border)
    s.render.use_crop_to_border = bool(border)
    if border:
        a, b, c, d = border
        s.render.border_min_x, s.render.border_max_x = a / w, c / w
        s.render.border_min_y, s.render.border_max_y = 1 - d / h, 1 - b / h
    if samples:
        s.cycles.samples = samples
    s.render.filepath = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(s.render.filepath), exist_ok=True)
    bpy.ops.render.render(write_still=True)


def hide_from_camera(obs, hidden=True):
    for o in obs:
        if o.type in ('MESH', 'CURVE', 'LIGHT'):
            o.visible_camera = not hidden


ease = lambda p: 0 if p <= 0 else 1 if p >= 1 else (2 * p * p if p < 0.5 else 1 - (2 - 2 * p) ** 2 / 2)
prog = lambda t, a, b: max(0.0, min(1.0, (t - a) / (b - a)))
lerp = lambda a, b, p: a + (b - a) * p
