# Builds the real stretch of North Lamar next to the Square, from Street View (Nov 2025).
# West side, Square to north: 105 (cream, wooden gallery), 107 (red corner), Monroe Ave, 203 (white gallery),
# OXFORD, glass-roofed alley, SQUARE (Heartbreak Coffee), second alley, NORTH. East side: brick arcade, county building.
import os, sys
MATS = ["brick", "brickDark", "white", "trim", "cream", "tan", "concrete", "wood", "orange", "teal", "shutter", "metal", "steel", "dark", "iron", "walk", "lawn", "wire", "bars", "glassroof", "winA", "winB", "winOff"]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "shapes.py")).read())
RECALC = True
FONT = bpy.data.fonts.load("/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf")

def quad(mat, a, b, c, d): add(mat, [a, b, c, d], [[0, 1, 2, 3]])
def letters(mat, s, size, x, y, z, depth=.05, gap=1.25):
    c = bpy.data.curves.new("t", "FONT"); c.body = s; c.font = FONT; c.size = size; c.extrude = depth / 2; c.align_x = "CENTER"; c.space_character = gap; c.resolution_u = 3
    o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); fromb(mat, bm, Matrix.Translation((x, y, z + depth / 2)))
    o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(c)
def low(w, h, x=0, y=0, rise=.14, n=8):                           # opening with a shallow curved top
    return [(x - w / 2, y), (x + w / 2, y)] + [(x + w / 2 * cos(pi * i / n), y + h - rise + rise * sin(pi * i / n)) for i in range(n + 1)]
def pane(x, y, z, w, h, frame="trim", cols=2, rows=2, door=False, glass=None, back=.1, fr=.07, top=rect, sill=None):
    g = glass or ("winA" if rnd() < .4 else "winB" if rnd() < .5 else "winOff"); ol = top(w, h)
    if g != "none": add(g, [(x + a, y + b, z - back) for a, b in ol], [list(range(len(ol)))])
    lift = .32 if door else fr
    plate(frame, ol, [top(w - 2 * fr, h - fr - lift, 0, lift)], .08, x, y, z - back + .01, b=.01)
    for i in range(1, cols): box(frame, .035, h - lift - fr, .045, x - w / 2 + w * i / cols, y + lift, z - back + .035, b=0)
    for i in range(1, rows): box(frame, w - 2 * fr, .06 if rows == 2 else .035, .05, x, y + lift + (h - lift - fr) * i / rows, z - back + .04, b=0)
    if sill: box(sill, w + .16, .09, .2, x, y - .09, z + .04, b=.012)
def wall(mat, w, h, opens, z=0, t=.25, y=0):                      # opens: (outline, x, y) cut right through
    plate(mat, rect(w, h, 0, y), [[(a + x, b + yy) for a, b in ol] for ol, x, yy in opens], t, z=z - t, b=.01)
def line(mat, p, q, w, h=None):                                   # bar from p to q
    p, q = Vector(p), Vector(q); L = (q - p).length; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, h or w, L, 1)))
    fromb(mat, bm, Matrix.Translation((p + q) / 2) @ (q - p).to_track_quat("Z", "Y").to_matrix().to_4x4())
def slabp(mat, pts, y, h):                                        # flat slab from a plan outline (x, z), counterclockwise seen from above
    n = len(pts); add(mat, [(a, y, b) for a, b in pts] + [(a, y + h, b) for a, b in pts], [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n, 2 * n)), list(range(n))[::-1]])
def rail(pts, y, h=1.02, fill="wire", cap="wood", post="steel", gap=2.0):   # railing along points (x, z)
    for (a, b), (c, d) in zip(pts, pts[1:]):
        L = math.hypot(c - a, d - b); n = max(1, round(L / gap))
        quad(fill, (a, y + .08, b), (c, y + .08, d), (c, y + h, d), (a, y + h, b))
        line(cap, (a, y + h, b), (c, y + h, d), .1 if cap == "wood" else .05, .06); line(post, (a, y + .08, b), (c, y + .08, d), .03)
        for i in range(n + 1): box(post, .05, h, .05, a + (c - a) * i / n, y, b + (d - b) * i / n, b=0)
def chair(x, y, z, ry):
    with at(x, y, z, ry):
        box("iron", .42, .03, .4, 0, .43, 0, b=0); box("iron", .42, .42, .025, 0, .46, -.2, rx=-.12, b=0)
        for a in (-.18, .18):
            for b in (-.17, .17): box("iron", .025, .43, .025, a, 0, b, b=0)
