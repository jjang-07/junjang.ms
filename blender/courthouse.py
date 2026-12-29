# Builds the Oxford courthouse.
import os, sys
MATS = ["white", "trim", "copper", "metal", "dark", "iron", "walk", "winA", "winB", "winOff"]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "shapes.py")).read())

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

finish("courthouse", sys.argv[-1])
