# Shared modeling helpers. Coordinates match the website: x right, y up, z toward Main Street, meters.
import bpy, bmesh, math, sys
from math import sin, cos, pi
from mathutils import Matrix, Vector, Euler
bpy.ops.wm.read_homefile(use_empty=True)
V, F, FM = [], [], []
stack = [Matrix.Identity(4)]
class at:
    def __init__(s, x=0, y=0, z=0, ry=0): s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, "Y")
    def __enter__(s): stack.append(stack[-1] @ s.m)
    def __exit__(s, *a): stack.pop()
def add(mat, vs, fs, local=None):
    m = stack[-1] @ local if local else stack[-1]; o = len(V); i = MATS.index(mat)
    V.extend(tuple(m @ Vector(v)) for v in vs)
    for f in fs: F.append([o + q for q in f]); FM.append(i)
def fromb(mat, bm, local=None):
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    add(mat, [v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], local); bm.free()
def box(mat, w, h, d, x=0, y=0, z=0, rx=0, ry=0, rz=0, b=0.02):   # y is the bottom
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, h, d, 1)))
    b = min(b, w * .3, h * .3, d * .3)
    if b > 0.002: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=1, affect="EDGES")
    fromb(mat, bm, Matrix.Translation((x, y + h / 2, z)) @ Euler((rx, ry, rz)).to_matrix().to_4x4())
def grid(mat, rows, closed=False, local=None, flip=False):        # skin a list of equal-length rings
    n = len(rows[0]); vs = [p for r in rows for p in r]; fs = []
    for i in range(len(rows) - 1):
        for j in range(n if closed else n - 1):
            q = [i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j]; fs.append(q[::-1] if flip else q)
    add(mat, vs, fs, local)
def lathe(mat, prof, x, y, z, seg=28, a0=0, a1=2 * pi):           # prof: (radius, height) from bottom to top
    full = abs(a1 - a0 - 2 * pi) < 1e-6; n = seg if full else seg + 1
    grid(mat, [[(r * sin(a0 + (a1 - a0) * i / seg), h, r * cos(a0 + (a1 - a0) * i / seg)) for i in range(n)] for r, h in prof], full, Matrix.Translation((x, y, z)))
def ring(mat, r, t, d, x, y, n=12):                               # small square-edged ring
    grid(mat, [[(x + q * cos(2 * pi * i / n), y + q * sin(2 * pi * i / n), zz) for i in range(n)] for q, zz in ((r, -d / 2), (r, d / 2), (r - t, d / 2), (r - t, -d / 2), (r, -d / 2))], True)
def plate(mat, outline, holes, depth, x=0, y=0, z=0, b=0.015):    # flat shape with holes; z is the back
    c = bpy.data.curves.new("p", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = max(.0005, depth / 2 - b); c.bevel_depth = b; c.bevel_resolution = 0; c.offset = -b
    for pts in [outline] + holes:
        s = c.splines.new("POLY"); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    o = bpy.data.objects.new("p", c); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    if globals().get("RECALC"): bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    fromb(mat, bm, Matrix.Translation((x, y, z + depth / 2)))
    o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(c)
def rect(w, h, x=0, y=0): return [(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)]
def arch(w, h, x=0, y=0, o=0, n=18):                              # round-topped outline, grown outward by o
    r = w / 2 + o; s = y + h - w / 2
    return [(x - r, y - (0)), (x + r, y)] + [(x + r * cos(pi * i / n), s + r * sin(pi * i / n)) for i in range(n + 1)]
def arcade(w, h, arches, y=.3):
    pts = [(-w / 2, y)]
    for aw, ah, x in arches: pts += [(x - aw / 2, y)] + arch(aw, ah, x, y)[2:][::-1][0:] + [(x + aw / 2, y)]
    return pts + [(w / 2, y), (w / 2, y + h), (-w / 2, y + h)]
def around(mat, w, d, prof, x, y, z):                             # molding around a rectangle; prof: (out, up)
    grid(mat, [[(x + sx * (w / 2 + o), y + h, z + sz * (d / 2 + o)) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))] for o, h in prof], True)
def trimarch(mat, w, h, prof, x, y, z, legs=True, n=18):          # molding around an arch; prof: (outward, forward)
    rows = []
    for o, d in prof:
        r = w / 2 + o; s = y + h - w / 2; pts = [(x + r * cos(pi * i / n), s + r * sin(pi * i / n), z + d) for i in range(n + 1)]
        rows.append(([(x + r, y, z + d)] if legs else []) + pts + ([(x - r, y, z + d)] if legs else []))
    grid(mat, rows, False, flip=True)
CORN = [(0, 0), (.06, .02), (.06, .12), (.12, .16), (.2, .26), (.2, .34), (.52, .36), (.52, .52), (.58, .54), (.62, .62), (.74, .72), (.74, .80), (.5, .84), (0, .9)]
def scaled(p, k, kh=None): return [(a * k, b * (kh or k)) for a, b in p]
# Scroll bracket: (out from wall, up). Two rolls joined by an S curve, as in the photo.
def console(mat, x, y, z, s=1, w=.2):
    P = [(0, 0), (.56, 0), (.56, -.05)]
    P += [(.44 + .13 * cos(a), -.17 + .13 * sin(a)) for a in [math.radians(50 - i * 32) for i in range(6)]]
    A, B, C, D = (.36, -.29), (.2, -.36), (.27, -.52), (.19, -.60)
    P += [tuple((1-t)**3*A[k] + 3*(1-t)**2*t*B[k] + 3*(1-t)*t*t*C[k] + t**3*D[k] for k in (0, 1)) for t in [i / 4 for i in range(5)]]
    P += [(.13 + .075 * cos(a), -.68 + .075 * sin(a)) for a in [math.radians(40 - i * 43) for i in range(4)]]
    P += [(0, -.77)]
    pts = [(-(p[0]) * s, p[1] * s) for p in P]
    with at(x, y, z, 0):
        with at(0, 0, 0, pi / 2):                                 # local x -> -z, so out = +z
            plate(mat, pts[::-1], [], w, z=-w / 2, b=.018 * s)
            for (cx, cy, r) in ((-.44 * s, -.17 * s, .085 * s), (-.13 * s, -.68 * s, .048 * s)):
                plate(mat, [(cx + r * cos(i * pi / 5), cy + r * sin(i * pi / 5)) for i in range(10)], [], w + .05, z=-w / 2 - .025, b=.012)
    box(mat, w + .07, .06 * s, .62 * s, x, y - .0, z + .31 * s, b=.01); box(mat, w + .05, .05, .2 * s, x, y - .82 * s, z + .1 * s, b=.012)