def table(x, y, z): lathe("iron", [(.01, .7), (.36, .7), (.36, .73), (.01, .73)], x, y, z, 14); lathe("iron", [(.03, 0), (.03, .7)], x, y, z, 6)
def bench(x, y, z, ry=0, L=1.8, mat="wood"):
    with at(x, y, z, ry):
        for i in range(4): box(mat, L, .035, .09, 0, .42, -.16 + i * .115, b=0)
        for i in range(int(L / .13)): box(mat, .06, .42 + .1 * sin(pi * i / (L / .13)), .025, -L / 2 + .06 + i * .13, .46, -.23, b=0)
        box(mat, L, .06, .04, 0, .5, -.23, b=0)
        for a in (-L / 2 + .06, L / 2 - .06): box(mat, .07, .65, .07, a, 0, -.2, b=0); box(mat, .07, .62, .07, a, 0, .2, b=0); box(mat, .07, .05, .5, a, .62, 0, b=0)
def stairs(x, y0, y1, z0, w, run=.3, mat="concrete"):             # climbs away from the street
    n = round((y1 - y0) / .175); s = (y1 - y0) / n
    for i in range(n): box(mat, w, .05, run + .02, x, y0 + s * (i + 1) - .05, z0 - run * (i + .5), b=0); box(mat, w - .06, s, .02, x, y0 + s * i, z0 - run * i - .02, b=0)
    z1 = z0 - run * n
    for e in (-1, 1):
        a = x + e * w / 2; line("steel", (a, y0 + .02, z0), (a, y1 - .06, z1), .05, .28); line("steel", (a, y0 + 1, z0), (a, y1 + 1, z1), .05)
        quad("wire", (a, y0 + .15, z0), (a, y1 + .15, z1), (a, y1 + 1, z1), (a, y0 + 1, z0))
        for i in range(0, n + 1, 5): box("steel", .04, 1, .04, a, y0 + s * i, z0 - run * i, b=0)
    return z1
def walls(mat, w, h, d, left=None, right=None):                   # sides and back
    for s, o in ((-1, left), (1, right)):
        with at(s * w / 2, 0, -d / 2, s * pi / 2): wall(mat, d - .5, h, o or [])
    box(mat, w - .5, h, .25, 0, 0, -d + .13, b=0)
def flatroof(w, h, d, mat="concrete"): box(mat, w - .4, .1, d - .4, 0, h - .5, -d / 2, b=0)

# ---- The three brick buildings with raised letters
BW, BH, BD, F2, F3 = 12.6, 12, 22, 4.45, 8.1
def balcony(y, name=None, deep=1.7, front=BW - 1.1):
    out = [(-BW / 2 + .15, .02), (-front / 2, deep), (front / 2, deep), (BW / 2 - .15, .02)]
    slabp("concrete", out, y - .5, .5); slabp("concrete", [(a * 1.003, b + (.03 if b > 1 else 0)) for a, b in out], y - .08, .05)
    r = [(a * .985, b - (.08 if b > 1 else 0)) for a, b in out]; rail(r, y)
    for i in range(7): box("steel", .1, .16, deep - .1, -5.4 + i * 1.8, y - .64, deep / 2, b=0)
    if name: letters("trim", name, .5, .9 if name != "SQUARE" else 1.6, y - .43, deep + .03)
