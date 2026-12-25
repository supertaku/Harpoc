# Inspector Pip, modelled in Blender. Everything is built from code, so any pose or picture can be made again.
# blender -b -P scripts/assets/pip-model.py -- <still|clip> NAME[,NAME] OUT SIZE
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, Euler

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
R = math.radians
INK = (0.030, 0.007, 0.004)


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c)


# ---------- paint ----------
def paint(name, dark, mid, light, streak=0.0, gloss=0.0, bright=None, scale=(9, 9, 1.6), rim=None, edges=(.34, .60)):
    """Three brushed tones, chosen by the light, with fine strokes that follow the form."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out = n.new('ShaderNodeOutputMaterial')
    em = n.new('ShaderNodeEmission')
    d = n.new('ShaderNodeBsdfDiffuse')
    d.inputs[0].default_value = (1, 1, 1, 1)
    s = n.new('ShaderNodeShaderToRGB')
    bw = n.new('ShaderNodeRGBToBW')
    l.new(d.outputs[0], s.inputs[0]); l.new(s.outputs[0], bw.inputs[0])
    ao = n.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .45; ao.samples = 8
    am = n.new('ShaderNodeMapRange'); am.inputs[1].default_value = .25; am.inputs[2].default_value = .95; am.inputs[3].default_value = .22
    l.new(ao.outputs['AO'], am.inputs[0])
    mu = n.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; l.new(bw.outputs[0], mu.inputs[0]); l.new(am.outputs[0], mu.inputs[1])
    value = mu.outputs[0]
    if streak:
        co = n.new('ShaderNodeTexCoord')
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale
        no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 2
        l.new(co.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], no.inputs['Vector'])
        a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = streak; a.inputs[2].default_value = -streak / 2
        l.new(no.outputs[0], a.inputs[0])
        b = n.new('ShaderNodeMath'); b.operation = 'ADD'; l.new(value, b.inputs[0]); l.new(a.outputs[0], b.inputs[1]); value = b.outputs[0]
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp; e.interpolation = 'EASE'
    e.elements[0].position = max(0, edges[0] - .28); e.elements[0].color = (*srgb(dark), 1)
    e.elements[1].position = edges[0] + .04; e.elements[1].color = (*srgb(mid), 1)
    for p, c in ((edges[1], mid), (min(1, edges[1] + .36), light)):
        q = e.elements.new(p); q.color = (*srgb(c), 1)
    l.new(value, r.inputs[0]); color = r.outputs[0]
    if rim:
        f = n.new('ShaderNodeLayerWeight'); f.inputs[0].default_value = .28
        fr = n.new('ShaderNodeValToRGB'); fr.color_ramp.elements[0].position = .55; fr.color_ramp.elements[1].position = .95
        fr.color_ramp.elements[1].color = (.55, .55, .55, 1)
        l.new(f.outputs['Facing'], fr.inputs[0])
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(fr.outputs[0], x.inputs[0]); l.new(color, x.inputs[6]); x.inputs[7].default_value = (*srgb(rim), 1); color = x.outputs[2]
    if gloss:
        g = n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .22
        gs = n.new('ShaderNodeShaderToRGB'); l.new(g.outputs[0], gs.inputs[0])
        gb = n.new('ShaderNodeRGBToBW'); l.new(gs.outputs[0], gb.inputs[0])
        gr = n.new('ShaderNodeValToRGB'); gr.color_ramp.elements[0].position = .55; gr.color_ramp.elements[1].position = .8
        l.new(gb.outputs[0], gr.inputs[0])
        gm = n.new('ShaderNodeMath'); gm.operation = 'MULTIPLY'; gm.inputs[1].default_value = gloss; l.new(gr.outputs[0], gm.inputs[0])
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(gm.outputs[0], x.inputs[0]); l.new(color, x.inputs[6]); x.inputs[7].default_value = (*srgb(bright or 'FFFFFF'), 1); color = x.outputs[2]
    l.new(color, em.inputs[0]); l.new(em.outputs[0], out.inputs[0])
    return m


def flat(name, color, culled=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    out = n.new('ShaderNodeOutputMaterial'); em = n.new('ShaderNodeEmission')
    em.inputs[0].default_value = (*(srgb(color) if isinstance(color, str) else color), 1)
    l.new(em.outputs[0], out.inputs[0])
    m.use_backface_culling = culled
    m.use_backface_culling_shadow = culled
    return m


def vertical(name, stops, lo, hi):
    """A flat gradient from bottom to top, for the irises."""
    m = flat(name, 'FFFFFF'); n, l = m.node_tree.nodes, m.node_tree.links
    co = n.new('ShaderNodeTexCoord'); se = n.new('ShaderNodeSeparateXYZ'); mr = n.new('ShaderNodeMapRange')
    mr.inputs[1].default_value = lo; mr.inputs[2].default_value = hi
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp
    for i, (p, c) in enumerate(stops):
        q = e.elements[i] if i < 2 else e.elements.new(p); q.position = p; q.color = (*srgb(c), 1)
    l.new(co.outputs['Object'], se.inputs[0]); l.new(se.outputs[2], mr.inputs[0]); l.new(mr.outputs[0], r.inputs[0])
    l.new(r.outputs[0], next(x for x in n if x.type == 'EMISSION').inputs[0])
    return m


M = dict(
    feather=paint('feather', '6A2413', 'A5421C', 'C75C2B', .30, scale=(7, 7, 1.5), rim='A85544'),
    wing=paint('wing', '5E1F12', '94391C', 'BC5429', .26, scale=(6, 6, 1.6), rim='9C4A3C'),
    belly=paint('belly', '5A1F10', '99401E', 'BE5828', .40, scale=(8, 8, 2.2)),
    face=paint('face', 'D98F66', 'F6CBA4', 'FCE6CF', .16, scale=(8, 8, 2), edges=(.30, .62)),
    coat=paint('coat', '874420', 'C97C3B', 'EAA55C', .10, scale=(5, 5, 5)),
    lining=paint('lining', '4A2212', '6E3819', '8A4C24'),
    hat=paint('hat', '10272B', '21545A', '3F7B78', .14, scale=(4, 4, 4), rim='5C8C88', edges=(.36, .66)),
    gold=paint('gold', 'C06A08', 'F5A81D', 'FFD04A', gloss=.95, bright='FFF7CF'),
    band=paint('band', '9A5510', 'E0921F', 'FBBE48', gloss=.35, bright='FFE9A6'),
    beak=paint('beak', 'CF7C0C', 'FAB416', 'FFD94A', gloss=.8, bright='FFFBE0'),
    foot=paint('foot', 'A85A06', 'F0A011', 'FFD044', gloss=.3, bright='FFF0B0'),
    orange=paint('orange', 'B94708', 'F27A0C', 'FFA63C', gloss=.95, bright='FFF6E4'),
    leaf=paint('leaf', '3F5A14', '748A20', 'A2B83A', .1),
    soft=flat('soft', '6B2611', True),
    rim=paint('rim', '17100F', '2A2020', '4A3B3A', gloss=.75, bright='A79A97'),
    white=paint('white', 'E3B79C', 'FBEBDD', 'FFFAF4', edges=(.30, .6)),
    green=paint('green', '2B6A52', '4C9A76', '6FBC95', .08),
    page=paint('page', 'D8B98A', 'FBEBCB', 'FFFAEA'),
    plum=paint('plum', '3F1730', '6E2C4E', '935070', gloss=.6, bright='D9A7BE'),
    slate=paint('slate', '0E2A2F', '1C4A4E', '2F6C6E', gloss=.5, bright='8CC4BE'),
    spud=paint('spud', 'B8401A', 'E8853A', 'FFCB7E', .14, scale=(5, 5, 5), rim='FF5A1E'),
    spot=flat('spot', '6E3C18'), steam=flat('steam', 'FFFAF0'),
    screen=flat('screen', '8FE6C4'), tick=flat('tick', 'FFFFFF'),
    glass=flat('glass', 'BFE3EA'),
    iris=vertical('iris', [(0, 'F2A02A'), (1, '2A0C06'), (.28, 'B8600F'), (.58, '5E230A')], -.31, .31),
    pupil=flat('pupil', '24090A'), shine=flat('shine', 'FFFFFF'), mouth=flat('mouthin', '7A1D16'), tongue=flat('tongue', 'EE7B62'),
    line=flat('line', INK), ink=flat('ink', INK, True),
)


# ---------- shapes ----------
def finish(name, bm, mat, parent=None, line=.032, smooth=True, sub=0, edge='ink'):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = smooth
    me.materials.append(M[mat])
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if parent: o.parent = parent
    if sub:
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    if line:
        me.materials.append(M[edge])
        k = o.modifiers.new('line', 'SOLIDIFY'); k.thickness = line; k.offset = 1; k.use_flip_normals = True
        k.material_offset = 1; k.use_rim = False; k.use_quality_normals = True
    return o


def empty(name, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); sc.collection.objects.link(o); o.parent = parent; o.location = loc
    return o


def ball(name, r, mat, parent=None, loc=(0, 0, 0), shape=None, seg=40, line=.032):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1)
    for v in bm.verts:
        p = Vector((v.co.x * r[0], v.co.y * r[1], v.co.z * r[2]))
        v.co = shape(p) if shape else p
    o = finish(name, bm, mat, parent, line); o.location = loc
    return o


def lathe(name, rings, mat, parent=None, seg=48, gap=0, line=.032, warp=None, cap=True):
    """rings: (z, rx, ry). gap: open angle at the front, in degrees."""
    bm = bmesh.new(); rows = []
    full = gap == 0
    count = seg if full else seg + 1
    for z, rx, ry in rings:
        row = []
        for i in range(count):
            a = -math.pi / 2 + (i / seg * 2 * math.pi if full else R(gap / 2) + i / seg * (2 * math.pi - R(gap)))
            p = Vector((math.cos(a) * rx, math.sin(a) * ry, z))
            row.append(bm.verts.new(warp(p, a) if warp else p))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(seg):
            j = (i + 1) % count
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if full and cap:
        bm.faces.new(rows[0]); bm.faces.new(rows[-1])
    return finish(name, bm, mat, parent, line)


def feather(name, length, width, mat, parent=None, thick=.12, bend=0.0, tip=.62, line=.032, point=1.15, edge='ink'):
    """A plump pointed feather growing along +Z from its base. bend curls it sideways."""
    bm = bmesh.new(); rows = []; n, seg = 12, 14
    for i in range(n + 1):
        t = i / n
        w = width * (math.sin(math.pi * min(1, t / tip) / 2) ** .8 if t < tip else max(0, 1 - ((t - tip) / (1 - tip)) ** point)) * (1 if t > 0 else .5)
        w = max(w, width * .42 if t < .3 else .004)
        x = bend * t * t * length
        rows.append([bm.verts.new((x + math.cos(a) * w, math.sin(a) * w * thick / width * (1 if t < .9 else .6), t * length)) for a in (k / seg * 2 * math.pi for k in range(seg))])
    for a, b in zip(rows, rows[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1])
    return finish(name, bm, mat, parent, line, edge=edge)


def tube(name, pts, r, mat, parent=None, closed=False, line=.02, flat_=1.0):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_cyclic_u = closed; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH')
    bm = bmesh.new(); bm.from_mesh(o.data); bpy.data.objects.remove(o)
    return finish(name, bm, mat, parent, line)


def slab(name, outline, depth, mat, parent=None, holes=(), line=.025, bevel=.03):
    """A thick cut-out in the XZ plane, facing the viewer."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for ring in (outline, *holes):
        sp = cu.splines.new('POLY'); sp.points.add(len(ring) - 1)
        for p, q in zip(sp.points, ring): p.co = (q[0], q[1], 0, 1)
        sp.use_cyclic_u = True
    cu.extrude = depth / 2; cu.bevel_depth = bevel; cu.bevel_resolution = 3
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH')
    bm = bmesh.new(); bm.from_mesh(o.data); bpy.data.objects.remove(o)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0005)
    bmesh.ops.transform(bm, matrix=Matrix.Rotation(R(90), 4, 'X'), verts=bm.verts)
    return finish(name, bm, mat, parent, line)


