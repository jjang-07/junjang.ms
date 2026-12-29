# Builds the Oxford courthouse. Coordinates match the website: x right, y up, z toward Main Street, meters.
import bpy, bmesh, math, sys
from math import sin, cos, pi
from mathutils import Matrix, Vector, Euler
bpy.ops.wm.read_homefile(use_empty=True)
MATS = ["white", "trim", "copper", "metal", "dark", "iron", "walk", "winA", "winB", "winOff"]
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
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); fromb(mat, bm, Matrix.Translation((x, y, z + depth / 2)))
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

W, H, D, FZ = 44, 11.4, 20, 10
# ---- Walls with real openings
def facade(w, wins, z=0):
    holes = [arch(a, b, x, y) if r else rect(a, b, x, y) for x, y, a, b, r in wins]
    plate("white", rect(w, H, 0, .3), holes, .5, z=z - .5, b=.02)
    for x, y, a, b, r in wins:
        window(x, y, z, a, b, r, bars=2 if r else 1)
wins = []
for s in (-1, 1):
    for x in (9.2, 13): wins += [(s * x, 1.5, 1.25, 3.5, True), (s * x, 6.2, 1.25, 3.9, True)]
    for x in (17, 19.8): wins += [(s * x, 2, 1.2, 2.1, False), (s * x, 7.6, 1.2, 2.1, False)]
porch = [(x, .5, 1.7, 3.4, True) for x in (-4, 0, 4)] + [(0, 6, 2, 4, True)] + [(x, 6.2, 1.3, 3.6, True) for x in (-4, 4)]
holes = [arch(a, b, x, y) if r else rect(a, b, x, y) for x, y, a, b, r in wins + porch]
plate("white", rect(W, H, 0, .3), holes, .5, z=FZ - .5, b=.02)
for x, y, a, b, r in wins: window(x, y, FZ, a, b, r, bars=2 if r else 1)
for x, y, a, b, r in porch: window(x, y, FZ, a, b, r, glass="winA" if y < 1 or x == 0 else "winB", sill=y > 1 and x != 0)
for s in (-1, 1):
    with at(s * 22, 0, 0, s * pi / 2): facade(D, [(x, y, 1.2, 3, False) for x in (-7, -2.4, 2.4, 7) for y in (1.6, 6.6)])
    for x in (7.4, 11.1, 15, 21.62): pilaster(s * x, 1.1, H - 1.45, .78, .4, FZ + .08)
    with at(s * 22, 0, 0, s * pi / 2):
        for x in (-9.62, -4.7, 0, 4.7, 9.62): pilaster(x, 1.1, H - 1.45, .78, .36, .06)
box("white", W, H, .5, 0, .3, -9.75)
around("walk", W, D, [(.22, 0), (.22, .92), (.16, 1.0), (.1, 1.04), (0, 1.1)], 0, 0, 0)
around("trim", W, D, [(0, -.1), (.05, -.08), (.05, .04), (.09, .08), (.09, .14), (0, .18)], 0, 5.55, 0)           # band between floors
# ---- Cornice, frieze and brackets
around("trim", W, D, [(0, -1.02), (.05, -1.0), (.08, -.95), (.08, -.9), (0, -.88)], 0, H + .3, 0)
around("trim", W, D, [(a * 1.25, b) for a, b in CORN], 0, H + .05, 0)
def run(a, b, step, fn, big=()):
    n = round((b - a) / step)
    for i in range(n + 1):
        x = a + (b - a) * i / n
        if all(abs(x - q) > .72 for q in big): fn(x, .92, .17)
    for q in big:
        for o in (-.24, .24): fn(q + o, 1.15, .24)