def lettered(name, sideL, sideR, cafe=False):
    wx, dx = 4.35, 1.75
    ups = [(-5.1, 0), (-3.05, 1), (-1.05, 0), (1.05, 0), (3.05, 1), (5.1, 0)]
    op = [(rect(2.7, 2.75), s * wx, .45) for s in (-1, 1)]
    op += [(rect(1.5 if cafe else 1.12, 2.72), s * dx, .02) for s in (-1, 1)]
    for f in (F2, F3):
        for x, d in ups: op.append((rect(.95, 2.5 if d else 1.85), x, f + (.05 if d else .7)))
    wall("brick", BW, BH, op)
    for s in (-1, 1):
        if not cafe:
            pane(s * wx, .45, 0, 2.7, 2.75, "steel", 3, 2, glass="winA", back=.18, fr=.09)
            pane(s * dx, .02, 0, 1.12, 2.72, "orange", 1, 1, door=True, glass="winB", back=.14, fr=.15)
            box("trim", .05, .04, .05, s * dx - .3, 1.05, .0, b=0); box("wood", .72, .05, .05, s * dx, 1.05, -.03, b=0)
        box("brick", .42, BH, .14, s * (BW / 2 - .21), 0, .06, b=.01)                       # corner piers
        box("concrete", 3.0, .14, .32, s * wx, .31, .06, b=.015)
        box("dark", .5, .42, .04, s * .55, 3.35, .0, b=0)                                   # vents
        bench(s * wx, 0, .75, 0, 2.0)
    for f in (F2, F3):
        for x, d in ups:
            if d: pane(x, f + .05, 0, .95, 2.5, "trim", 2, 3, door=True)
            else: pane(x, f + .7, 0, .95, 1.85, "trim", 2, 2, sill="trim")
    balcony(F2, name); balcony(F3)
    for f in (F2, F3):
        for tx in ((-4.1, 2.0) if f == F2 else (-2, 4.1)):
            table(tx, f, 1.0); chair(tx - .62, f, 1.0, pi / 2); chair(tx + .62, f, 1.0, -pi / 2)
        for lx in (-2, 2): box("dark", .14, .3, .14, lx, f + 2.35, .1, b=0)
    # thin canopy on curved brackets, pale coping
    slabp("concrete", [(-BW / 2, 0), (-BW / 2 + .4, 1.35), (BW / 2 - .4, 1.35), (BW / 2, 0)], BH - .72, .12)
    for i in range(5):
        x = -5.4 + i * 2.7; line("iron", (x, BH - 1.7, .04), (x, BH - .74, 1.1), .05); ring("iron", .16, .03, .03, x, BH - 1.0)
    box("trim", BW + .1, .2, .5, 0, BH, -.12, b=.02)
    def side(kind):
        o = []; w0 = BD - .5
        for i in range(9):
            zz = -(i * 2.3 + 1.75)                                                          # distance behind the front
            for f in (0, F2, F3):
                if kind == "cafe" and f == 0: continue
                dr = f == 0 and i % 3 == 1
                o.append((zz, f + (.02 if dr else .75), .95, 2.45 if dr else 1.85, dr))
        return o
    L, R = side(sideL), side(sideR)
    big = [(rect(1.62, 2.42), sx(-1, z), .74) for z in (-2.6, -5.6, -8.6)] if sideL == "cafe" else []   # match the café's own windows
    walls("brick", BW, BH, BD, cut2(L, -1) + big, cut2(R, 1))
    for s, o in ((-1, L), (1, R)):
        with at(s * BW / 2, 0, -BD / 2, s * pi / 2):
            for z, y, w, h, d in o:
                pane(sx(s, z), y, 0, w, h, "trim", 2, 3 if d else 2, door=d, sill=None if d else "trim")
                if y > F3: box("dark", .3, .16, .34, sx(s, z) + 1.15, y + 2.2, .2, rx=.5, b=0)
    flatroof(BW, BH, BD)
def sx(s, z): return (-z - BD / 2) * s                             # position along a side wall, z behind the front
def cut2(o, s): return [(rect(w, h), sx(s, z), y) for z, y, w, h, d in o]

