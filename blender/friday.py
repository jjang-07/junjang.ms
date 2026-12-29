# Oxford High (Charger Loop) and Bobby Holcomb Field, from aerial and news photos.
# The two are really about a mile apart. Here the school sits just south of the field so one flight can pass over both.
# Field is centered at the origin and runs along z. The school faces +z, away from the field.
import os, sys
MATS = ["brick", "brickDark", "cream", "tan", "concrete", "metal", "steel", "alum", "navy", "gold", "white", "dark", "iron", "walk", "wire", "winA", "winB", "winOff"]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "shapes.py")).read())
RECALC = True
FONT = bpy.data.fonts.load("/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf")

def quad(mat, a, b, c, d): add(mat, [a, b, c, d], [[0, 1, 2, 3]])
def line(mat, p, q, w, h=None):
    p, q = Vector(p), Vector(q); L = (q - p).length; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, h or w, L, 1)))
    fromb(mat, bm, Matrix.Translation((p + q) / 2) @ (q - p).to_track_quat("Z", "Y").to_matrix().to_4x4())
def tube(mat, p, q, r, n=10):
    p, q = Vector(p), Vector(q); bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=(q - p).length)
    fromb(mat, bm, Matrix.Translation((p + q) / 2) @ (q - p).to_track_quat("Z", "Y").to_matrix().to_4x4())
def letters(mat, s, size, x, y, z, depth=.06, gap=1.15):
    c = bpy.data.curves.new("t", "FONT"); c.body = s; c.font = FONT; c.size = size; c.extrude = depth / 2; c.align_x = "CENTER"; c.space_character = gap; c.resolution_u = 3
    o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); fromb(mat, bm, Matrix.Translation((x, y, z + depth / 2)))
    o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.curves.remove(c)
def fence(pts, y, h=1.1, gap=3.0, cap="steel"):
    for (a, b), (c, d) in zip(pts, pts[1:]):
        L = math.hypot(c - a, d - b); n = max(1, round(L / gap))
        quad("wire", (a, y, b), (c, y, d), (c, y + h, d), (a, y + h, b)); line(cap, (a, y + h, b), (c, y + h, d), .05)
        for i in range(n + 1): box(cap, .05, h, .05, a + (c - a) * i / n, y, b + (d - b) * i / n, b=0)

# ---- Stands: aluminum planks climbing away from the field. Local z=0 is the front edge.
def stand(w, rows, y0, aisles, run=.82, rise=.36):
    cuts = sorted([-w / 2] + [e for a in aisles for e in (a - .65, a + .65)] + [w / 2]); spans = list(zip(cuts[::2], cuts[1::2]))
    for i in range(rows):
        y, z = y0 + i * rise, -i * run
        box("alum", w, .045, run - .03, 0, y - .045, z - run / 2, b=0)                 # floor plank
        box("alum", w, rise - .06, .02, 0, y, z - run, b=0)                              # closes the gap behind it
        for a, b in spans: box("alum", b - a - .06, .045, .27, (a + b) / 2, y + .42, z - .55, b=0); [box("steel", .05, .42, .05, a + .3 + (b - a - .6) * k / max(1, round((b - a) / 3)), y, z - .55, b=0) for k in range(round((b - a) / 3) + 1)]
        for a in aisles: box("alum", 1.1, rise / 2, run / 2, a, y, z - run * .75, b=0)
    H, D = y0 + rows * rise, rows * run
    quad("tan", (-w / 2, .25, .04), (w / 2, .25, .04), (w / 2, y0 - .05, .04), (-w / 2, y0 - .05, .04))
    for k in range(int(w / .4)): box("tan", .06, y0 - .3, .03, -w / 2 + .2 + k * .4, .25, .05, b=0)
    fence([(-w / 2, .05), (w / 2, .05)], y0, 1.05, 2.4, "alum")
    for s in (-1, 1):
        x = s * w / 2; quad("wire", (x, y0, 0), (x, H, -D), (x, H + 1.1, -D), (x, y0 + 1.1, 0)); line("alum", (x, y0 + 1.1, 0), (x, H + 1.1, -D), .06); line("steel", (x, y0 - .15, 0), (x, H - .15, -D), .1, .25)
    fence([(-w / 2, -D), (w / 2, -D)], H - rise, 1.5, 3, "alum")
    n = round(w / 5)
    for i in range(n + 1):
        x = -w / 2 + w * i / n
        for f in (.3, .65, 1): z = -D * f + .1; top = y0 + (H - y0) * f - .2; box("steel", .16, top, .16, x, 0, z, b=0)
        line("steel", (x, y0 - .1, -.2), (x, H - .3, -D + .1), .12, .22); line("steel", (x, .1, -D * .3), (x, H * .8, -D), .08)
    return H, D

