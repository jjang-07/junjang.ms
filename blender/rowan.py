# Rowan Oak, from photos. The front faces +z and sits at z=0; the brick walk comes up the middle.
import os, sys
MATS = ["white", "trim", "dark", "slate", "roofDark", "brickDark", "brick", "iron", "winA", "winB", "winOff"]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "shapes.py")).read())
RECALC = True
F0 = .72                                                                                  # height of the ground floor
def quad(mat, a, b, c, d): add(mat, [a, b, c, d], [[0, 1, 2, 3]])

def boards(w, y0, y1, holes, step=.125, lap=.022):                                        # real overlapping boards, cut around the openings
    n = round((y1 - y0) / step); step = (y1 - y0) / n
    for i in range(n):
        a, b = y0 + i * step, y0 + (i + 1) * step; spans = [(-w / 2, w / 2)]
        for x, y, hw, hh in holes:
            if y < b - .01 and y + hh > a + .01: spans = [s for p, q in spans for s in ((p, min(q, x - hw / 2)), (max(p, x + hw / 2), q)) if s[1] - s[0] > .02]
        for p, q in spans:
            quad("white", (p, a, lap), (q, a, lap), (q, b, .002), (p, b, .002)); quad("white", (p, a, 0), (q, a, 0), (q, a, lap), (p, a, lap))

def sash(x, y, w=1.02, h=1.95, shutters=True, glass=None):                                # six panes over six, with louvered shutters
    g = glass or ("winA" if rnd() < .2 else "winB" if rnd() < .4 else "winOff")
    add(g, [(x + a, y + b, -.1) for a, b in rect(w, h)], [[0, 1, 2, 3]])
    plate("trim", rect(w + .22, h + .22, 0, -.06), [rect(w, h)], .13, x, y, -.08, b=.012)
    for yy, z in ((y + h / 2 - .03, -.055),): box("trim", w, .06, .05, x, yy, z, b=.006)
    for k in (1, 2): box("trim", .025, h, .03, x - w / 2 + w * k / 3, y, -.07, b=0)
    for k in (1, 3): box("trim", w, .025, .03, x, y + h * k / 4, -.07, b=0)
    box("trim", w + .34, .07, .16, x, y - .1, .04, b=.012); box("trim", w + .3, .06, .1, x, y + h + .15, .05, b=.01)
    if shutters:
        for s in (-1, 1):
            X = x + s * (w / 2 + .11 + .25); sw = .48
            plate("dark", rect(sw, h + .1), [rect(sw - .13, h * .46, 0, .09), rect(sw - .13, h * .42, 0, h * .46 + .2)], .045, X, y - .05, .045, b=.006)
            for lo, hi in ((.09, h * .46 + .09), (h * .46 + .2, h * .88 + .2)):
                m = round((hi - lo) / .07)
                for k in range(m): box("dark", sw - .13, .05, .012, X, y - .05 + lo + (k + .15) * (hi - lo) / m, .062, rx=-.5, b=0)

def rail(x1, z1, x2, z2, y, h=.82, gap=.14):                                              # white balusters between two points
    L = math.hypot(x2 - x1, z2 - z1); a = math.atan2(-(z2 - z1), x2 - x1); n = max(1, round(L / gap))
    with at((x1 + x2) / 2, y, (z1 + z2) / 2, a):
        box("trim", L, .06, .09, 0, h - .06, 0, b=.012); box("trim", L, .05, .06, 0, .09, 0, b=.008)
        for i in range(n): box("trim", .035, h - .18, .035, -L / 2 + L * (i + .5) / n, .13, 0, b=0)
def newel(x, z, y, h=1.02): box("trim", .15, h, .15, x, y, z, b=.012); box("trim", .2, .05, .2, x, y + h, z, b=.015); lathe("trim", [(.05, 0), (.075, .06), (.05, .13), (0, .15)], x, y + h + .05, z, 10)

def door(y, screen):                                                                       # door with narrow side windows and a row of panes above
    H = 2.2
    plate("trim", rect(2.5, H + .75, 0, 0), [rect(.98, H), rect(.32, H - .75, -.86, .7), rect(.32, H - .75, .86, .7), rect(2.04, .32, 0, H + .16)], .12, 0, y, -.02, b=.012)
    for e in (-.86, .86):
        add("winB", [(e + a, y + b, 0) for a, b in rect(.32, H - .75, 0, .7)], [[0, 1, 2, 3]]); box("trim", .025, H - .75, .03, e, y + .7, .02, b=0)
        for k in range(1, 4): box("trim", .32, .025, .03, e, y + .7 + (H - .75) * k / 4, .02, b=0)
    add("winA", [(a, y + b, 0) for a, b in rect(2.04, .32, 0, H + .16)], [[0, 1, 2, 3]])
    for k in range(1, 6): box("trim", .03, .32, .03, -1.02 + 2.04 * k / 6, y + H + .16, .02, b=0)
    plate("trim", rect(.98, H), [rect(.66, 1.12, 0, .92), rect(.66, .56, 0, .2)], .06, 0, y, .0, b=.01)
    add("winA" if screen else "winB", [(a, y + b, .015) for a, b in rect(.66, 1.12, 0, .92)], [[0, 1, 2, 3]]); quad("trim", (-.33, y + .2, .01), (.33, y + .2, .01), (.33, y + .76, .01), (-.33, y + .76, .01))
    lathe("iron", [(0, 0), (.03, .01), (.035, .035), (0, .06)], .4, y + 1, .08, 8)
    box("trim", 2.75, .12, .2, 0, y + H + .72, .06, b=.02)