# ---- Alley between them: steel gable with ribbed glass, stairs and footbridges
def alley(w, low_shop=False):                                     # local x from -w/2 to w/2, front at z = 0
    e, r, d = 11.55, 14.1, 24
    for s in (-1, 1): quad("glassroof", *([(s * w / 2, e, .1), (0, r, .1), (0, r, -d), (s * w / 2, e, -d)][::-s]))
    for i in range(17):
        z = .1 - d * i / 16
        for s in (-1, 1): line("steel", (s * w / 2, e - .05, z), (0, r - .05, z), .05, .1)
        if i % 4 == 0 and i: line("steel", (-w / 2, e - .05, z), (w / 2, e - .05, z), .05)
    for j in range(6):
        t = j / 5
        for s in (-1, 1): line("steel", (s * w / 2 * (1 - t), e + (r - e) * t - .02, .1), (s * w / 2 * (1 - t), e + (r - e) * t - .02, -d), .035)
    for s in (-1, 1):
        line("trim", (s * (w / 2 + .1), e, .25), (0, r + .05, .25), .2, .26); box("metal", .12, .7, d, s * (w / 2 - .08), e - .75, -d / 2, b=0)
    box("trim", w, .24, .2, 0, e - .1, .25, b=.01)
    c, R = e + 1.18, .74
    with at(0, 0, .25): ring("trim", R, .1, .14, 0, c, 28); box("trim", .09, 2 * R, .1, 0, c - R, 0, b=0); box("trim", 2 * R, .09, .1, 0, c - .045, 0, b=0)
    box("walk", w, .06, d, 0, 0, -d / 2, b=0)
    top = stairs(-w / 2 + 1.05, 0 if not low_shop else .1, F2, -2.2 if not low_shop else -4.8, 1.7)
    for y, z in ((F2, top - .9), (F3, -17)):
        box("concrete", w, .22, 1.8, 0, y - .22, z, b=.01)
        for zz in (z - .85, z + .85): rail([(-w / 2 + (1.95 if zz > z and y == F2 else 0), zz), (w / 2, zz)], y, fill="bars", cap="iron", post="iron")
    box("concrete", 1.5, .22, 9, w / 2 - .75, F2 - .22, -15, b=.01); rail([(w / 2 - 1.5, -10.5), (w / 2 - 1.5, -19.5)], F2, fill="bars", cap="iron", post="iron")
    if low_shop:
        h = 3.75; wins = [(-1.75, .85, 1.0, 1.7, 0), (-.05, .85, 1.0, 1.7, 0), (1.75, .02, 1.05, 2.5, 1)]
        with at(0, 0, -.8):
            wall("brick", w, h, [(rect(a, b), x, y) for x, y, a, b, _ in wins])
            for x, y, a, b, dr in wins: pane(x, y, 0, a, b, "orange" if dr else "trim", 1 if dr else 2, 1 if dr else 2, door=bool(dr), glass="winA")
            box("concrete", w, .2, 3.4, 0, h, -1.6, b=.01); rail([(-w / 2 + .1, .02), (w / 2 - .1, .02)], h + .2)
            add("metal", [(1.0, 3.2, .02), (2.5, 3.2, .02), (2.6, 2.75, .85), (.9, 2.75, .85)], [[3, 2, 1, 0], [0, 1, 2, 3]])
    else:
        bench(w / 2 - .55, .06, -4.4, -pi / 2, 1.9, "dark"); bench(w / 2 - .55, .06, -13.6, -pi / 2, 1.9, "dark")
        for z in (-7.2, -10.4): table(w / 2 - 1.2, .06, z); chair(w / 2 - 1.2, .06, z - .65, 0); chair(w / 2 - 1.2, .06, z + .65, pi)
        box("brick", .5, .9, .5, -w / 2 + .05, 0, -.6, b=.01); box("dark", .5, .3, .03, -w / 2 - .25, 1.75, .17, b=0)