def pressbox(w, y, z):                                                                   # brick, pale band, windows facing the field
    d, h = 4.2, 3.4
    box("concrete", w + .5, .35, d + .5, 0, y - .35, z - d / 2, b=.03)
    n = 9; W = w / n
    holes = [[(a, b) for a, b in rect(W - .7, 1.35, -w / 2 + W * (i + .5), 1.1)] for i in range(n)]
    plate("brick", rect(w, h), holes, .25, 0, y, z - .25, b=.01)
    for i in range(n):
        x = -w / 2 + W * (i + .5); add("winA" if i in (3, 4, 5, 6) else "winB", [(x + a, y + b, z - .16) for a, b in rect(W - .7, 1.35, 0, 1.1)], [[0, 1, 2, 3]])
        plate("alum", rect(W - .7, 1.35, 0, 1.1), [rect(W - .84, 1.21, 0, 1.17)], .07, x, y, z - .14, b=.008); box("alum", .05, 1.3, .05, x, y + 1.1, z - .12, b=0)
    for s in (-1, 1): box("brick", .25, h, d, s * (w / 2 - .125), y, z - d / 2, b=.01)
    box("brick", w, h, .25, 0, y, z - d + .12, b=.01)
    for zz in (z + .02, z - d - .02): box("cream", w + .1, .28, .06, 0, y + 2.62, zz, b=.01)
    box("cream", w + .06, .28, d, 0, y + 2.62, z - d / 2, b=.01)
    box("alum", w + .5, .22, d + .5, 0, y + h, z - d / 2, b=.02)
    fence([(-w / 2, z), (w / 2, z)], y + h + .2, 1, 3, "alum")
    for i in range(7): box("brick", 1, y - .3, 1, -w / 2 + .6 + (w - 1.2) * i / 6, 0, z - d + .6, b=.02)
    letters("navy", "BOBBY HOLCOMB FIELD", .34, 0, y + 2.64, z + .04, .03, 1.3)

def lightpole(x, z, face):                                                              # face: +1 or -1, which way along x the lamps point
    lathe("concrete", [(.45, 0), (.45, .5), (.42, .55)], x, 0, z, 14); lathe("steel", [(.3, .5), (.26, 10), (.2, 20), (.14, 29)], x, 0, z, 14)
    for y in (26, 27.4, 28.8):
        box("steel", .12, .12, 4.4, x + face * .15, y, z, b=0)
        for i in range(5):
            with at(x + face * .5, y + .1, z - 1.9 + i * .95, face * pi / 2):
                bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=14, radius1=.38, radius2=.12, depth=.42)
                fromb("alum", bm, Matrix.Rotation(-.55, 4, "X") @ Matrix.Rotation(pi, 4, "Y"))

def goal(z, s):                                                                          # high school size: 7.1 m wide, crossbar at 3.05 m
    tube("gold", (0, 0, z + s * 1.9), (0, 1.9, z + s * 1.9), .09)
    P = [(0, 1.9 + 1.15 * sin(a), z + s * 1.9 * cos(a)) for a in [pi / 2 * i / 8 for i in range(9)]]
    for a, b in zip(P, P[1:]): tube("gold", a, b, .085)
    tube("gold", (-3.55, 3.05, z), (3.55, 3.05, z), .075)
    for e in (-1, 1): tube("gold", (e * 3.55, 3.05, z), (e * 3.55, 9.1, z), .05)
    box("navy", .5, 1.8, .5, 0, 0, z + s * 1.9, b=.08)

def scoreboard(z):
    for x in (-3.4, 3.4): box("steel", .35, 5, .35, x, 0, z - .3, b=.02)
    box("navy", 10, 4.2, .5, 0, 4, z - .3, b=.04); box("navy", 10, 1.1, .4, 0, 8.3, z - .3, b=.04); letters("white", "CHARGERS", .85, 0, 8.55, z - .1, .05, 1.35)
    plate("white", rect(9.8, 4, 0, 4.1), [rect(9.6, 3.8, 0, 4.2)], .04, z=z - .05, b=0)
    box("dark", 4.6, 1.8, .06, 0, 5.4, z - .03, b=0)