for s in (-1, 1):
    run(8.0, 21.1, .62, lambda x, k, w: console("trim", s * x, H + .1, FZ + .02 + (.2 if k > 1 else 0), k, w), (11.1, 15, 21.6))
    with at(s * 22, 0, 0, s * pi / 2): run(-9.3, 9.3, .62, lambda x, k, w: console("trim", x, H + .1, .02 + (.16 if k > 1 else 0), k, w), (-9.62, -4.7, 0, 4.7, 9.62))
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
slab("metal", W + 1.7, D + 1.7, W - 14, 5, 2.4, 0, H + .92, 0, .62)
around("dark", W + 1.75, D + 1.75, [(0, 0), (.1, .0), (.13, .05), (.13, .12), (.08, .12), (.06, .04), (0, .04)], 0, H + .84, 0)      # gutter
for x in (-15, 15):
    box("white", 1.1, 2.6, 1.1, x, 12.6, 4, b=.03); box("white", .62, 1.0, 1.14, x, 13.6, 4, b=.02)
    around("trim", 1.1, 1.1, [(0, -.5), (.06, -.47), (.06, -.38), (0, -.35), (0, -.1), (.08, -.02), (.16, .06), (.16, .22), (.08, .3), (-.3, .32)], x, 15.0, 4)
# ---- Portico
front = [arch(2.7, 4.2, x, .3) for x in (-4, 0, 4)]
plate("white", arcade(13, 5.2, [(2.7, 4.2, x) for x in (-4, 0, 4)]), [], .9, z=14.1, b=.025)
for x in (-4, 0, 4): trimarch("trim", 2.7, 4.2, [(0, -.05), (0, .03), (.03, .06), (.16, .06), (.18, .1), (.27, .1), (.3, .05), (.3, -.02)], x, .3, 15.0, legs=False)
for x in (-6.0, -2, 2, 6.0): around("trim", 1.0 if abs(x) > 3 else 1.3, .9, [(0, 0), (.05, .02), (.05, .1), (.1, .16), (.1, .24), (0, .27)], x, 2.9, 14.55)
for s in (-1, 1):
    with at(s * 6.5, 0, 12.05, s * pi / 2): plate("white", arcade(4.1, 5.2, [(2.3, 4, 0)]), [], .9, z=-.9, b=.02); trimarch("trim", 2.3, 4, [(0, -.05), (0, .03), (.03, .06), (.2, .06), (.24, .1), (.3, .05), (.3, -.02)], 0, .3, 0, legs=False)
box("walk", 13, .3, 5, 0, 0, 12.5, b=.03)
box("trim", 13.2, .46, 5.2, 0, 5.4, 12.45, b=.02); around("trim", 13.2, 5.2, scaled(CORN, .5, .55), 0, 5.35, 12.45)
def leaf(mat, a, r, y, h, w, curl):                                # one curled leaf leaning off the bell
    rows = []
    for i in range(7):
        t = i / 6; out = .05 * t + curl * max(0, t - .45) ** 2 * 3.2; yy = y + h * (t - max(0, t - .72) ** 2 * 2.6); ww = w * (.55 + .75 * t - 1.05 * t ** 3) / 2
        rows.append([(j * ww, yy, r + out - abs(j) * .03 + (.018 if j == 0 else 0)) for j in (-1, -.5, 0, .5, 1)])
    back = []
    for i, q in enumerate(rows):
        A, B = rows[max(0, i - 1)][2], rows[min(6, i + 1)][2]; ty, tz_ = B[1] - A[1], B[2] - A[2]; L = math.hypot(ty, tz_) or 1
        back.append([(p[0] * .96, p[1] + tz_ / L * .022, p[2] - ty / L * .022) for p in q])
    m = Matrix.Rotation(a, 4, "Y"); grid(mat, rows, False, m); grid(mat, back, False, m, flip=True)
    grid(mat, [[r[0] for r in back], [r[0] for r in rows]], False, m, flip=True); grid(mat, [[r[-1] for r in rows], [r[-1] for r in back]], False, m, flip=True); grid(mat, [rows[-1], back[-1]], False, m)