# ---- 203 North Lamar: two white porches, teal doors
def porch203():
    w, h, d, P = 10, 7.7, 16, 2.7
    lo = [(-4.2, .75, 1.05, 1.75, 0), (-2.5, .02, 1.0, 2.35, 1), (-1.1, .02, 1.0, 2.35, 1), (.85, .75, 1.05, 1.75, 0), (2.55, .75, 1.05, 1.75, 0), (4.2, .02, .95, 2.35, 1)]
    up = [(-3.6, 4.55, 1.3, 1.6, 0), (-1.2, 3.75, .95, 2.35, 1), (1.6, 4.55, 1.7, 1.6, 0), (4.0, 3.75, .95, 2.35, 1)]
    wall("white", w, h, [(rect(a, b), x, y) for x, y, a, b, _ in lo + up])
    for x, y, a, b, dr in lo + up:
        pane(x, y, 0, a, b, "teal" if dr else "trim", 1 if dr else 2, 1 if dr else 2, door=bool(dr), glass="winA" if y < 3 else None)
        for s in (-1, 1): box("trim", .12, b + .1, .06, x + s * (a / 2 + .06), y - .05, .02, b=0)
        box("trim", a + .4, .13, .12, x, y + b, .04, b=.015); box("trim", a + .52, .05, .18, x, y + b + .13, .06, b=0)
    walls("white", w, h, d); flatroof(w, h, d)
    box("trim", w + .1, .36, P, 0, 3.35, P / 2, b=.015); box("wood", w, .03, P - .1, 0, 3.7, P / 2, b=0)
    for i in range(4):
        x = -w / 2 + .18 + (w - .36) * i / 3
        box("trim", .24, 6.35, .24, x, 0, P - .16, b=.02); around("trim", .24, .24, [(0, 0), (.06, 0), (.06, .16), (0, .2)], x, 0, P - .16); around("trim", .24, .24, [(0, 0), (.05, .06), (.05, .14), (0, .16)], x, 6.15, P - .16)
    for y, hh in ((3.86, .07), (4.62, .1)): box("trim", w - .3, hh, .09, 0, y, P - .16, b=0)
    n = 62
    for i in range(n): 
        if not (18 < i < 25 or 40 < i < 46): box("trim", .05, .72, .04, -w / 2 + .3 + (w - .6) * i / (n - 1), 3.9, P - .16, b=0)
    for a, b in ((18.5, 24.5), (40.5, 45.5)): box("trim", (b - a) * (w - .6) / (n - 1), .72, .03, -w / 2 + .3 + (w - .6) * (a + b) / 2 / (n - 1), 3.9, P - .16, b=0)
    for s in (-1, 1): box("trim", .06, .1, P - .3, s * (w / 2 - .18), 4.62, P / 2, b=0); quad("bars", (s * (w / 2 - .18), 3.8, 0), (s * (w / 2 - .18), 3.8, P - .2), (s * (w / 2 - .18), 4.6, P - .2), (s * (w / 2 - .18), 4.6, 0))
    box("trim", w + .2, .3, .2, 0, 6.35, P - .16, b=.015)
    add("metal", [(-w / 2 - .25, 6.62, P + .2), (w / 2 + .25, 6.62, P + .2), (w / 2 + .1, 7.05, -.1), (-w / 2 - .1, 7.05, -.1)], [[0, 1, 2, 3], [3, 2, 1, 0]]); box("trim", w + .5, .1, P + .3, 0, 6.52, P / 2, b=0)
    box("trim", w + .1, .18, .4, 0, h, -.1, b=.02)
    for x in (-3.4, .0, 1.7, 3.4): lathe("teal" if x < 0 else "tan", [(.17, 0), (.27, .3), (.29, .55), (.25, .62), (.2, .6)], x, 0, .55, 16)

# ---- 107 North Lamar: red corner building, arched windows, two curved iron balconies
def corner107():
    w, h, d = 10, 12.2, 18; A, B = 4.5, 8.2
    ups = [(x, f + .75, .85, 1.9, 0) for f in (A, B) for x in (-4.0, -2.65, -1.3)] + [(1.15, f + .75, .95, 1.9, 0) for f in (A, B)] + [(3.15, f + .05, 1.0, 2.6, 1) for f in (A, B)]
    op = [(low(a, b), x, y) for x, y, a, b, _ in ups]
    wall("brick", w, h, op + [(rect(4.1, 2.8), -2.6, .35), (rect(3.9, 3.3), 2.55, .02)])
    for x, y, a, b, dr in ups:
        pane(x, y, 0, a, b, "trim", 1 if not dr else 2, 2 if not dr else 3, door=bool(dr), top=low, sill=None if dr else "trim")
        plate("trim", low(a + .22, b + .13), [low(a, b)], .05, x, y, 0, b=.01)
    pane(-2.6, .35, 0, 4.1, 2.8, "dark", 4, 1, glass="winA", back=.2, fr=.08)
    for s in (-1, 1): box("brickDark", .5, 3.3, .16, -2.6 + s * 2.35, 0, .06, b=.01)
    pane(1.75, .5, -1.1, 1.6, 2.4, "dark", 1, 1, glass="winA"); pane(3.4, .02, -1.1, 1.05, 2.7, "dark", 1, 1, door=True, glass="winB")
    box("cream", 3.9, 3.35, .1, 2.55, 0, -1.3, b=0); box("walk", 3.9, .04, 1.3, 2.55, 0, -.6, b=0); box("cream", 3.9, .1, 1.3, 2.55, 3.3, -.6, b=0)
    box("trim", 5.3, .42, .34, -2.45, 3.4, .12, b=.03); box("trim", 5.4, .12, .46, -2.45, 3.82, .16, b=.02)
    for x in (.45, 4.72): lathe("iron", [(.2, 0), (.2, .3), (.13, .36), (.11, 2.6), (.14, 2.7), (.2, 2.95), (.22, 3.5)], x, 0, .55, 14)
    for f in (A, B):
        o = [(.2, .02), (.2, 1.25), (4.4, 1.25), (5.75, .3), (5.75, -2.4), (5.0, -2.4)]
        slabp("concrete", o + [(5.0, .02)], f - .45, .45); rail([(.27, .02), (.27, 1.17), (4.37, 1.17), (5.67, .26), (5.67, -2.4)], f, .98, "bars", "iron", "iron", 1.4)
    side = [(low(.85, 1.9), x, f + .75) for f in (A, B) for x in (-7, -4.6, -2.2, 1, 3.4, 5.8)] + [(rect(2.2, 2.4), -4, .5), (rect(1, 2.4), 3, .02)]
    walls("brick", w, h, d, None, side)
    with at(w / 2, 0, -d / 2, pi / 2):
        for f in (A, B):
            for x in (-7, -4.6, -2.2, 1, 3.4, 5.8): pane(x, f + .75, 0, .85, 1.9, "trim", 1, 2, top=low, sill="trim")
        pane(-4, .5, 0, 2.2, 2.4, "dark", 2, 1, glass="winA"); pane(3, .02, 0, 1, 2.4, "dark", 1, 1, door=True)
    for i in range(27): box("brick", .16, .24, .12, -4.85 + i * .373, h - .62, .05, b=0)
    box("brick", w + .1, .3, .2, 0, h - .3, .06, b=.01); box("trim", w + .2, .14, .5, 0, h, -.08, b=.02); flatroof(w, h, d)