def oval(r, half, n=40):
    return [(r * cos(a), half + r * sin(a)) for a in [pi * i / n for i in range(n + 1)]] + [(-r * cos(a), -half - r * sin(a)) for a in [pi * i / n for i in range(n + 1)]] + [(r, half)]

def gable(x, z, w, d, h, ry=0):                                                          # small brick field house
    with at(x, 0, z, ry):
        box("brick", w, h, d, 0, 0, 0, b=.02); box("cream", w + .06, .25, d + .06, 0, h * .55, 0, b=.01)
        slab("metal", w + 1.4, d + 1.4, .1, d - w if d > w else .1, w * .32, 0, h, 0, .6)
        box("dark", 1.1, 2.1, .06, -w * .2, .05, d / 2, b=.01); box("winA", 2.2, 1.1, .02, w * .15, 1.1, d / 2 + .01, b=0); box("alum", 2.4, .08, .5, w * .15, 1.02, d / 2 + .2, b=.01)

# ---- School
def wing(w, d, side, h=8.6):                                                              # side: +1 means the entrance is to its right
    n = 9; W = w / n; holes, wins = [], []
    for i in range(n):
        for y in (1.1, 5.0):
            x = -w / 2 + W * (i + .5)
            if side * x > w / 2 - W * 2: continue
            for e in (-.62, .62): holes.append(rect(1.02, 2.15, x + e, y)); wins.append((x + e, y))
    plate("brick", rect(w, h), holes, .3, z=-.3, b=.01)
    for x, y in wins:
        g = "winA" if rnd() < .3 else "winB" if rnd() < .4 else "winOff"; add(g, [(x + a, y + b, -.17) for a, b in rect(1.02, 2.15)], [[0, 1, 2, 3]])
        plate("dark", rect(1.02, 2.15), [rect(.9, 2.03, 0, .06)], .07, x, y, -.16, b=.006); box("dark", .95, .05, .05, x, y + 1.4, -.13, b=0)
        box("cream", 1.12, .1, .12, x, y - .1, .02, b=.01); box("cream", 1.12, .18, .06, x, y + 2.15, .01, b=.01)
    for s in (-1, 1): box("brick", .3, h, d - .3, s * (w / 2 - .15), 0, -d / 2 - .15, b=.01)
    box("brick", w, h, .3, 0, 0, -d + .15, b=.01)
    for y, hh in ((0, .75), (4.05, .3), (h - .5, .5)): around("cream", w, d, [(0, 0), (.06, .02), (.06, hh - .02), (0, hh)], 0, y, -d / 2)
    around("cream", w, d, [(0, 0), (.25, .06), (.3, .2), (.55, .28), (.55, .45), (0, .5)], 0, h, -d / 2)
    slab("metal", w + 1.5, d + 1.5, w - d + 4, .4, 4.4, 0, h + .45, -d / 2, .65)
    with at(side * (w / 2 - W * 1.02), 0, 0): portico(W * 1.9, 8.9, 2, 1.4)
def portico(w, h, bays, deep, door=False):                                                # pale stone frame with deep square openings
    pw = .95; B = (w - pw) / bays; holes = [rect(B - pw, h - 2.5, -w / 2 + pw / 2 + B * (i + .5), .3) for i in range(bays)]
    plate("cream", rect(w, h), holes, .9, z=deep - .9, b=.03); box("cream", w - .02, h - .02, deep - .9, 0, 0, (deep - .9) / 2 - .02, b=0) if not door else None
    around("cream", w, .9, [(0, 0), (.07, .03), (.07, .5), (0, .55)], 0, 0, deep - .45); around("cream", w, .9, [(0, 0), (.05, .02), (.12, .12), (.22, .16), (.22, .34), (0, .4)], 0, h - .36, deep - .45)
    around("cream", w, .9, [(0, 0), (.05, .02), (.05, .14), (0, .16)], 0, h - 1.75, deep - .45)
    for i in range(bays):
        x = -w / 2 + pw / 2 + B * (i + .5); g = B - pw
        add("winA" if door else "winB", [(x + a, b, deep - .82 if not door else -.1) for a, b in rect(g, h - 2.5, 0, .3)], [[0, 1, 2, 3]])
        for k in range(1, 3): box("dark", .07, h - 2.5, .1, x - g / 2 + g * k / 3, .3, deep - .78 if not door else -.04, b=0)
        for y in (2.6, 4.6): box("dark", g, .09, .1, x, y, deep - .78 if not door else -.04, b=0)