HEAD = (1.34, 1.08, 1.12)


def onhead(x, z, off=0.0):
    k = max(.02, 1 - (x / HEAD[0]) ** 2 - (z / HEAD[2]) ** 2)
    return Vector((x, -HEAD[1] * math.sqrt(k) - off, z))


def decal(name, pts, mat, parent, off=.012, cuts=4, wrap=True, y=0.0, line=0):
    """A painted patch, cut from an outline and laid over the curve of the head."""
    bm = bmesh.new(); vs = [bm.verts.new((x, 0, z)) for x, z in pts]; f = bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=[f])
    if wrap:
        for _ in range(cuts): 
            long = [e for e in bm.edges if e.calc_length() > .14]
            if not long: break
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1); bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 3])
    for v in bm.verts: v.co = onhead(v.co.x, v.co.z, off) if wrap else Vector((v.co.x, y, v.co.z))
    bm.normal_update()
    if bm.faces and sum(q.normal.y for q in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(M[mat]); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.parent = parent
    return o


def oval(rx, rz, n=40, a0=0, a1=360): return [(math.cos(R(a0 + (a1 - a0) * i / n)) * rx, math.sin(R(a0 + (a1 - a0) * i / n)) * rz) for i in range(n if a1 - a0 == 360 else n + 1)]


# ---------- body ----------
root = empty('root')
body = empty('body', root)
hips = empty('hips', body, (0, 0, .28))
ball('belly', (.80, .66, .92), 'belly', body, (0, 0, 1.16))
rnd = random.Random(3)
for row, (z, w, n) in enumerate(((.62, .36, 4), (.90, .40, 4), (1.16, .30, 3))):   # soft feather scallops on the tummy
    for i in range(n):
        x = (i - (n - 1) / 2) * w / (n - 1) * 1.7 + (.04 if row % 2 else 0)
        y = -.66 * math.sqrt(max(.05, 1 - (x / .80) ** 2 - ((z - 1.16) / .92) ** 2)) - .008
        o = feather('tuft', .24, .085, 'belly', body, .012, 0, .45, .006, 1.4, 'soft'); o.location = (x, y, z + .10); o.rotation_euler = (R(180 - 16), 0, 0)


def flare(p, a):
    front = max(0, -math.sin(a)); low = max(0, (1.45 - p.z) / 1.0)
    side = math.copysign(1, math.cos(a))
    return Vector((p.x + side * front * low * .10, p.y - front * low * .06, p.z + .05 * math.sin(a * 5) * low * .5 + front * low * .05))


def coatmesh():
    rings = [(2.0, .56, .50, 20), (1.80, .68, .62, 16), (1.52, .82, .74, 10), (1.36, .89, .80, 9), (1.2, .96, .85, 14), (.98, 1.05, .92, 21), (.76, 1.13, .98, 27), (.50, 1.22, 1.04, 34)]
    path = [(*r, 0) for r in rings] + [(z, x - .055, y - .055, g, 1) for z, x, y, g in rings[::-1]]
    bm = bmesh.new(); rows = []; seg = 60
    for z, rx, ry, g, inner in path:
        rows.append([bm.verts.new(flare(Vector((math.cos(q) * rx, math.sin(q) * ry, z)), q)) for q in (-math.pi / 2 + R(g) + i / seg * (2 * math.pi - 2 * R(g)) for i in range(seg + 1))])
    for a, b in zip(rows, rows[1:]):
        for i in range(seg): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
    n = len(rings)
    for i in range(n - 1):
        for side in (0, seg): bm.faces.new((rows[i][side], rows[i + 1][side], rows[2 * n - 2 - i][side], rows[2 * n - 1 - i][side]))
    return finish('coat', bm, 'coat', hips, .034)


coat = coatmesh(); coat.location.z = -.28


def oncoat(ang, z, off=.0):
    w = [(.52, 1.20, 1.0), (.76, 1.13, .96), (.98, 1.05, .91), (1.2, .96, .84), (1.52, .82, .74), (1.8, .68, .62)]
    for a, b in zip(w, w[1:]):
        if a[0] <= z <= b[0]:
            k = (z - a[0]) / (b[0] - a[0]); rx, ry = a[1] + (b[1] - a[1]) * k + off, a[2] + (b[2] - a[2]) * k + off
            q = R(ang - 90); return flare(Vector((math.cos(q) * rx, math.sin(q) * ry, z)), q)


for s in (-1, 1):
    # pocket flap with a gold button
    bm = bmesh.new(); g = []
    for i in range(7):
        g.append([bm.verts.new(oncoat(s * (40 + i * 5.2), .98 - j * .055 - (.02 if j == 4 and 1 < i < 5 else 0), .035)) for j in range(5)])
    for a, b in zip(g, g[1:]):
        for j in range(4): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    p = finish('flap', bm, 'coat', hips, .024); p.location.z = -.28
    c = oncoat(s * 55.5, .87, .07); ball('button', (.082, .06, .082), 'gold', hips, c - Vector((0, 0, .28)), line=.02)
    # big pointed lapels
    ring = [(0, .02), (.24, .26), (.52, .40), (.74, .42), (.70, .22), (.60, .0), (.50, -.16), (.36, -.10), (.18, -.04)]
    la = slab('lapel', [(s * x, z) for x, z in (ring if s > 0 else ring[::-1])], .05, 'coat', hips, line=.03, bevel=.035)
    la.location = (s * .08, -.93, 1.14); la.rotation_euler = (R(-20), 0, R(s * 30))
    # belt
    be = slab('belt', [(0, -.085), (.50, -.07), (.54, 0), (.50, .085), (0, .085)][::1], .04, 'coat', hips, line=.026, bevel=.025)
    be.location = (0, -.90, 1.02); be.rotation_euler = (0, 0, R(s * 24)); be.scale.x = s

# padlock buckle
arc = lambda cx, cz, r, a0, a1, n=16: [(cx + r * math.cos(R(a0 + (a1 - a0) * i / n)), cz + r * math.sin(R(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
lock = slab('lock', arc(0, .07, .155, 0, 180) + [(-.135, -.02), (-.17, -.17), (.17, -.17), (.135, -.02)], .08, 'gold', hips, line=.03, bevel=.03)
lock.location = (0, -1.00, 1.03)
hole = slab('hole', arc(0, .05, .052, -50, 230) + [(-.058, -.11), (.058, -.11)], .03, 'line', hips, line=0, bevel=.004); hole.location = (0, -1.09, 1.03)

tail = empty('tail', body, (0, .50, .62))
for a, L in ((-30, .62), (0, .70), (30, .62)):
    f = feather('quill', L, .16, 'wing', tail, .06, 0, .6, point=1.8); f.rotation_euler = (R(-128), 0, R(a))

feet = []
for s in (-1, 1):
    f = empty('foot', root, (s * .46, -.18, .13)); feet.append(f)
    ball('ankle', (.15, .17, .16), 'foot', f, (0, .06, .10))
    for i, a in enumerate((-30, 0, 30)):
        t = ball('toe', (.125, .25, .13), 'foot', f, (math.sin(R(a)) * .20, -.20 * math.cos(R(a)), 0)); t.rotation_euler = (0, 0, R(a))

# ---------- head ----------
neck = empty('neck', body, (0, 0, 1.72))
head = empty('head', neck, (0, -.04, .98))
ball('skull', HEAD, 'feather', head, shape=lambda p: Vector((p.x * (1 + .05 * (p.z < 0) * abs(p.z)), p.y, p.z)), seg=56)


def heart(n=150):
    """The pale face: two round brows, a dip between the eyes, and feathery edges."""
    key = [(0, .30), (.12, .50), (.32, .70), (.58, .74), (.84, .60), (1.03, .34), (1.11, .0), (1.06, -.34), (.90, -.62), (.66, -.82), (.36, -.94), (0, -.98)]
    ring = key + [(-x, z) for x, z in key[-2:0:-1]]
    pts = []
    N = len(ring)
    for i in range(N):
        p0, p1, p2, p3 = (Vector(ring[(i + k) % N]) for k in (-1, 0, 1, 2))
        for j in range(8):
            t = j / 8; pts.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out, rr = [], random.Random(8)
    for i, p in enumerate(pts):
        q = pts[(i + 1) % len(pts)]; d = (q - p).normalized(); nrm = Vector((-d.y, d.x))
        if nrm.dot(p - Vector((0, -.15))) < 0: nrm = -nrm
        flow = Vector((0, -1)) if p.y < .1 else Vector((math.copysign(.5, p.x), .5))
        out.append(tuple(p))
        if i % 3 == 1 and (p.y < .1 or abs(p.x) > .22):
            k = rr.uniform(.035, .075) if p.y > -.45 else rr.uniform(.07, .14); tip = p + nrm * k * (.8 if p.y > -.45 else .45) + flow * k * (1.2 if p.y > -.45 else .9); out.append(tuple(tip)); out.append(tuple(p + (q - p) * .55))
    return [(max(-1.24, min(1.24, x)), max(-1.05, min(.86, z))) for x, z in out]


def rounded(ring, n=6):
    k = len(ring); v = [Vector(p) for p in ring]; out = []
    for i in range(k):
        a, b, c, d = (v[(i + j) % k] for j in (-1, 0, 1, 2))
        for j in range(n):
            t = j / n; out.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


decal('face', heart(), 'face', head, .014, 6)

eyes, lids, shuts, smiles, pupils, glares, brows, swirls = [], [], [], [], [], [], [], []
for s in (-1, 1):
    c = onhead(s * .55, .03, .035); e = empty('eye', head, c); e.rotation_euler = (R(-1), 0, R(s * 17)); eyes.append(e)
    decal('white', oval(.392, .392), 'white', e, wrap=False, y=0)
    pu = empty('look', e, (0, -.012, 0)); pupils.append(pu)
    decal('iris', oval(.292, .308), 'iris', pu, wrap=False, y=0)
    decal('irisline', oval(.303, .319), 'line', pu, wrap=False, y=.004)
    decal('pupil', oval(.176, .192), 'pupil', pu, wrap=False, y=-.006)
    o = decal('shine', oval(.088, .090), 'shine', pu, wrap=False, y=-.012); o.location = (-.045, 0, .125)
    o = decal('shine2', oval(.028, .028), 'shine', pu, wrap=False, y=-.012); o.location = (.045, 0, .055)
    # an eyelid that slides down from the top of the lens
    li = empty('lid', e, (0, -.03, 0)); lids.append(li)
    decal('cover', oval(.375, .375, 40, 0, 180), 'face', li, wrap=False, y=0)
    tube('lash', [(-.375 + .75 * i / 16, -.006, -.05 * math.sin(math.pi * i / 16)) for i in range(17)], .022, 'line', li, line=0)
    sh = empty('shut', e, (0, -.03, 0)); shuts.append(sh); decal('cover', oval(.375, .375), 'face', sh, wrap=False, y=0)
    tube('lash', [(-.24 + .48 * i / 16, -.01, -.02 - .10 * math.sin(math.pi * i / 16)) for i in range(17)], .027, 'line', sh, line=0)
    sm = empty('smile', e, (0, -.03, 0)); smiles.append(sm); decal('cover', oval(.375, .375), 'face', sm, wrap=False, y=0)
    tube('lash', [(-.25 + .5 * i / 18, -.01, -.09 + .19 * math.sin(math.pi * i / 18)) for i in range(19)], .029, 'line', sm, line=0)
    # an angry lid: low by the beak, high on the outside, with a heavy brow over the glasses
    cut = lambda x: .10 + .46 * s * x
    gl = empty('glare', e, (0, -.034, .375)); glares.append(gl)
    top = [(.376 * math.cos(R(a)), .376 * math.sin(R(a))) for a in range(-90, 270, 5)]; top = [(x, z) for x, z in top if z > cut(x)]
    decal('cover', [(x, z - .375) for x, z in top], 'feather', gl, wrap=False, y=0)
    (x0, z0), (x1, z1) = top[0], top[-1]; tube('lash', [(x0 + (x1 - x0) * i / 8, -.008, z0 + (z1 - z0) * i / 8 - .375) for i in range(9)], .030, 'line', gl, line=0)
    br = feather('brow', 1.02, .125, 'wing', e, .10, s * .10, .40, .030, 1.3); br.location = (-s * .40, -.13, .20); br.rotation_euler = (0, R(s * 64), 0); brows.append(br)
    sw = empty('swirl', e, (0, -.016, 0)); swirls.append(sw)
    tube('spiral', [(math.cos(k * .22) * (.03 + .0037 * k), 0, math.sin(k * .22) * (.03 + .0037 * k)) for k in range(78)], .024, 'line', sw, line=0)
    tube('ring', [(math.cos(k / 48 * 2 * math.pi) * .400, -.05, math.sin(k / 48 * 2 * math.pi) * .400) for k in range(48)], .036, 'rim', e, True, .020)
    tube('arm', [(s * .44, -.04, .06), (s * .60, .02, .085)], .040, 'rim', e, line=.020)
tube('bridge', [onhead(.60 * (i / 10 - .5) * .52, .06 + .085 * math.sin(math.pi * i / 10), .10) for i in range(11)], .036, 'rim', head, line=.020)


def beakshape(p):
    k = max(0, -p.z / .22); w = 1 - .72 * k ** 1.5
    return Vector((p.x * w, p.y * (1 - .25 * k) - .03 * k, p.z * (1.22 if p.z < 0 else .92)))


beak = ball('beak', (.215, .18, .165), 'beak', head, onhead(0, -.09, .04), beakshape, 36, .028)
jaw = empty('jaw', head, onhead(0, -.15, .06)); jaw.rotation_euler = (R(16), 0, 0)
mouth = [(-.24, .04), (-.235, -.12), (-.18, -.33), (-.075, -.51), (0, -.535), (.075, -.51), (.18, -.33), (.235, -.12), (.24, .04)]
mouth = rounded(mouth)
decal('mouthline', [(x * 1.13, z * 1.07 + .008) for x, z in mouth], 'line', jaw, wrap=False, y=.006)
decal('mouthin', mouth, 'mouth', jaw, wrap=False, y=0)
decal('tongue', [(x * .74, z) for x, z in rounded([(-.20, -.35), (-.13, -.27), (0, -.24), (.13, -.27), (.20, -.35), (.11, -.47), (0, -.525), (-.11, -.47)])], 'tongue', jaw, wrap=False, y=-.005)

ears, cheeks = [], []
for s in (-1, 1):
    ear = empty('ear', head, (-.84, -.34, .52) if s < 0 else (1.04, -.16, .34)); ears.append(ear)
    lie = 0 if s < 0 else 34
    for L, W, a, x, z, y in ((1.0, .23, 14, 0, 0, .0), (.70, .18, 38, .08, -.10, -.10), (.46, .15, 66, .10, -.24, -.14)):
        f = feather('horn', L, W, 'feather', ear, .15, s * -.10, .36); f.location = (s * x, y, z); f.rotation_euler = (0, R(s * (a + lie)), 0)
    for L, W, a, z, y in ((.34, .17, 126, .12, -.06), (.36, .19, 140, -.12, -.04), (.36, .19, 151, -.36, -.02), (.33, .18, 163, -.60, .0)):
        k = math.sqrt(max(0, 1 - (z / HEAD[2]) ** 2)); f = feather('cheek', L, W, 'feather', head, .13, s * -.22, .45, point=1.5)
        f.location = (s * (HEAD[0] * k - .13), y, z); f.rotation_euler = (0, R(s * a), 0); cheeks.append((f, s, a))
crest = empty('crest', head)   # feathers that stand up under a hat pushed back
for x, L, a in ((-.62, .40, -34), (-.36, .52, -19), (-.08, .60, -4), (.20, .54, 11), (.46, .42, 27)):
    f = feather('tuft', L, .15, 'feather', crest, .10, a * -.003, .42, point=1.5); f.location = (x, -.52, .78 - abs(x) * .22); f.rotation_euler = (R(16), R(a), 0)

# ---------- hat ----------
hat = empty('hat', head, (.10, .06, .86)); hat.rotation_euler = (R(6), R(12), R(0))


def brim(p, a):
    r = math.hypot(p.x, p.y); up = max(0, (r - .8) / .7)
    return Vector((p.x, p.y, p.z + up * (.22 * abs(math.cos(a)) ** 1.6 - .05 * max(0, -math.sin(a)) + .10 * max(0, math.sin(a)))))


lathe('brim', [(.0, .74, .70), (-.01, 1.02, .98), (.0, 1.26, 1.20), (.035, 1.36, 1.29), (.075, 1.355, 1.285), (.075, 1.24, 1.18), (.07, 1.0, .95), (.07, .74, .70)], 'hat', hat, 64, warp=brim, cap=False)


def crown(p, a):
    t = max(0, (p.z - .55) / .5); pinch = max(0, -math.sin(a)) * t
    return Vector((p.x * (1 - .16 * pinch), p.y * (1 - .06 * pinch), p.z - .13 * t * math.exp(-(p.x / .20) ** 2) + .04 * t * math.sin(a * 2)))


lathe('crown', [(.02, .88, .84), (.28, .84, .80), (.55, .76, .72), (.78, .67, .62), (.92, .56, .50), (.99, .40, .34), (1.01, .18, .14)], 'hat', hat, 56, warp=crown)
lathe('band', [(.055, .905, .865), (.07, .915, .875), (.26, .875, .835), (.275, .862, .822)], 'band', hat, 56, line=.024, cap=False)
fruit = empty('fruit', hat, (.66, -.72, .18))
ball('orange', (.215, .21, .205), 'orange', fruit, line=.028)
d = decal('dimple', oval(.022, .014, 14), 'line', fruit, wrap=False, y=-.15); d.location = (.06, 0, .145)
for L, a, tw, x, z in ((.52, -14, 0, -.02, .16), (.62, 42, 0, .08, .13), (.46, 92, 0, .13, .02)):
    f = feather('leaf', L, .135, 'leaf', fruit, .045, .08, .45, .026); f.location = (x, .06, z); f.rotation_euler = (R(8), R(a), 0)
    v = tube('vein', [(0, -.045, .06), (.02 * L, -.050, L * .5), (.055 * L, -.036, L * .84)], .008, 'line', f, line=0)

# a nightcap for the small hours. Its long end can swing.
cap = empty('cap', head, (.06, .04, .80)); cap.rotation_euler = (R(4), R(8), 0)
CAP = [(0, 0, .14, .93), (0, 0, .36, .87), (.06, 0, .58, .74), (.22, -.04, .78, .58), (.48, -.12, .90, .44), (.80, -.24, .88, .33), (1.10, -.38, .72, .25), (1.32, -.50, .46, .19), (1.44, -.58, .18, .14), (1.48, -.62, -.04, .09)]


def capline(swing):
    path = []
    for i in range(37):
        t = i / 36 * (len(CAP) - 1); k = min(len(CAP) - 2, int(t)); q = [Vector(CAP[max(0, min(len(CAP) - 1, k + j))]) for j in (-1, 0, 1, 2)]; f = t - k
        v = .5 * ((2 * q[1]) + (q[2] - q[0]) * f + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * f * f + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * f ** 3)
        w = max(0, i / 36 - .42) ** 1.5; path.append((Vector((v[0] + swing * w * .9, v[1], v[2] + abs(swing) * w * .25)), v[3]))
    return path


def caprings(swing, seg=32):
    path = capline(swing); out = []
    for i, (c, r) in enumerate(path):
        d = (path[min(36, i + 1)][0] - path[max(0, i - 1)][0]).normalized(); side = Vector((0, 1, 0)); up = side.cross(d).normalized(); side = d.cross(up)
        out += [c + up * math.cos(a) * r + side * math.sin(a) * r * .96 for a in (k / seg * 2 * math.pi for k in range(seg))]
    return out, path[-1][0]


bm = bmesh.new(); vs = [bm.verts.new(p) for p in caprings(0)[0]]
for i in range(36):
    for k in range(32): bm.faces.new((vs[i * 32 + k], vs[i * 32 + (k + 1) % 32], vs[(i + 1) * 32 + (k + 1) % 32], vs[(i + 1) * 32 + k]))
sock = finish('sock', bm, 'hat', cap)
for m in ('page', 'ink'): sock.data.materials.append(M[m])
for i, q in enumerate(sock.data.polygons): q.material_index = 2 if (i // 32) % 6 in (4, 5) else 0
lathe('cuff', [(-.10, .93, .89), (-.09, 1.02, .98), (.0, 1.045, 1.005), (.13, 1.035, .995), (.17, 1.0, .96), (.16, .90, .86)], 'page', cap, 56, cap=False)
pom = empty('pom', cap); ball('orange', (.20, .195, .19), 'orange', pom, line=.028)
for L, a in ((.34, 58), (.30, 112)): f = feather('leaf', L, .10, 'leaf', pom, .045, .08, .45, .026); f.location = (.04, .03, .13); f.rotation_euler = (R(8), R(a), 0)

# stars that circle a dizzy head
five = lambda r, q: [((r if k % 2 == 0 else q) * math.sin(k * math.pi / 5), (r if k % 2 == 0 else q) * math.cos(k * math.pi / 5)) for k in range(10)][::-1]
stars = [slab('star', five(.21, .10), .06, 'gold', head, line=.030, bevel=.025) for _ in range(5)]

# headphones, only for quiet moments
phones = empty('phones', head)
tube('bandtop', [(math.cos(R(a)) * 1.44, -.36 + .40 * math.sin(R(a)), math.sin(R(a)) * 1.40 - .02) for a in range(6, 175, 6)], .075, 'plum', phones, line=.028)
for s in (-1, 1):
    ball('cup', (.17, .30, .36), 'plum', phones, (s * 1.42, -.42, -.04)); ball('cap', (.09, .19, .22), 'gold', phones, (s * 1.58, -.48, -.04), line=.024)


# ---------- arms ----------
class Arm:
    UP, LOW = .50, .50

    def __init__(self, s):
        self.s = s; self.shoulder = Vector((s * .66, -.02, 1.62))
        self.upper = lathe('upper', [(-.10, .20, .20), (0, .27, .27), (.25, .29, .29), (.50, .28, .28), (.60, .20, .20)], 'coat', body, 28)
        self.lower = lathe('lower', [(-.08, .20, .20), (0, .27, .27), (.22, .31, .31), (.42, .36, .36), (.47, .365, .365), (.47, .30, .30), (.40, .24, .24)], 'coat', body, 28)
        self.hand = empty('hand', body)
        self.open = empty('open', self.hand); self.fist = empty('fist', self.hand)
        ball('palm', (.20, .16, .22), 'wing', self.open, (0, 0, .10))
        for L, W, a, x in ((.44, .125, -46, -.10), (.58, .14, -18, -.05), (.60, .14, 8, .02), (.52, .135, 34, .08), (.36, .12, 62, .10)):
            f = feather('finger', L, W, 'wing', self.open, .10, -.06, .66, point=2.0); f.location = (x * -s, -.02 * abs(a) / 30, .06); f.rotation_euler = (0, R(-a * s), 0)
        ball('ball', (.24, .20, .25), 'wing', self.fist, (0, .03, .16))
        self.grip = empty('grip', self.fist, (0, -.17, .19))
        for i in range(3):
            q = ball('knuckle', (.155, .115, .085), 'wing', self.fist, (-s * .03, -.20, .06 + i * .125), line=.026); q.rotation_euler = (0, R(s * (-10 + i * 6)), 0)

    def place(self, target, roll=0, open_=True, out=.35, tip=None, long=1):
        """Puts the hand at target, in body space. out pushes the elbow away from the body."""
        UP, LOW = self.UP * long, self.LOW * long; self.upper.scale.z = self.lower.scale.z = long
        a, t = self.shoulder, Vector(target); d = t - a; L = max(.12, min(UP + LOW - .02, d.length)); d = d.normalized(); t = a + d * L
        hint = Vector((self.s * out, .25, -.75)); side = (hint - d * hint.dot(d)).normalized()
        q = (UP ** 2 - LOW ** 2 + L * L) / (2 * L); h = math.sqrt(max(0, UP ** 2 - q * q)); elbow = a + d * q + side * h
        aim = lambda o, p, v: (setattr(o, 'location', p), setattr(o, 'rotation_euler', v.to_track_quat('Z', 'Y').to_euler()))
        aim(self.upper, a, elbow - a); aim(self.lower, elbow, t - elbow)
        self.hand.location = t - (t - elbow).normalized() * .04
        v = Vector(tip) if tip else (t - elbow)
        ang = math.atan2(v.x, v.z); self.hand.rotation_euler = (0, ang + R(roll), 0)
        show(self.open, open_); show(self.fist, not open_)


def show(o, yes):
    o.hide_render = not yes
    for c in o.children: show(c, yes)


armR, armL = Arm(-1), Arm(1)   # R is on the viewer's left, like the key in his portrait


# ---------- props ----------
def prop(name): return empty(name, None)


key = prop('key')
cl = lambda r0, off, r: [p for a in (90, 210, 330) for p in arc(math.cos(R(a)) * off, math.sin(R(a)) * off, r, a - 118, a + 118, 14)]
tube('bow', [(x, 0, z) for x, z in cl(0, .205, .19)], .088, 'gold', key, True, .030).location = (0, 0, .98)
lathe('shaft', [(-.18, .062, .062), (.55, .062, .062)], 'gold', key, 20, line=.026)
for z, r in ((.52, .11), (.60, .13), (.66, .10)): lathe('collar', [(z - .04, r * .8, r * .8), (z, r, r), (z + .04, r * .8, r * .8)], 'gold', key, 20, line=.022)
for z, w in ((-.10, .20), (.06, .15)): slab('tooth', [(0, 0), (w, 0), (w, .10), (0, .10)], .06, 'gold', key, line=.024, bevel=.015).location = (.03, 0, z)

lens = prop('lens')
tube('hoop', [(math.cos(k / 40 * 2 * math.pi) * .36, 0, .62 + math.sin(k / 40 * 2 * math.pi) * .36) for k in range(40)], .062, 'gold', lens, True, .028)
decal('pane', [(x, z + .62) for x, z in oval(.34, .34)], 'glass', lens, wrap=False, y=.01)
for x0, w in ((-.13, .05), (.0, .025)): decal('gleam', [(x0 - w - .08, .46), (x0 + w - .08, .46), (x0 + w + .10, .80), (x0 - w + .10, .80)], 'shine', lens, wrap=False, y=-.012)
lathe('stick', [(-.32, .06, .06), (-.28, .08, .08), (.10, .075, .075), (.22, .055, .055)], 'feather', lens, 20, line=.026)

mobile = prop('mobile')
rr = lambda w, h, r: arc(w - r, h - r, r, 0, 90, 6) + arc(-w + r, h - r, r, 90, 180, 6) + arc(-w + r, -h + r, r, 180, 270, 6) + arc(w - r, -h + r, r, 270, 360, 6)
slab('case', rr(.31, .52, .09), .08, 'slate', mobile, line=.03).location = (0, 0, .36)
decal('glassy', [(x, z + .36) for x, z in rr(.25, .44, .05)], 'slate', mobile, wrap=False, y=-.075)
decal('dot', [(x, z + .36) for x, z in oval(.185, .185)], 'screen', mobile, wrap=False, y=-.085)
tube('tickmark', [(-.09, -.10, .36), (-.025, -.10, .29), (.10, -.10, .44)], .026, 'tick', mobile, line=0)

book = prop('book')
slab('pages', rr(.40, .50, .04), .16, 'page', book, line=.02, bevel=.01).location = (.03, .0, 0)
for y in (-.12, .12): slab('cover', rr(.44, .55, .06), .03, 'green', book, line=.028, bevel=.02).location = (0, y, 0)
decal('stitch', [(x, z) for x, z in rr(.36, .47, .05)], 'line', book, wrap=False, y=-.158); decal('panel', rr(.35, .46, .045), 'green', book, wrap=False, y=-.162)
for x, z, a in ((.33, .44, 0), (.33, -.44, 0)): slab('corner', [(.0, 0), (.14, 0), (.14, .14)] if z < 0 else [(.14, 0), (.14, -.14), (0, 0)], .05, 'gold', book, line=.02, bevel=.012).location = (x - .02, -.15, z + (-.08 if z < 0 else .08))
slab('strap', [(-.44, -.055), (.46, -.055), (.46, .055), (-.44, .055)], .03, 'coat', book, line=.022, bevel=.01).location = (0, -.17, 0)
slab('clasp', rr(.11, .10, .03), .05, 'gold', book, line=.024, bevel=.02).location = (.22, -.20, -.01)
tube('shackle', [(.22 + math.cos(R(a)) * .065, -.20, .09 + math.sin(R(a)) * .085) for a in range(0, 181, 15)], .020, 'gold', book, line=.018)
decal('kh', [(x + .22, z) for x, z in arc(0, .015, .022, -50, 230, 10) + [(-.024, -.055), (.024, -.055)]], 'line', book, wrap=False, y=-.255)

letter = prop('letter')
slab('envelope', rr(.42, .29, .04), .05, 'page', letter, line=.028, bevel=.02)
tube('fold', [(-.38, -.05, .25), (0, -.055, -.03), (.38, -.05, .25)], .012, 'line', letter, line=0)
ball('seal', (.085, .04, .085), 'orange', letter, (0, -.06, -.03), line=.018)

quill = prop('quill')
feather('plume', 1.12, .20, 'white', quill, .05, -.10, .50, .030, 1.2).location = (0, 0, .10)
tube('rib', [(-.10 * (i / 8) ** 2 * 1.2, -.045, .12 + i * .115) for i in range(9)], .011, 'spot', quill, line=0)
lathe('shank', [(-.30, .034, .034), (.16, .044, .044)], 'white', quill, 16, line=.020)
lathe('nib', [(-.50, .006, .006), (-.40, .050, .040), (-.28, .056, .050)], 'gold', quill, 16, line=.020)

# his notebook, open at a fresh page. The marks are only wavy lines: never letters, and always the same three.
pad = prop('pad')
slab('back', rr(.45, .54, .06), .04, 'green', pad, line=.028, bevel=.02).location = (0, .05, 0)
slab('sheet', rr(.39, .47, .03), .03, 'page', pad, line=.018, bevel=.008).location = (0, -.01, -.02)
for x in (-.24, 0, .24): tube('loop', [(x, -.05 + .07 * math.cos(R(a)), .50 + .075 * math.sin(R(a))) for a in range(0, 360, 30)], .020, 'gold', pad, True, .016)
marks = []
for i, w in enumerate((.56, .56, .40)):
    o = tube('mark', [(w * k / 40, 0, .038 * math.sin(k * .95 + i) * (.6 + .4 * math.sin(k * .37 + i * 2))) for k in range(41)], .015, 'line', pad, line=0); o.location = (-.28, -.050, .24 - i * .20); marks.append(o)

spud = prop('spud')
ball('tuber', (.37, .31, .29), 'spud', spud, shape=lambda p: Vector((p.x, p.y, p.z + .05 * math.sin(p.x * 5) + .02 * math.sin(p.x * 11))))
for x, z, r in ((-.20, .08, .030), (.03, -.10, .026), (.17, .10, .032), (-.06, .15, .020), (.24, -.05, .020)): ball('dent', (r * 1.5, .02, r), 'spot', spud, (x, -.31 * math.sqrt(max(.1, 1 - (x / .37) ** 2 - (z / .29) ** 2)) - .005, z), line=0)
wisps = []
for x, L in ((-.17, .22), (.03, .32), (.21, .20)):
    w = tube('wisp', [(.050 * math.sin(k * .52), 0, L * k / 14) for k in range(15)], .040, 'steam', spud, line=.024); w.location = (x, -.05, .37); wisps.append(w)

# a suitcase that would not quite close
case = prop('case')
slab('trunk', rr(1.16, .40, .10), 1.10, 'plum', case, line=.034, bevel=.05).location = (0, .10, .47)
slab('seam', rr(1.19, .022, .015), 1.16, 'line', case, line=0, bevel=.004).location = (0, .10, .60)
for s in (-1, 1):
    slab('strap', rr(.085, .43, .02), 1.20, 'coat', case, line=.026, bevel=.02).location = (s * .78, .10, .47)
    slab('buckle', rr(.13, .09, .03), .05, 'gold', case, line=.026, bevel=.02).location = (s * .78, -.56, .60)
    for z, f in ((.12, 1), (.82, -1)): slab('corner', [(s * x, f * y) for x, y in ([(0, 0), (.20, 0), (0, .20)] if s * f > 0 else [(0, 0), (0, .20), (.20, 0)])], .05, 'gold', case, line=.024, bevel=.02).location = (s * -1.15 + s * 0, -.49, z)
tube('handle', [(-.20, -.56, .40), (-.19, -.66, .34), (-.12, -.70, .29), (.12, -.70, .29), (.19, -.66, .34), (.20, -.56, .40)], .040, 'coat', case, line=.024)
o = slab('scarf', [(-.17, 0), (-.20, -.36), (-.10, -.32), (-.02, -.39), (.07, -.33), (.17, -.37), (.15, 0)], .05, 'green', case, line=.026, bevel=.015); o.location = (1.08, -.60, .62); o.rotation_euler = (0, R(-12), 0)
for z in (-.12, -.24): q = slab('stripe', rr(.150, .025, .005), .05, 'page', o, line=0, bevel=.004); q.location = (-.012, -.022, z)
o = slab('shirt', [(-.14, 0), (-.17, -.22), (-.05, -.30), (.08, -.24), (.14, 0)], .05, 'page', case, line=.024, bevel=.015); o.location = (-1.10, -.60, .62); o.rotation_euler = (0, R(14), 0)
PROPS = dict(key=key, lens=lens, mobile=mobile, book=book, letter=letter, quill=quill, pad=pad, spud=spud, case=case)

# ---------- light and camera ----------
def sun(rot, e, shadow=True):
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = e; d.angle = .12; d.use_shadow = shadow
    o = bpy.data.objects.new('sun', d); sc.collection.objects.link(o); o.rotation_euler = [R(v) for v in rot]
sun((42, -34, -14), 2.7); sun((70, 0, 60), .5, False)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .16
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'PERSP'; cam.data.lens = 85; cam.location = (0, -17, 2.7); cam.rotation_euler = (R(88.8), 0, 0)

# ---------- posing ----------
REST = dict(x=0, z=0, lean=0, sq=1, hz=0, roll=5, yaw=-6, pitch=0, look=(0, 0), lid=0, eyes='open', mouth=.0, ear=0, hatz=0, hatroll=0,
            R=((-1.02, -.34, 1.02), 0, True), L=((1.02, -.34, 1.02), 0, True), prop=None, hold='R', ptilt=0, pz=0, quiet=False, footL=0, footR=0, flap=0, twist=0, tail=0,
            prop2=None, hold2='R', ptilt2=0, at=(0, 0, 0), at2=(0, 0, 0), glare=0, puff=0, hatback=0, cap=None, spin=0, stars=None, marks=1, steam=0, sit=0)


def pose(**k):
    p = {**REST, **k}
    root.location = (p['x'], 0, 0); body.location.z = p['z']; body.rotation_euler = (0, R(p['lean']), R(p['twist'])); body.scale = (1 / math.sqrt(p['sq']), 1 / math.sqrt(p['sq']), p['sq'])
    for f, lift in zip(feet, (p['footR'], p['footL'])): f.location.y = -.18 - .72 * p['sit']; f.location.z = .13 + p['z'] + lift; f.rotation_euler = (R(-18 * min(1, (lift + p['z']) * 4) * (1 - p['sit'])), 0, 0)
    tail.rotation_euler = (0, 0, R(p['tail']))
    hips.rotation_euler = (0, R(-p['lean'] * .25), 0); hips.scale = (1 + p['flap'], 1 + p['flap'], 1)
    neck.location.z = 1.72 + p['hz']; neck.rotation_euler = Euler((R(p['pitch']), R(p['roll']), R(p['yaw'])), 'XYZ')
    for u in pupils: u.location = (p['look'][0] * .085, -.012, p['look'][1] * .07)
    for li, s in zip(lids, (-1, 1)):
        show(li, p['eyes'] == 'open' and p['lid'] > .02); li.location.z = .375 * (1 - 2 * min(.98, p['lid'])) + .04
        li.scale.z = max(.05, 1 - (1 - 2 * p['lid']) ** 2) ** .5 if p['lid'] < .5 else 1; li.scale.x = max(.2, (1 - (1 - 2 * min(.98, p['lid'])) ** 2)) ** .5
    for o in shuts: show(o, p['eyes'] == 'shut')
    for o in smiles: show(o, p['eyes'] == 'smile')
    for u, w in zip(pupils, swirls): show(u, p['eyes'] != 'dizzy'); show(w, p['eyes'] == 'dizzy'); w.rotation_euler = (0, R(p['spin']), 0)
    for g, b in zip(glares, brows):
        show(g, p['glare'] > .02 and p['eyes'] == 'open'); g.scale.z = max(.05, p['glare']); show(b, p['glare'] > .02)
    show(crest, p['puff'] > .02); crest.scale = (1, 1, max(.05, p['puff']))
    for f, s, a in cheeks: f.rotation_euler = (0, R(s * (a - 26 * p['puff'])), 0); f.scale = (1 + .10 * p['puff'],) * 2 + (1 + .42 * p['puff'],)
    jaw.scale = (.35 + .65 * min(1, p['mouth'] * 2.2), 1, max(.02, p['mouth'])); show(jaw, p['mouth'] > .04)
    for e, s in zip(ears, (-1, 1)): e.rotation_euler = (0, R(s * p['ear']), 0); e.scale = (1 + .12 * p['puff'],) * 2 + (1 + .30 * p['puff'],)
    hat.location = (.10, .06 + .013 * p['hatback'], .86 + p['hatz']); hat.rotation_euler = (R(6 - p['hatback']), R(12 + p['hatroll']), 0)
    show(hat, p['cap'] is None); show(cap, p['cap'] is not None)
    if p['cap'] is not None:
        ring, end = caprings(p['cap']); sock.data.vertices.foreach_set('co', [c for v in ring for c in v]); sock.data.update(); pom.location = end + Vector((.03 + .10 * p['cap'], -.02, -.12))
    for i, o in enumerate(stars):
        show(o, p['stars'] is not None)
        if p['stars'] is not None: a = (i / len(stars) + p['stars']) * 2 * math.pi; o.location = (.08 + 1.66 * math.cos(a), 1.46 * math.sin(a), 1.30 + .16 * math.cos(a) + .05 * math.sin(a * 2)); o.rotation_euler = (0, R(p['spin'] + i * 40), 0)
    for i, o in enumerate(marks): o.scale.x = max(.001, min(1, p['marks'] * len(marks) - i))
    for i, o in enumerate(wisps): o.scale = (math.cos(p['steam'] * 2 * math.pi + i * 2), 1, 1 + .14 * math.sin(p['steam'] * 2 * math.pi + i * 2))
    for arm, side in ((armR, 'R'), (armL, 'L')):
        t, roll, op, *rest = p[side]; arm.place(t, roll, op, *rest)
    show(phones, p['quiet'])
    for n, o in PROPS.items():
        show(o, n in (p['prop'], p['prop2']))
        if n not in (p['prop'], p['prop2']): continue
        hold, tilt, at = (p['hold'], p['ptilt'], p['at']) if n == p['prop'] else (p['hold2'], p['ptilt2'], p['at2'])
        o.parent = {'R': armR.grip, 'L': armL.grip, 'chest': body, 'ground': root}[hold]
        o.location = Vector((0, -1.20, 1.42 + p['pz']) if hold == 'chest' else (0, 0, 0) if hold == 'ground' else (0, .06, p['pz'])) + Vector(at)
        base = -(armR if hold == 'R' else armL).hand.rotation_euler.y if hold in 'RL' else 0
        o.rotation_euler = (0, base + R(tilt), 0); o.scale = (1.14,) * 3 if n == 'key' else (1, 1, 1)


try: from importlib.util import spec_from_file_location, module_from_spec
except ImportError: pass
if __name__ == '__main__' and '--' in sys.argv:
    here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
    import pip_acts
    mode, names, out, size = sys.argv[sys.argv.index('--') + 1:][:4]; size = int(size)
    r = sc.render
    for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try: r.engine = e; break
        except TypeError: pass
    r.resolution_x = r.resolution_y = size; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.compression = 30
    sc.view_settings.view_transform = 'Standard'; sc.eevee.taa_render_samples = 16
    try: sc.eevee.use_shadows = True
    except AttributeError: pass
    for name in names.split(','):
        if mode == 'still': frames = [pip_acts.STILLS[name]]
        else: frames = pip_acts.clip(name)
        for i, p in enumerate(frames):
            p = dict(p); view = p.pop('view', None) or pip_acts.VIEW; cam.location = (view[0], -17, view[1] + .356); cam.data.sensor_width = 36; cam.data.lens = 36 * 17 / view[2]
            pose(**p); r.filepath = f'{out}/{name}' + (f'-{i:03d}' if mode == 'clip' else ''); bpy.ops.render.render(write_still=True)