# ---- 105 North Lamar: cream plaster, white pilasters, long wooden gallery
def cream105():
    w, h, d, P = 18, 11, 18, 2.75; g0, g1 = -9, 5.1
    xs = [-7.8, -5.3, -2.8, -.3, 2.2, 4.3]
    top = [(x, 8.0, .95, 1.75) for x in xs + [7.3]]; mid = [(x, 3.95 if i % 2 else 4.6, 1.0, 2.55 if i % 2 else 1.9) for i, x in enumerate(xs)] + [(7.3, 4.7, .95, 1.75)]
    lo = [(-7.4, .55, 2.0, 2.2), (-4.2, .55, 2.0, 2.2), (-1.5, .02, 1.0, 2.6), (.6, .7, 1.1, 2.0), (3.2, .7, 1.4, 2.0)]
    op = [(low(a, b, rise=.1), x, y) for x, y, a, b in top + mid] + [(rect(a, b), x, y) for x, y, a, b in lo]
    wall("cream", w, h, op + [(low(2.0, 2.9, rise=.45), 7.3, .02)])
    for x, y, a, b in top + mid: pane(x, y, 0, a, b, "wood", 2, 3 if b > 2.2 else 2, door=b > 2.2, top=lambda q, r, u=0, v=0: low(q, r, u, v, .1), sill=None if b > 2.2 else "tan")
    for x, y, a, b in lo: pane(x, y, 0, a, b, "wood", 3 if a > 1.5 else 2, 2 if a > 1.5 else 3, door=y < .1, glass="winA", sill=None if y < .1 else "tan")
    add("dark", [(6.3, 0, -2.5), (8.3, 0, -2.5), (8.3, 3, -2.5), (6.3, 3, -2.5)], [[0, 1, 2, 3]])
    for x in (-8.75, -6.55, -4.05, -1.55, .95, 3.3, 5.45, 8.75): box("white", .55, h - .6, .14, x, 0, .06, b=.02); box("trim", .7, .2, .24, x, h - .9, .09, b=.02)
    around("trim", w, .3, [(0, 0), (.08, .02), (.08, .3), (.2, .4), (.2, .5), (.36, .62), (.36, .74), (0, .8)], 0, h - .7, -.15)
    walls("cream", w, h, d); flatroof(w, h, d)
    gw, gx = g1 - g0, (g0 + g1) / 2
    box("tan", gw, .3, P, gx, 3.3, P / 2, b=.015); box("wood", gw - .1, .03, P - .1, gx, 3.6, P / 2, b=0)
    box("tan", gw + .1, .26, .18, gx, 6.35, P - .15, b=.015)
    add("metal", [(g0 - .2, 6.62, P + .25), (g1 + .2, 6.62, P + .25), (g1 + .2, 7.25, 0), (g0 - .2, 7.25, 0)], [[0, 1, 2, 3], [3, 2, 1, 0]]); box("tan", gw + .3, .08, P + .2, gx, 6.55, P / 2, b=0)
    for i in range(6):
        x = g0 + .12 + (gw - .24) * i / 5
        for y, hh in ((0, 3.3), (3.6, 2.8)):
            box("tan", .17, hh, .17, x, y, P - .15, b=.015); box("tan", .28, .1, .28, x, y + hh - .16, P - .15, b=.015)
            B = [(0, 0), (0, -.5), (.09, -.33), (.2, -.2), (.36, -.09), (.5, 0)]                 # corner brackets
            if i < 5: plate("tan", B, [], .05, x, y + hh, P - .18, b=0)
            if i > 0: plate("tan", [(-a, b) for a, b in B[::-1]], [], .05, x, y + hh, P - .18, b=0)
    for y, hh in ((3.72, .07), (4.5, .09)): box("tan", gw - .2, hh, .08, gx, y, P - .15, b=0)
    n = int(gw / .15)
    for i in range(n): box("tan", .045, .74, .045, g0 + .2 + (gw - .4) * i / (n - 1), 3.78, P - .15, b=0)
    for s, x in ((-1, g0 + .12), (1, g1 - .12)): quad("bars", (x, 3.65, 0), (x, 3.65, P - .2), (x, 4.5, P - .2), (x, 4.5, 0)); box("tan", .07, .09, P, x, 4.5, P / 2, b=0)