CAP = [(0, -.5), (.03, -.48), (.03, -.42), (0, -.4), (0, -.22), (.04, -.18), (.04, -.12), (.1, -.07), (.1, 0), (0, 0)]
def column(x, z, y, h, w=.44):
    box("trim", w, h, w, x, y, z, b=.012); around("trim", w, w, [(0, 0), (.055, 0), (.055, .16), (.02, .2), (0, .22)], x, y, z); around("trim", w, w, CAP, x, y + h, z)

W, D, TOP = 15.6, 8.4, 6.75                                                               # main house
XS = (-6.45, -4.15, 4.15, 6.45); LO, HI = 1.45, 4.55
CORNICE = [(0, 0), (.03, .02), (.03, .42), (.09, .46), (.14, .52), (.42, .54), (.42, .7), (.5, .78), (.5, .82), (0, .84)]
holes = [(x, y - .06, 1.24, 2.17) for x in XS for y in (LO, HI)] + [(0, F0, 2.5, 2.95), (0, 3.95, 2.5, 2.95)]
def back(w, y0, y1, d=.3): box("white", w, y1 - y0, d, 0, y0, -d / 2 - .13, b=0)
boards(W, F0, TOP, holes); back(W, F0, TOP)
for x in XS:
    for y in (LO, HI): sash(x, y)
door(F0, False); door(3.95, True)
for s in (-1, 1):                                                                          # corner boards, side walls
    box("trim", .24, TOP - F0, .1, s * (W / 2 - .1), F0, .02, b=.012)
    with at(s * W / 2, 0, -D / 2, s * pi / 2):
        zs = (-2.2, 1.6); hs = [(z, y - .06, 1.24, 2.17) for z in zs for y in (LO, HI)]
        boards(D, F0, TOP, hs); back(D, F0, TOP)
        for z in zs:
            for y in (LO, HI): sash(z, y)
        for e in (-1, 1): box("trim", .24, TOP - F0, .1, e * (D / 2 - .1), F0, .02, b=.012)
box("white", W, TOP - F0, .3, 0, F0, -D + .15, b=0)
box("brickDark", W - .1, F0 + .02, D - .1, 0, 0, -D / 2, b=.01); box("trim", W + .08, .16, D + .08, 0, F0 - .14, -D / 2, b=.02)
around("trim", W, D, CORNICE, 0, TOP - .42, -D / 2)
add("roofDark", *(lambda a, b, r, y, h: ([(-a, y, b), (a, y, b), (a, y, -b - D), (-a, y, -b - D), (-r, y + h, -D / 2), (r, y + h, -D / 2)], [[0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4]]))(W / 2 + .5, .5, 4.2, TOP + .42, 1.75))
for x, z in ((-5.2, -4.2), (5.2, -4.2)):
    box("brick", 1.15, 3.1, .75, x, TOP + .3, z, b=.02); box("brick", 1.3, .22, .9, x, TOP + 3.1, z, b=.02); box("dark", .8, .12, .4, x, TOP + 3.32, z, b=.01)

# Two-story portico: a pair of square columns at each corner, a low pediment, a small balcony
PW, PD, CH = 5.7, 2.75, 5.55
box("brickDark", PW - .2, F0 - .1, PD, 0, 0, PD / 2, b=.01)
for x1, x2, mat in ((-PW / 2 - .15, PW / 2 + .15, "slate"),): box(mat, x2 - x1, .1, PD + .25, 0, F0 - .1, PD / 2 + .05, b=.015)
for s in (-1, 1):
    for x in (PW / 2 - .28, PW / 2 - 1.12): column(s * x, PD - .25, F0, CH)
    box("trim", .44, CH, .14, s * (PW / 2 - .28), F0, .07, b=.012); around("trim", .44, .14, CAP, s * (PW / 2 - .28), F0 + CH, .07)