def column(x, z, y=5.95):
    box("trim", 1.02, .34, 1.02, x, y, z, b=.025)
    with at(x, y + .34, z):
        lathe("trim", [(.5, 0), (.53, .05), (.53, .1), (.49, .15), (.43, .17), (.42, .21), (.45, .24), (.46, .28), (.43, .32), (.39, .35), (.385, .4)], 0, 0, 0, 32)
        lathe("trim", [(.385 - .06 * (t ** 1.8), .4 + 3.6 * t) for t in [i / 8 for i in range(9)]] + [(.35, 4.01), (.365, 4.04), (.35, 4.07), (.32, 4.09)], 0, 0, 0, 32)
        lathe("trim", [(.32, 4.09), (.33, 4.35), (.38, 4.57), (.46, 4.7)], 0, 0, 0, 24)
        for i in range(8): leaf("trim", i * pi / 4, .325, 4.1, .3, .28, .2); leaf("trim", i * pi / 4 + pi / 8, .33, 4.22, .42, .27, .24)
        for i in range(4):
            with at(0, 0, 0, i * pi / 2 + pi / 4):
                plate("trim", [(.53 + (.115 - .0085 * j) * cos(j * .55), 4.6 + (.115 - .0085 * j) * sin(j * .55)) for j in range(11)], [], .09, z=-.045, b=.012)
        ab = []                                                    # slab with hollowed sides
        for i in range(4):
            for j in range(9):
                u = -1 + 2 * j / 8; dd = .58 - .1 * (1 - u * u); xx, zz = u * .56, dd; a = i * pi / 2; ab.append((xx * cos(a) + zz * sin(a), -xx * sin(a) + zz * cos(a)))
        grid("trim", [[(p[0] * k, h, p[1] * k) for p in ab] for k, h in ((.5, 4.71), (.96, 4.71), (.99, 4.75), (1, 4.82), (1, 4.9), (.5, 4.9))], True)
for x in (-5.9, -2, 2, 5.9): column(x, 14.4)
for x in (-5.9, 5.9): pilaster(x, 5.95, 5.5, .8, .4, FZ + .1)
# balcony ironwork
for (cx, cz, L, ry) in [(x, 14.62, 2.9, 0) for x in (-3.95, 0, 3.95)] + [(s * 6.15, 12.2, 3.4, pi / 2) for s in (-1, 1)]:
    with at(cx, 5.95, cz, ry):
        for yy, hh in ((.1, .04), (.78, .035), (.96, .06)): box("iron", L, hh, .06, 0, yy, 0, b=.01)
        n = int(L / .29)
        for i in range(n + 1): box("iron", .035, .9, .035, -L / 2 + L * i / n, .1, 0, b=0)
        for i in range(n):
            c = (-L / 2 + L * (i + .5) / n)
            for yy, ro in ((.46, .125), (.88, .06)): ring("iron", ro, .028, .03, c, yy)
# beam, then the pediment
PZ, PW = 15.0, 13.7
box("trim", PW - .1, .72, 5.3, 0, 11.18, 12.35, b=.02)
around("trim", PW - .1, 5.3, [(0, .3), (.04, .32), (.04, .4), (0, .42)], 0, 11.18, 12.35)
around("trim", PW - .1, 5.3, [(a * 1.1, b * .72) for a, b in CORN], 0, 11.72, 12.35)
for i in range(22):
    x = -6.55 + 13.1 * i / 21; console("trim", x, 11.98, PZ + .02, .62, .15)
base, apex, half = 12.3, 2.75, 7.75
yy = lambda x: base + apex * (1 - abs(x) / half)
plate("white", [(-half + .5, base), (half - .5, base), (0, base + apex - .18)], [], .3, z=PZ - .55, b=.01)
plate("trim", [(.5 * cos(i * pi / 14), base + .95 + .5 * sin(i * pi / 14)) for i in range(28)], [[(.37 * cos(i * pi / 14), base + .95 + .37 * sin(i * pi / 14)) for i in range(28)]], .1, z=PZ - .27, b=.02)
add("dark", [(.38 * cos(i * pi / 14), base + .95 + .38 * sin(i * pi / 14), PZ - .235) for i in range(28)], [list(range(28))])
for i in range(8): box("trim", .7 if 1 < i < 6 else .5, .05, .05, 0, base + .62 + i * .085, PZ - .22, .5, b=0)
rake = [(-.25, -.42), (.0, -.42), (.03, -.36), (.08, -.3), (.08, -.22), (.42, -.2), (.42, -.05), (.5, .0), (.62, .1), (.62, .18), (.4, .2)]
for s in (-1, 1):
    ends = [0, s * (half + .25)]
    grid("trim", [[(x, yy(x) + h + .1, PZ + d) for x in ends] for d, h in rake], False, flip=s < 0)
    e = s * (half + .25); add("trim", [(e, yy(e) + h + .1, PZ + d) for d, h in rake], [list(range(len(rake)))[::-1 if s > 0 else 1]])
    P = [(0, yy(0) + .3, PZ + .56), (e, yy(e) + .3, PZ + .56), (e, yy(e) + .3, 4), (0, yy(0) + .3, 4)]
    add("metal", P, [[0, 1, 2, 3][::1 if s > 0 else -1]]); add("trim", [(p[0], p[1] - .2, p[2]) for p in P], [[3, 2, 1, 0][::1 if s > 0 else -1]])
    add("trim", [P[1], P[2], (P[2][0], P[2][1] - .2, P[2][2]), (P[1][0], P[1][1] - .2, P[1][2])], [[0, 1, 2, 3][::-1 if s > 0 else 1]])
    q = [P[0], P[1], (P[1][0], P[1][1] - .22, P[1][2]), (P[0][0], P[0][1] - .22, P[0][2])]; add("metal", q, [[3, 2, 1, 0][::1 if s > 0 else -1]])
    ang = math.atan2(apex, half); LL = math.hypot(apex, half) + .25
    for i in range(19): box("metal", LL, .09, .032, s * (half + .25) / 2, yy(half / 2) + .28, PZ + .5 - i * .6, rz=-s * ang, b=0)
    for i in range(10):
        x = s * (.75 + i * .68); console("trim", x, yy(x) - .13, PZ - .24, .5, .13)