# ---- East side: long brick arcade with gray shutters, then the county building
def arcade_east():
    w, h, d, P = 17, 7.9, 16, 2.7; xs = [-7.3, -4.6, 2.9, 5.1, 7.4]
    lo = [(x, .8, 1.05, 2.0) for x in xs]; up = [(x, 3.75 if i in (1, 3, 5) else 4.4, 1.0, 2.55 if i in (1, 3, 5) else 1.9) for i, x in enumerate([-7.3, -4.6, -1.9, .5, 2.9, 5.1, 7.4])]
    wall("brick", w, h, [(low(a, b), x, y) for x, y, a, b in lo + up] + [(low(2.7, 2.9, rise=.5), -.8, .02)])
    for x, y, a, b in lo + up:
        pane(x, y, 0, a, b, "trim", 2, 3, door=b > 2.2, top=low, sill=None if b > 2.2 else "trim"); plate("trim", low(a + .24, b + .13), [low(a, b)], .06, x, y, 0, b=.01)
        for s in (-1, 1):
            box("shutter", .42, b - .05, .05, x + s * (a / 2 + .36), y, .03, b=0)
            for q in range(5): box("shutter", .34, .03, .03, x + s * (a / 2 + .36), y + .2 + q * (b - .4) / 5, .06, b=0)
    add("dark", [(-2.2, 0, -3), (.6, 0, -3), (.6, 3, -3), (-2.2, 3, -3)], [[0, 1, 2, 3]])
    walls("brick", w, h, d)
    box("trim", w + .1, .34, P, 0, 3.35, P / 2, b=.015)
    for i in range(6):
        x = -w / 2 + .22 + (w - .44) * i / 5; box("trim", .32, 6.7, .32, x, 0, P - .2, b=.025); around("trim", .32, .32, [(0, 0), (.06, 0), (.06, .2), (0, .25)], x, 0, P - .2); around("trim", .32, .32, [(0, 0), (.05, .04), (.05, .12), (.1, .2), (.1, .26), (0, .28)], x, 6.42, P - .2)
        lathe("iron", [(.02, .0), (.1, .06), (.13, .34), (.03, .46), (.01, .7)], x + (w - .44) / 10 if i < 5 else x - 1.6, 2.6, 1.3, 6)
    quad("bars", (-w / 2 + .2, 3.72, P - .2), (w / 2 - .2, 3.72, P - .2), (w / 2 - .2, 4.6, P - .2), (-w / 2 + .2, 4.6, P - .2)); box("iron", w - .3, .06, .07, 0, 4.6, P - .2, b=0); box("iron", w - .3, .04, .05, 0, 3.72, P - .2, b=0)
    box("dark", w + .5, .24, .3, 0, 6.7, P - .1, b=.02); box("trim", w + .3, .08, P + .2, 0, 6.68, P / 2, b=0)
    add("metal", [(-w / 2 - .3, 6.92, P + .15), (w / 2 + .3, 6.92, P + .15), (w / 2 + .1, 7.35, 0), (-w / 2 - .1, 7.35, 0)], [[0, 1, 2, 3], [3, 2, 1, 0]])
    box("trim", w + .3, .28, .7, 0, h - .1, .1, b=.03); flatroof(w, h, d)