E = F0 + CH
box("trim", PW, .62, .5, 0, E, PD - .25, b=.015)
for s in (-1, 1): box("trim", .5, .62, PD - .3, s * (PW / 2 - .25), E, (PD - .3) / 2, b=.015)
box("trim", PW - .4, .06, PD - .3, 0, E + .05, PD / 2 - .1, b=0)
box("trim", PW + .06, .06, PD + .06, 0, E + .3, PD / 2 - .02, b=.01)
CY = E + .6; a, r = PW / 2 + .5, 1.42
box("trim", 2 * a, .14, PD + .5, 0, CY, PD / 2 + .2, b=.02); box("trim", 2 * a - .14, .08, PD + .4, 0, CY - .08, PD / 2 + .15, b=.015)
plate("trim", [(-a + .4, 0), (a - .4, 0), (0, r - .2)], [[(-.85, .22), (.85, .22), (0, .62)]], .1, 0, CY + .13, PD - .12, b=.008)
for k in range(5): box("dark" if k < 0 else "slate", 1.5 - k * .32, .035, .06, 0, CY + .38 + k * .078, PD - .08, rx=-.5, b=0)
quad("dark", (-.85, CY + .35, PD - .11), (.85, CY + .35, PD - .11), (.01, CY + .75, PD - .11), (0, CY + .75, PD - .11))
for s in (-1, 1):                                                                          # sloping trim and roof
    L = math.hypot(a, r); t = math.atan2(r, a)
    for (h, o, d) in ((.16, 0, .52), (.09, .16, .62)): box("trim", L + .06, h, d, -s * a / 2, CY + .13 + r / 2 + o - .02, PD + .2 - .03, rz=s * t, b=.015)
    zf, zb = PD + .52, -D / 2; y0 = CY + .4
    q = [(-s * (a + .06), y0, zf), (0, y0 + r + .02, zf), (0, y0 + r + .02, zb), (-s * (a + .06), y0, zb)]; quad("roofDark", *(q if s < 0 else q[::-1]))
box("trim", 3.1, .16, 1.2, 0, 3.78, .6, b=.02); box("trim", 2.9, .16, 1.1, 0, 3.63, .55, b=.02)
rail(-1.5, 1.14, 1.5, 1.14, 3.94, .85); rail(-1.5, .05, -1.5, 1.14, 3.94, .85); rail(1.5, .05, 1.5, 1.14, 3.94, .85)
for s in (-1, 1): box("trim", .1, .92, .1, s * 1.5, 3.94, 1.14, b=.01)
lathe("iron", [(.012, .3), (.012, 0), (.06, 0), (.11, -.06), (.09, -.3), (.03, -.36), (0, -.37)][::-1], 0, 3.33, .9, 8)
for i in range(4): box("slate", 3.6 - .0 * i, .05, .36, 0, F0 - .16 - i * .16, PD + .34 + i * .32, b=.012); box("white", 3.5, .15, .04, 0, F0 - .31 - i * .16, PD + .44 + i * .32, b=0)

# Low terraces on both sides of the portico
for s in (-1, 1):
    x1, x2, d = PW / 2 + .15, W / 2, 2.1; c, w = s * (x1 + x2) / 2, x2 - x1
    box("brickDark", w, F0 - .12, d, c, 0, d / 2, b=.01); box("slate", w + .06, .1, d + .1, c, F0 - .12, d / 2, b=.012)
    rail(s * x1, d, s * x2, d, F0 - .02); rail(s * x2, .1, s * x2, d, F0 - .02); newel(s * x2, d, F0 - .02); newel(s * x1, d, F0 - .02)

# Back wing, with a porch on the east side
with at(3.6, 0, -D):
    w, d = 8.4, 9
    for s in (-1, 1):
        with at(s * w / 2, 0, -d / 2, s * pi / 2):
            zs = (-2.6, .4, 3); hs = [(z, y - .06, 1.24, 2.17) for z in zs for y in (LO, HI)]; boards(d, F0, TOP, hs); back(d, F0, TOP)
            for z in zs:
                for y in (LO, HI): sash(z, y)
    with at(0, 0, -d, pi): boards(w, F0, TOP, []); back(w, F0, TOP)
    box("brickDark", w - .1, F0, d, 0, 0, -d / 2, b=.01); around("trim", w, d, CORNICE, 0, TOP - .42, -d / 2)
    slab("roofDark", w + 1, d + 1, .1, d - 7, 1.6, 0, TOP + .42, -d / 2, 99, .01)
    box("brick", 1, 2.6, .75, -1, TOP + 1, -d + 1.5, b=.02)
    with at(w / 2 + 1.3, 0, -d / 2 + .5):
        box("brickDark", 2.6, F0 - .1, d - 2, 0, 0, 0, b=.01); box("slate", 2.7, .1, d - 1.9, 0, F0 - .1, 0, b=.01)
        for z in (-3.3, -1.1, 1.1, 3.3): column(1.1, z, F0, 2.75, .26)
        box("trim", 2.8, .4, d - 1.8, 0, F0 + 2.75, 0, b=.03); rail(1.2, -3.4, 1.2, 3.4, F0 + 3.15); rail(-1.3, 3.4, 1.2, 3.4, F0 + 3.15); newel(1.2, 3.4, F0 + 3.15, .9); newel(1.2, -3.4, F0 + 3.15, .9)
finish("rowan", sys.argv[-1])