box("metal", .16, .14, 11, 0, yy(0) + .27, 10.1, b=.03)
for i in range(4): box("walk", 9.4 - i * .7, .17, 2.6 - i * .55, 0, -.05 + .15 * i, 16.2 - i * .27, b=.02)
# ---- Clock tower
tz, cy = 6, 21.4
slab("copper", 9.4, 9.4, 7, 7, 3, 0, 12.6, tz, .5)
around("trim", 7, 7, [(-.3, -.05), (.05, -.03), (.1, .05), (.32, .1), (.32, .22), (.4, .26), (.44, .36), (.3, .42), (-.8, .5)], 0, 15.45, tz)
box("white", 5.3, 5.9, 5.3, 0, 15.8, tz, b=.02)
for i in range(4):
    with at(0, 0, tz, i * pi / 2):
        f = 2.75
        op = [arch(1.36, 3.86, x, 16.12) for x in (-1.18, 1.18)]
        for j in range(26):                                        # lapped boards, cut around the louvers
            y0 = 16.0 + j * .2
            for xa, xb in ((-2.7, -1.88), (-.48, .48), (1.88, 2.7)) if y0 < 19.95 else ((-2.7, 2.7),):
                add("white", [(xa, y0, f - .02), (xb, y0, f - .02), (xb, y0 + .205, f - .06), (xa, y0 + .205, f - .06), (xa, y0, f - .1), (xb, y0, f - .1)], [[0, 1, 2, 3], [0, 4, 5, 1]])
        plate("white", rect(5.4, 4.2, 0, 15.85), op, .14, z=f - .12, b=.01)
        for x in (-2.46, 0, 2.46):
            w = .78 if x else .5
            box("trim", w, 3.0, .3, x, 15.86, f + .08, b=.02)
            around("trim", w, .3, [(0, 0), (.07, 0), (.07, .26), (.03, .33), (0, .36)], x, 15.86, f + .08)
            around("trim", w, .3, [(0, -.62), (.03, -.6), (.03, -.54), (0, -.52), (0, -.3), (.05, -.26), (.05, -.16), (.13, -.06), (.13, .04), (.04, .1), (-.1, .12)], x, 19.0, f + .08)
            if x: box("white", .62, 2.1, .2, x, 19.1, f + .02, b=.015)
        for x in (-1.18, 1.18):
            trimarch("trim", 1.36, 3.86, [(0, -.2), (0, .06), (.03, .09), (.14, .09), (.17, .15), (.27, .15), (.3, .1), (.3, 0)], x, 16.12, f, legs=False)
            ol = arch(1.38, 3.88, x, 16.11); add("dark", [(a, b, f - .1) for a, b in ol], [list(range(len(ol)))])
            q = 0
            while q < 3.7:
                over = max(0, q - 3.14); ww = 2 * math.sqrt(max(.01, .68 ** 2 - over ** 2)); box("trim", ww, .035, .2, x, 16.17 + q, f - .02, .65, b=.006); q += .165
            box("trim", 1.6, .12, .3, x, 16.0, f + .06, b=.02)
        # clock wall, hood molding, copper barrel behind it
        n = 28; add("white", [(2.35 * cos(pi * k / n), cy + 2.35 * sin(pi * k / n), f + .02) for k in range(n + 1)] + [(-2.35, cy - .5, f + .02), (2.35, cy - .5, f + .02)], [list(range(n + 3))])
        trimarch("trim", 4.1, 4.1, [(-.02, -.05), (-.02, .16), (.05, .2), (.2, .2), (.22, .3), (.27, .34), (.27, .44), (.42, .5), (.5, .58), (.6, .6), (.62, .5), (.62, .3)], 0, cy - 2.05, f, legs=False, n=36)
        for x in (-2.48, 2.48):
            box("trim", .78, .16, .7, x, cy - .34, f + .22, b=.02); box("trim", .98, .13, .88, x, cy - .19, f + .26, b=.025); box("trim", 1.14, .1, 1.0, x, cy - .07, f + .28, b=.025)
        R = 2.62
        grid("copper", [[(R * cos(pi * k / 28), cy + R * sin(pi * k / 28), zz) for k in range(29)] for zz in (f + .42, .2)], False, flip=True)
        for zz in (f + .35, f - .25, f - .85, f - 1.45, f - 2.05): grid("copper", [[((R + o) * cos(pi * k / 28), cy + (R + o) * sin(pi * k / 28), zz + d) for k in range(29)] for o, d in ((0, .025), (.04, .018), (.04, -.018), (0, -.025))], False, flip=True)
        for k in range(1, 8):
            a = pi * k / 8; grid("copper", [[(R * cos(a + o) * 1.0 + h * cos(a), cy + R * sin(a + o) + h * sin(a), zz) for o, h in ((-.009, 0), (-.007, .035), (.007, .035), (.009, 0))] for zz in (f + .4, .2)], False, flip=True)