def county():
    w, h, d, P = 34, 8.3, 20, 3.2; xs = [s * (3.9 + i * 3.0) for s in (-1, 1) for i in range(5)]
    op = [(x, y, 1.15, 1.95) for x in xs for y in (1.15, 5.1)]
    wall("brick", w, h, [(rect(a, b), x, y) for x, y, a, b in op] + [(rect(2.0, 3.0), 0, .75), (rect(2.4, 2.2), 0, 5)])
    for x, y, a, b in op: pane(x, y, 0, a, b, "trim", 2, 3, sill="trim"); box("trim", a + .3, .18, .08, x, y + b, .03, b=.01)
    pane(0, .75, 0, 2.0, 3.0, "trim", 4, 3, door=True, glass="winA"); pane(0, 5, 0, 2.4, 2.2, "trim", 4, 3, glass="winA")
    walls("brick", w, h, d); box("walk", w - 1, .7, P + .3, 0, 0, P / 2, b=.02)
    box("trim", w - 1, .5, P, 0, 4.15, P / 2, b=.02); box("trim", w - .4, .62, P + .4, 0, 7.75, P / 2, b=.03)
    for x in [s * (2.2 + i * 2.95) for s in (-1, 1) for i in range(5)] + [-1.65, 1.65]:
        box("trim", .85, .95, .85, x, .7, P - .35, b=.03)
        lathe("trim", [(.36, 0), (.36, .1), (.3, .16), (.29, 1.6), (.25, 5.65), (.31, 5.75), (.36, 5.85), (.36, 6.1)], x, 1.65, P - .35, 18)
    for s in (-1, 1):
        for y in (.7, 4.65):
            a, b = s * 2.6, s * (w / 2 - 1.2); quad("bars", (a, y + .1, P - .35), (b, y + .1, P - .35), (b, y + 1, P - .35), (a, y + 1, P - .35)); box("iron", abs(b - a), .07, .07, (a + b) / 2, y + 1, P - .35, b=0); box("iron", abs(b - a), .04, .05, (a + b) / 2, y + .1, P - .35, b=0)
    # arched gable over the door
    plate("trim", [(-2.9, 6.6), (-1.75, 6.6)] + [(1.75 * -cos(pi * i / 16), 6.6 + 1.75 * sin(pi * i / 16)) for i in range(1, 16)] + [(1.75, 6.6), (2.9, 6.6), (2.9, 8.2), (0, 9.5), (-2.9, 8.2)], [], .5, 0, 0, P - .1, b=.02)
    trimarch("trim", 3.5, 3.5, [(0, 0), (.02, .06), (.3, .06), (.34, .1), (.4, .1), (.42, 0)], 0, 4.85, P + .4, legs=False)
    for s in (-1, 1): line("trim", (s * 3.2, 8.12, P + .35), (0, 9.6, P + .35), .3, .22); add("metal", [(0, 9.68, P + .5), (s * 3.3, 8.2, P + .5), (s * 3.3, 8.2, -4), (0, 9.68, -4)], [[0, 1, 2, 3], [3, 2, 1, 0]])
    slab("metal", w + .1, d + P + .4, w - 14, 5, 2.3, 0, 8.36, (P + .2 - d) / 2, .7)
    for i in range(4): box("walk", 5.4, .175, 2.4 - i * .45, 0, .175 * i, P + .9 - i * .2, b=.01)
    for x in (-12, -7.4, 7.4, 12): bench(x, 0, P + 1.0, 0, 1.8, "dark")

def west(z0, w): return at(13, .15, z0 + w / 2, -pi / 2)
def east(z0, w, back=0): return at(-13 - back, .15, z0 + w / 2, pi / 2)
with west(36, 18): cream105()
with west(54, 10): corner107()
with west(72, 10): porch203()
with west(82.4, BW): lettered("OXFORD", None, None)
with west(95, 6): alley(6)
with west(101, BW): lettered("SQUARE", "cafe", None, cafe=True)
with west(113.6, 5.4): alley(5.4, True)
with west(119, BW): lettered("NORTH", None, None)
with east(47, 17): arcade_east()
with east(75, 34, 5): county()
finish("street", sys.argv[-1])