def school():
    CW, CD = 40, 26                                                                      # center block, set back between the wings
    with at(0, 0, -14):
        for s in (-1, 1):
            x = s * 14.2; plate("brick", rect(11.6, 8), [rect(2, 2.4, e, y) for e in (-3.4, 0, 3.4) for y in (1, 4.7)], .3, x, 0, -.3, b=.01)
            for e in (-3.4, 0, 3.4):
                for y in (1, 4.7): add("winA" if y < 2 else "winB", [(x + e + a, y + b, -.17) for a, b in rect(2, 2.4)], [[0, 1, 2, 3]]); plate("dark", rect(2, 2.4), [rect(1.86, 2.26, 0, .07)], .07, x + e, y, -.16, b=.006); box("dark", .06, 2.3, .05, x + e, y, -.13, b=0); box("cream", 2.1, .1, .12, x + e, y - .1, .02, b=.01)
        box("brick", CW, 8, CD - .3, 0, 0, -CD / 2 - .55, b=.02)
        around("cream", CW, CD, [(0, 0), (.06, .02), (.06, .7), (0, .72)], 0, 0, -CD / 2); around("cream", CW, CD, [(0, 0), (.25, .06), (.3, .2), (.55, .28), (.55, .45), (0, .5)], 0, 8, -CD / 2)
        slab("metal", CW + 1.5, CD + 1.5, 13, .4, 6.4, 0, 8.4, -CD / 2, .65)
        portico(17, 10.2, 5, 3.4, True); box("cream", 16.6, .35, 3.2, 0, 8.2, 1.5, b=.02); box("walk", 22, .15, 9, 0, 0, 4.5, b=.02)
        slab("metal", 18, 7, 9, .3, 2.6, 0, 10.2, -.4, .65)
    for s in (-1, 1):
        with at(s * 42, 0, 0): wing(42, 24, -s)
        with at(s * 42, 0, -36): wing(42, 22, -s)
    # name wall and flagpole
    with at(31, 0, 22, -.12): box("cream", 9.5, 2.1, .7, 0, 0, 0, b=.05); box("cream", 9.9, .25, .95, 0, 2.1, 0, b=.05); box("brick", 10.4, .5, 1.2, 0, 0, 0, b=.03); letters("dark", "OXFORD HIGH SCHOOL", .62, 0, 1.12, .36, .05, 1.1)
    lathe("alum", [(.3, 0), (.12, .3), (.08, 6), (.05, 12)], -9, 0, 14, 12)

with at(44, 0, 0, -pi / 2):
    H, D = stand(56, 22, 1.7, [-18, -6, 6, 18]); pressbox(27, H, -D - .1)
with at(-42.4, 0, 0, pi / 2): stand(73, 10, 1.1, [-24, -8, 8, 24])
for z in (-34, 34): lightpole(68.5, z, -1); lightpole(-54.5, z, 1)
goal(-55.2, -1); goal(55.2, 1); scoreboard(-100)
fence(oval(41.6, 49.5), 0, 1.15, 3, "steel")
gable(54, 60, 9, 12, 3.2, .5); gable(27, 97, 8, 8, 3.2, pi)
for s in (-1, 1):                                                                        # team benches
    for i in range(6):
        x, z = s * 27.6, -13 + i * 5.2; box("alum", .3, .05, 4.6, x, .45, z, b=0); box("alum", .04, .3, 4.6, x + s * .2, .62, z, b=0)
        for e in (-2, 2): box("steel", .4, .45, .06, x, 0, z + e, b=0)
with at(35, 0, 104, .15):                                                                 # the stone sign by the gate
    box("tan", 4.4, 2.5, .8, 0, 0, 0, b=.06); letters("dark", "BOBBY HOLCOMB", .42, 0, 1.55, .4, .05); letters("dark", "FIELD", .42, 0, 1.0, .4, .05)
with at(0, 0, 214): school()
finish("friday", sys.argv[-1])