dome = [(2.62, 0), (2.66, .06), (2.6, .12), (2.52, .16), (2.5, .85)] + [(2.5 * cos(t), .85 + 2.12 * sin(t)) for t in [i * .125 for i in range(1, 11)]]
lathe("copper", dome, 0, 22.15, tz, 48)
for i in range(16):
    with at(0, 22.15, tz, i * pi / 8):
        grid("copper", [[(s * .022, h + e * .02, r + e * .035) for s, e in ((-1, 0), (-1, 1), (1, 1), (1, 0))] for r, h in dome[3:]], False)
for h in (.86, 1.55, 2.2): 
    r = 2.5 * math.sqrt(max(0, 1 - ((h - .85) / 2.12) ** 2)); lathe("copper", [(r + .0, h - .025), (r + .032, h - .02), (r + .028, h + .02), (r - .02, h + .03)], 0, 22.15, tz, 48)
lathe("copper", [(.98, 0), (.98, .1), (.86, .14), (.84, .2), (.83, .82), (.93, .86), (.95, .93), (.9, .98), (.78, 1.05), (.68, 1.2), (.6, 1.42), (.56, 1.62), (.6, 1.66), (.62, 1.72), (.58, 1.76)] + [(.56 * cos(t), 1.76 + .52 * sin(t)) for t in [i * pi / 16 for i in range(1, 9)]], 0, 24.9 - .1, tz, 32)

# ---- One mesh
me = bpy.data.meshes.new("courthouse")
me.from_pydata([(x, -z, y) for x, y, z in V], [], F)
for m in MATS: me.materials.append(bpy.data.materials.new(m))
me.polygons.foreach_set("material_index", FM); me.update(); me.validate()
ob = bpy.data.objects.new("courthouse", me); bpy.context.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(me); bm.free()
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
md = ob.modifiers.new("wn", "WEIGHTED_NORMAL"); md.keep_sharp = True
tris = sum(len(p.vertices) - 2 for p in me.polygons)
print("TRIS", tris, {m: sum(len(p.vertices) - 2 for p in me.polygons if p.material_index == i) for i, m in enumerate(MATS)})
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