seed = [42]
def rnd(): seed[0] = seed[0] * 16807 % 2147483647; return seed[0] / 2147483647
def window(x, y, z, w, h, round_=True, glass=None, back=.24, bars=2, sill=True, crown=True):   # sits inside a hole cut in the wall
    g = glass or ("winA" if rnd() < .42 else "winB" if rnd() < .5 else "winOff")
    ol = arch(w, h, 0, 0) if round_ else rect(w, h)
    add(g, [(x + a, y + b, z - back) for a, b in ol], [list(range(len(ol)))])
    fr = .075
    inner = arch(w - 2 * fr, h - 2 * fr, 0, fr) if round_ else rect(w - 2 * fr, h - 2 * fr, 0, fr)
    plate("dark", ol, [inner], .09, x, y, z - back + .02, b=.012)
    top = h - (w / 2 if round_ else 0)
    box("dark", .05, h - fr * 1.5, .05, x, y + fr * .7, z - back + .05, b=.008)
    box("dark", w - fr, .09, .08, x, y + top * .52, z - back + .06, b=.01)
    if bars > 1:
        for q in (.26, .78): box("dark", w - fr, .035, .045, x, y + top * q, z - back + .045, b=.006)
    if sill: box("trim", w + .36, .13, .34, x, y - .13, z + .06, b=.025); box("trim", w + .2, .1, .12, x, y - .23, z + .05, b=.02)
    if crown and round_: trimarch("trim", w, h, [(0, -.12), (0, .03), (.02, .05), (.1, .05), (.12, .085), (.17, .085), (.19, .05), (.19, -.02)], x, y, z)
    if crown and not round_: box("trim", w + .3, .16, .16, x, y + h, z + .05, b=.02); box("trim", w + .42, .07, .24, x, y + h + .15, z + .07, b=.018)
def pilaster(x, y, h, w, d, z):
    box("white", w, h, d, x, y, z, b=.02)
    around("trim", w, d, [(0, 0), (.09, 0), (.09, .28), (.06, .33), (.03, .36), (.03, .4), (0, .43)], x, y, z)
    around("trim", w, d, [(0, -.62), (.035, -.6), (.035, -.52), (0, -.5), (0, -.3), (.04, -.27), (.04, -.2), (.1, -.12), (.1, 0), (0, 0)], x, y + h, z)

# ---- Metal roof with raised seams
def slab(mat, w1, d1, w2, d2, h, x, y, z, gap, rib=.045):
    a, b = (w1 / 2, d1 / 2), (w2 / 2, d2 / 2)
    c = lambda s, q, yy: (x + s[0] * q[0], yy, z + s[1] * q[1])
    S = [(-1, 1), (1, 1), (1, -1), (-1, -1)]
    add(mat, [c(s, a, y) for s in S] + [c(s, b, y + h) for s in S], [[i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i] for i in range(4)] + [[4, 5, 6, 7]])
    def seam(p, q, r=rib):
        p, q = Vector(p), Vector(q); L = (q - p).length
        if L < .15: return
        rot = (q - p).to_track_quat("Z", "Y").to_matrix().to_4x4(); bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((r * .7, r * 2.2, L, 1))); fromb(mat, bm, Matrix.Translation((p + q) / 2) @ rot)
    for i in range(4): seam(c(S[i], a, y), c(S[i], b, y + h), rib * 2)
    for side in (1, -1):
        for A1, B1, A2, B2, ax in ((a[0], a[1], b[0], b[1], 0), (a[1], a[0], b[1], b[0], 1)):
            n = int(A1 * 2 / gap)
            for i in range(1, n):
                t = -A1 + 2 * A1 * i / n; k = 1 if abs(t) <= A2 else (A1 - abs(t)) / max(1e-6, A1 - A2)
                p, q = (t, side * B1), (t, side * (B1 + (B2 - B1) * k)); mk = lambda e, yy: (x + e[0], yy, z + e[1]) if ax == 0 else (x + e[1], yy, z + e[0])
                seam(mk(p, y), mk(q, y + h * k))
def finish(name, path):  # join everything into one mesh and save it
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x, -z, y) for x, y, z in V], [], F)
    for m in MATS: me.materials.append(bpy.data.materials.new(m))
    me.polygons.foreach_set("material_index", FM); me.update(); me.validate()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(me); bm.free()
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    md = ob.modifiers.new("wn", "WEIGHTED_NORMAL"); md.keep_sharp = True
    tris = sum(len(p.vertices) - 2 for p in me.polygons)
    print("TRIS", tris, {m: sum(len(p.vertices) - 2 for p in me.polygons if p.material_index == i) for i, m in enumerate(MATS)})
    bpy.ops.wm.save_as_mainfile(filepath=path)
