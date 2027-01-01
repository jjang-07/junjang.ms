// The Square: courthouse, the street leading to it, lamps, trees and sky.
import { addModel } from "./model.js";
import * as T from "three";
import { Kit, arch, rect, place, random, canvasTexture } from "./kit.js";

export const TOWER = { x: 0, z: 6, clockY: 21.4, top: 27.1 };
export const CAFE_AT = place(13, 0.15, 107.3, -Math.PI / 2);

const r = random(42);

// A window: raised frame, glass, and thin bars.
function win(k, M, w, h, x, y, z, { round = false, glass, trim = M.trim, bars = 2 } = {}) {
  const shape = round ? arch : rect;
  const g = glass || (r() < 0.42 ? M.winA : r() < 0.5 ? M.winB : M.winOff);
  k.extrude(trim, shape(w + 0.34, h + 0.2), 0.12, x, y - 0.1, z);
  k.flat(g, shape(w, h), x, y, z + 0.15);
  k.box(M.dark, 0.06, h - 0.05, 0.05, x, y, z + 0.17);
  for (let i = 1; i <= bars; i++) k.box(M.dark, w, 0.05, 0.04, x, y + ((h - (round ? w / 2 : 0)) * i) / (bars + (round ? 0 : 1)), z + 0.17);
  k.box(trim, w + 0.6, 0.14, 0.3, x, y - 0.2, z + 0.1);
}

function clockFace() {
  return canvasTexture(1024, 1024, (x) => {
    x.fillStyle = "#f6f0e2"; x.fillRect(0, 0, 1024, 1024);
    x.fillStyle = "rgba(90,70,50,.08)";
    for (let i = 0; i < 1024; i += 46) x.fillRect(i, 0, 3, 1024);
    x.translate(512, 512);
    x.fillStyle = "#1b1714";
    for (let i = 0; i < 60; i++) {
      x.save(); x.rotate((i * Math.PI) / 30);
      x.fillRect(-3, -470, i % 5 ? 5 : 11, i % 5 ? 14 : 26); x.restore();
    }
    x.font = "700 128px 'Times New Roman', Times, serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => {
      x.save(); x.rotate((i * Math.PI) / 6); x.translate(0, -372); x.scale(0.78, 1.1); x.fillText(n, 0, 0); x.restore();
    });
  });
}

// With the Blender model loaded, only the working clocks from here are used. Without it, this simpler version is the backup.
function courthouse(kit, M, scene, model) {
  const k = model ? new Kit() : kit;
  if (model) addModel(scene, M, model);
  const W = 44, H = 11.4, D = 20, F = 10;
  k.box(M.white, W, H, D, 0, 0.3, 0);
  k.box(M.walk, W + 0.5, 0.9, D + 0.5, 0, 0, 0);
  // Pilasters and windows across the front
  for (const s of [-1, 1]) {
    for (const x of [7.4, 11.1, 15, 21.6]) k.box(M.white, 0.75, H, 0.35, s * x, 0.3, F + 0.1);
    for (const x of [9.2, 13]) {
      win(k, M, 1.25, 3.5, s * x, 1.5, F, { round: true });
      win(k, M, 1.25, 3.9, s * x, 6.2, F, { round: true });
    }
    for (const x of [17, 19.8]) for (const y of [2, 4.9, 8]) if (y !== 4.9) win(k, M, 1.2, 2.1, s * x, y, F, { bars: 1 });
    k.at(place(s * 22, 0, 0, (s * Math.PI) / 2), () => {
      for (const x of [-7, -2.4, 2.4, 7]) for (const y of [1.6, 6.6]) win(k, M, 1.2, 3, x, y, 0);
    });
  }
  // Cornice with its row of brackets
  k.box(M.trim, W + 1, 0.55, D + 1, 0, H + 0.05, 0);
  k.box(M.trim, W + 1.9, 0.35, D + 1.9, 0, H + 0.6, 0);
  for (let x = -21.6; x <= 21.6; x += 0.9) if (Math.abs(x) > 7.2) k.box(M.trim, 0.2, 0.62, 0.6, x, H - 0.55, F + 0.4);
  for (const s of [-1, 1]) for (let z = -9; z <= 9; z += 0.9) k.box(M.trim, 0.6, 0.62, 0.2, s * 22.4, H - 0.55, z);
  k.frustum(M.metal, W + 1.7, D + 1.7, W - 14, 5, 2.4, 0, H + 0.95, 0);
  for (const x of [-15, 15]) { k.box(M.white, 1.1, 2.4, 1.1, x, 12.6, 4); k.box(M.trim, 1.4, 0.3, 1.4, x, 15, 4); }

  // Portico: arches below, columns above
  const front = rect(13, 5.2);
  for (const x of [-4, 0, 4]) front.holes.push(arch(2.7, 4.2, T.Path, x));
  k.extrude(M.white, front, 0.9, 0, 0.3, 14.1);
  for (const s of [-1, 1]) k.box(M.white, 0.9, 5.2, 4.2, s * 6.05, 0.3, 12);
  k.box(M.trim, 13.8, 0.45, 5.6, 0, 5.4, 12.6);
  for (const x of [-4, 0, 4]) win(k, M, 1.7, 3.4, x, 0.5, F, { round: true, glass: M.winA });
  win(k, M, 2, 4, 0, 6, F, { round: true, glass: M.winA });
  for (const x of [-4, 4]) win(k, M, 1.3, 3.6, x, 6.2, F, { round: true, glass: M.winB });
  for (const x of [-5.9, -2, 2, 5.9]) {
    k.box(M.trim, 1.05, 0.4, 1.05, x, 5.85, 14.4);
    k.cyl(M.trim, 0.34, 0.4, 4.6, x, 6.25, 14.4, 18);
    k.cyl(M.trim, 0.58, 0.36, 0.55, x, 10.8, 14.4, 14);
    k.box(M.trim, 1.15, 0.2, 1.15, x, 11.3, 14.4);
  }
  for (const x of [-3.95, 0, 3.95]) k.flat(M.railDark, rect(3, 1), x, 5.88, 14.5);
  k.box(M.trim, 13.6, 0.65, 5.6, 0, 11.45, 12.4);
  const ped = new T.Shape(); ped.moveTo(-7.3, 0); ped.lineTo(7.3, 0); ped.lineTo(0, 2.6); ped.lineTo(-7.3, 0);
  k.extrude(M.white, ped, 9.4, 0, 12.1, 5.9);
  const a = Math.atan2(2.6, 7.3), L = Math.hypot(2.6, 7.3) + 0.5;
  for (const s of [-1, 1]) {
    k.box(M.trim, L, 0.34, 0.7, s * 3.75, 13.32, 15.35, 0, 0, -s * a);
    k.box(M.metal, L, 0.16, 10, s * 3.75, 13.62, 10.6, 0, 0, -s * a);
  }
  k.box(M.trim, 15.2, 0.3, 0.9, 0, 12, 15.3);
  for (let i = 0; i < 3; i++) k.box(M.walk, 9 - i, 0.16, 2.2 - i * 0.6, 0, 0.16 * i, 16.2 - i * 0.2);

  // Clock tower
  const { x: tx, z: tz, clockY } = TOWER;
  k.frustum(M.copper, 9.4, 9.4, 7, 7, 3, tx, 12.6, tz);
  k.box(M.trim, 7.6, 0.35, 7.6, tx, 15.5, tz);
  k.box(M.white, 5.5, 5.7, 5.5, tx, 15.8, tz);
  const metalRound = (geo, m) => k.add(M.copper, geo, m);
  const face = new T.MeshStandardMaterial({ map: clockFace(), roughness: 0.7, emissive: 0xffdca4, emissiveIntensity: 0.42 });
  const hands = [];
  for (let i = 0; i < 4; i++) {
    const turn = (i * Math.PI) / 2;
    k.at(place(tx, 0, tz, turn), () => {
      const f = 2.75;
      for (const x of [-2.45, 0, 2.45]) {
        const w = x ? 0.8 : 0.6;
        k.box(M.trim, w, 3.1, 0.3, x, 15.8, f + 0.08);
        k.box(M.trim, w + 0.28, 0.32, 0.55, x, 18.9, f + 0.1);
      }
      for (const x of [-1.18, 1.18]) {
        k.extrude(M.trim, arch(1.75, 4.15), 0.12, x, 15.95, f);
        k.flat(M.dark, arch(1.35, 3.85), x, 16.05, f + 0.13);
        for (let y = 0; y < 3.7; y += 0.2) {
          const over = Math.max(0, y - 3.17), w = 2 * Math.sqrt(Math.max(0.01, 0.675 ** 2 - over ** 2));
          k.box(M.trim, w - 0.04, 0.07, 0.12, x, 16.08 + y, f + 0.17, 0.5);
        }
      }
      // Arched hood over the clock
      const half = new T.Shape(); half.absarc(0, 0, 2.3, 0, Math.PI, false);
      k.extrude(M.white, half, 0.3, 0, clockY, f - 0.25, 26);
      const hood = new T.Shape(); hood.absarc(0, 0, 2.62, 0, Math.PI, false); hood.absarc(0, 0, 2.12, Math.PI, 0, true);
      k.extrude(M.trim, hood, 0.62, 0, clockY, f - 0.05, 26);
      for (const x of [-2.72, 2.72]) k.box(M.trim, 0.95, 0.42, 0.75, x, clockY - 0.36, f + 0.18);
      metalRound(new T.CylinderGeometry(2.55, 2.55, 2.9, 26, 1, false, 0, Math.PI), new T.Matrix4().makeRotationFromEuler(new T.Euler(Math.PI / 2, 0, Math.PI / 2, "ZXY")).setPosition(0, clockY, 1.35));
    });
    const g = new T.Group();
    g.position.set(tx, clockY, tz); g.rotation.y = turn;
    const dial = new T.Mesh(new T.CircleGeometry(1.62, 48), face); dial.position.z = 2.86;
    const ring = new T.Mesh(new T.TorusGeometry(1.66, 0.1, 10, 56), M.iron); ring.position.z = 2.88;
    const hand = (len, w, z) => {
      const s = new T.Shape(); s.moveTo(-w * 0.5, -0.32); s.lineTo(w * 0.5, -0.32); s.lineTo(w, len * 0.62); s.lineTo(0, len); s.lineTo(-w, len * 0.62); s.lineTo(-w * 0.5, -0.32);
      const m = new T.Mesh(new T.ShapeGeometry(s), M.iron); m.position.z = z; g.add(m); return m;
    };
    const hour = hand(0.92, 0.085, 2.92), min = hand(1.4, 0.06, 2.95);
    const pin = new T.Mesh(new T.CircleGeometry(0.11, 20), M.iron); pin.position.z = 2.97;
    g.add(dial, ring, pin); scene.add(g);
    hands.push({ hour, min });
  }
  metalRound(new T.SphereGeometry(2.5, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), place(tx, 22.5, tz));
  k.cyl(M.copper, 2.5, 2.5, 0.8, tx, 21.8, tz, 28);
  k.cyl(M.copper, 0.8, 0.85, 0.85, tx, 24.75, tz, 20);
  k.cyl(M.copper, 0.5, 0.85, 0.75, tx, 25.6, tz, 20);
  metalRound(new T.SphereGeometry(0.5, 18, 10), new T.Matrix4().makeScale(1, 1.3, 1).setPosition(tx, 26.4, tz));
  return hands;
}

// One storefront building. Front is at z = 0, facing +z.
function building(k, M, { w, h = 8.6, d = 16, wall = M.brick, trim = M.trim, gallery, curved, awning, round, floors = 2, step = 2.9 }) {
  k.box(wall, w, h, d, 0, 0, -d / 2); roof(k, M, w, h, d);
  k.box(trim, w + 0.3, 0.32, 0.6, 0, h - 0.3, 0.1);
  k.box(wall, w, 0.7, 0.5, 0, h, -0.2);
  k.box(trim, w + 0.2, 0.16, 0.7, 0, h + 0.7, -0.2);
  for (let x = -w / 2 + 0.4; x < w / 2; x += 0.75) k.box(trim, 0.16, 0.34, 0.34, x, h - 0.62, 0.1);
  const n = Math.max(2, Math.round(w / step)), g = w / n, fh = (h - 4.1) / (floors - 1);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + g * (i + 0.5), door = i === (n >> 1);
    k.box(M.dark, g - 0.5, 3.1, 0.16, x, 0.15, 0.03);
    k.flat(r() < 0.72 ? M.winA : M.winB, rect(g - 0.8, door ? 2.7 : 2.05), x, door ? 0.35 : 0.95, 0.13);
    k.box(M.dark, 0.07, 2.9, 0.06, x, 0.3, 0.15);
    k.box(M.dark, g - 0.6, 0.08, 0.06, x, 2.55, 0.15);
    for (let f = 1; f < floors; f++) win(k, M, 1.05, Math.min(2.3, fh - 1.2), x, 4.1 + fh * (f - 1) + 0.75, 0, { round, trim });
    if (curved) for (let f = 1; f < floors; f++) {
      const y = 4.1 + fh * (f - 1) + 0.25;
      if (i % 2) continue;
      const bx = Math.min(x + g / 2, w / 2 - g);
      const m = new T.Matrix4().makeScale(1, 1, 0.55).setPosition(bx, y, 0);
      k.add(M.iron, new T.CylinderGeometry(g * 0.9, g * 0.9, 0.16, 22, 1, false, -Math.PI / 2, Math.PI), m);
      const rg = new T.CylinderGeometry(g * 0.88, g * 0.88, 1, 22, 1, true, -Math.PI / 2, Math.PI);
      const uv = rg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, uv.getX(q) * g * 2.3);
      k.add(M.railDark, rg, new T.Matrix4().makeScale(1, 1, 0.55).setPosition(bx, y + 0.58, 0));
    }
  }
  if (gallery) {
    const P = 2.8, white = gallery === "white", rail = white ? M.railWhite : M.railDark;
    k.box(M.trim, w, 0.28, P, 0, 3.75, P / 2);
    k.box(M.metal, w + 0.3, 0.14, P + 0.5, 0, 7.05, P / 2 + 0.05, 0.09);
    const posts = Math.max(3, Math.round(w / 3) + 1);
    for (let i = 0; i < posts; i++) k.box(white ? M.trim : M.post, 0.2, 7, 0.2, -w / 2 + 0.15 + ((w - 0.3) * i) / (posts - 1), 0, P - 0.12);
    k.flat(rail, rect(w, 1), 0, 4.03, P - 0.1);
    for (const s of [-1, 1]) k.at(place((s * w) / 2, 0, P / 2, Math.PI / 2), () => k.flat(rail, rect(P, 1), 0, 4.03, 0));
  } else if (awning) k.box(awning, w - 0.4, 0.1, 1.9, 0, 3.35, 0.9, 0.32);
}

// Flat roof with raised edges and air-conditioning units, seen in the opening from above.
function roof(k, M, w, h, d) {
  k.box(r() < 0.65 ? M.roof : M.roofDark, w - 0.5, 0.08, d - 0.5, 0, h, -d / 2);
  for (const s of [-1, 1]) k.box(M.trim, 0.25, 0.55, d, s * (w / 2 - 0.08), h, -d / 2);
  k.box(M.trim, w + 0.09, 0.55, 0.25, 0, h, -d + 0.08);
  for (let i = 0; i < w / 7; i++) { const x = (r() - 0.5) * (w - 4), z = -4 - r() * (d - 7); k.box(M.post, 1.3 + r(), 0.9, 1.3, x, h + 0.08, z); k.cyl(M.dark, 0.4, 0.4, 0.05, x, h + 0.98, z, 14); }
}

// A parked car, nose toward +x: body and cabin cut from side outlines with softened edges.
function car(k, M, x, z, ry) {
  const suv = r() < 0.5, truck = !suv && r() < 0.35, L = suv ? 4.6 : truck ? 5.3 : 4.5, H = suv ? 1.68 : truck ? 1.75 : 1.42, belt = suv || truck ? 1.02 : 0.88, a = L / 2;
  const paint = M.paintwork[(r() * M.paintwork.length) | 0];
  const solid = (mat, pts, wide, bevel) => {
    const s = new T.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p);
    k.add(mat, new T.ExtrudeGeometry(s, { depth: wide - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 }), new T.Matrix4().makeTranslation(0, 0, -wide / 2 + bevel));
  };
  k.at(place(x, 0, z, ry), () => {
    const w = a - 0.86, R = 0.37, dip = (c) => [[c + R, 0.32], [c + R, 0.72, c, 0.74], [c - R, 0.72, c - R, 0.32]];
    solid(paint, [[a - 0.12, 0.3], ...dip(w), ...dip(-w), [-a + 0.1, 0.3], [-a - 0.02, 0.5, -a + 0.04, belt - 0.06], [-a + 0.08, belt, -a + 0.3, belt], [a * 0.3, belt], [a - 0.35, belt - 0.1, a - 0.08, belt - 0.24], [a + 0.02, 0.5, a - 0.12, 0.3]], 1.8, 0.09);
    const back = truck ? -0.35 : suv ? -a + 0.18 : -a + 0.75, roofBack = truck ? -0.2 : suv ? -a + 0.42 : -0.95;
    solid(M.glassCar, [[back, belt - 0.03], [a * 0.42, belt - 0.03], [0.42, H - 0.07], [0.3, H - 0.03, 0.1, H - 0.03], [roofBack, H - 0.04]], 1.56, 0.07);
    solid(paint, [[0.36, H - 0.06], [0.2, H, 0, H], [roofBack + 0.1, H], [roofBack - 0.06, H, roofBack - 0.08, H - 0.07]], 1.46, 0.035);
    for (const s of [-1, 1]) {
      for (const c of [-w, w]) {
        const turn = new T.Matrix4().makeRotationX(Math.PI / 2);
        k.add(M.tire, new T.CylinderGeometry(0.335, 0.335, 0.22, 24), turn.clone().setPosition(c, 0.335, s * 0.8));
        k.add(M.rim, new T.CylinderGeometry(0.215, 0.215, 0.23, 10), turn.clone().setPosition(c, 0.335, s * 0.802));
      }
      k.box(M.head, 0.1, 0.13, 0.36, a - 0.1, belt - 0.33, s * 0.64); k.box(M.tail, 0.08, 0.17, 0.3, -a + 0.02, belt - 0.27, s * 0.68);
      k.box(paint, 0.16, 0.12, 0.2, a * 0.33, belt + 0.02, s * 0.96);
      k.box(paint, 0.05, H - belt - 0.05, 0.05, -0.35, belt - 0.02, s * 0.76);
    }
    k.box(M.dark, 0.06, 0.16, 1.1, a - 0.03, 0.42, 0); k.box(M.dark, L - 1, 0.16, 1.5, 0, 0.2, 0);
  });
}

function bookstore(k, M) {
  roof(k, M, 11, 9.8, 16);
  const w = 11, red = M.red, c = M.cream;
  k.box(red, w, 9.8, 16, 0, 0, -8);
  for (const x of [-3.4, 0, 3.4]) {
    k.box(red, 0.5, 9, 0.25, x + 1.7, 0.2, 0.08);
    win(k, M, 1.3, 3.5, x, 5, 0, { trim: c, glass: M.winA, bars: 3 });
    k.extrude(c, arch(2.3, 1.15), 0.5, x, 8.35, 0);
  }
  k.box(red, 0.5, 9, 0.25, -5.2, 0.2, 0.08);
  k.extrude(c, arch(2.7, 3.9), 0.2, -3.4, 0.1, 0); k.flat(M.winA, arch(2.1, 3.5), -3.4, 0.15, 0.22);
  k.box(c, 6.3, 3.3, 0.2, 1.75, 0.5, 0.05); k.flat(M.winA, rect(5.9, 2.9), 1.75, 0.7, 0.17);
  for (const x of [-0.2, 1.75, 3.7]) k.box(c, 0.1, 2.9, 0.08, x, 0.7, 0.2);
  k.box(c, 5.9, 0.1, 0.08, 1.75, 2.9, 0.2);
  k.box(c, w + 0.6, 0.5, 0.9, 0, 9.7, 0.2); k.box(c, w + 1, 0.2, 1.2, 0, 10.2, 0.2);
  for (let x = -5.2; x <= 5.3; x += 0.87) k.box(c, 0.24, 0.6, 0.5, x, 9.15, 0.2);
  const p = new T.Shape(); p.moveTo(-2.6, 0); p.lineTo(2.6, 0); p.lineTo(2.6, 0.6); p.lineTo(0, 1.7); p.lineTo(-2.6, 0.6); p.lineTo(-2.6, 0);
  k.extrude(c, p, 0.5, 0, 10.4, -0.2); k.cyl(c, 0.05, 0.3, 0.7, 0, 12, 0, 10); k.add(c, new T.SphereGeometry(0.28, 12, 8), place(0, 12.9, 0));
  const sign = new T.MeshStandardMaterial({ roughness: 0.7, map: canvasTexture(1024, 288, (x) => {
    x.fillStyle = "#e9dfc6"; x.fillRect(0, 0, 1024, 288); x.strokeStyle = "#2c5d72"; x.lineWidth = 12; x.strokeRect(16, 16, 992, 256);
    x.fillStyle = "#2c5d72"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 104px 'Hanken Grotesk', Arial, sans-serif";
    x.fillText("SQUARE", 512, 92); x.fillText("BOOKS", 512, 204);
  }) });
  k.box(c, 3.9, 1.15, 0.12, 1.75, 3.95, 0.12);
  k.add(sign, new T.PlaneGeometry(3.7, 1.02), place(1.75, 4.53, 0.26));
}

// Lettering on the real shops' doors and windows, set in this site's own type
function shopSigns(scene) {
  const face = "'Hanken Grotesk', Arial, sans-serif";
  const sign = (z0, x, y, z, w, h, draw, { solid, ry = 0 } = {}) => {
    const mat = new T.MeshStandardMaterial({ roughness: 0.6, transparent: !solid, depthWrite: !!solid, emissive: solid ? 0 : 0x9a8f80, map: canvasTexture(512, Math.round((512 * h) / w), (c, W, H) => { c.textAlign = "center"; c.textBaseline = "middle"; draw(c, W, H); }) });
    if (!solid) mat.emissiveMap = mat.map;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.applyMatrix4(place(x, y, z, ry).premultiply(place(13, 0.15, z0, -Math.PI / 2))); scene.add(m);
  };
  const words = (rows, color = "#f3ead8", back) => (c, W, H) => {
    if (back) { c.fillStyle = back; c.fillRect(0, 0, W, H); }
    c.fillStyle = color; rows.forEach(([s, size, at, italic]) => { c.font = `${italic ? "italic " : ""}700 ${size}px ${face}`; c.fillText(s, W / 2, H * at); });
  };
  sign(88.7, -1.75, 1.75, -0.12, 0.7, 0.4, (c, W, H) => { c.strokeStyle = "#f3ead8"; c.lineWidth = 8; c.beginPath(); c.roundRect(24, 40, W - 48, H - 80, 60); c.stroke(); words([["LULU’S", 104, 0.52]])(c, W, H); });
  sign(88.7, 1.75, 1.75, -0.12, 0.7, 0.4, words([["Indigo’s", 122, 0.42, true], ["CLOTHING", 44, 0.76]]));
  sign(125.3, -1.75, 1.75, -0.12, 0.7, 0.3, words([["MINA", 130, 0.5]]));
  sign(77, -1.1, 1.65, -0.08, 0.7, 0.3, words([["STYLE", 74, 0.32], ["ASSEMBLY", 74, 0.7]]));
  for (const ry of [0, Math.PI]) sign(88.7, 0.75, 3.15, 0.55, 0.62, 0.55, words([["Indigo’s", 112, 0.5, true]], "#4b3f78", "#ece7dc"), { solid: true, ry: Math.PI / 2 + ry });
}

let leaves;
// A leafy oak, grown branch by branch, with sprays of leaves on the outer twigs.
export function tree(k, M, x, z, size, seed) {
  leaves ||= new T.MeshStandardMaterial({ roughness: 0.75, alphaTest: 0.4, alphaToCoverage: true, side: T.DoubleSide, emissive: 0x39420f, emissiveIntensity: 0.35, map: canvasTexture(256, 256, (c) => {
    const n = random(3);
    for (let i = 0; i < 95; i++) {
      const a = n() * 6.28, d = Math.sqrt(n()) * 105, v = 0.65 + n() * 0.6;
      c.save(); c.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); c.rotate(n() * 6.28);
      c.fillStyle = `rgb(${88 * v | 0},${104 * v | 0},${44 * v | 0})`; c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(0, -10, 15, 0); c.quadraticCurveTo(0, 10, -14, 0); c.fill(); c.restore();
    }
  }) });
  const heart = new T.Vector3(x, size * 2.4, z), out = new T.Vector3();
  const q = random(seed), up = new T.Vector3(0, 1, 0);
  const grow = (p, dir, len, rad, depth) => {
    const end = p.clone().addScaledVector(dir, len);
    const m = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up, dir)).setPosition(p.clone().lerp(end, 0.5));
    k.add(M.bark, new T.CylinderGeometry(rad * 0.68, rad, len * 1.04, depth > 4 ? 9 : depth > 2 ? 5 : 3, 1, true), m);
    if (depth < 3) for (let i = 0; i < 2; i++) {
      const g = new T.PlaneGeometry(0.95 + q() * 0.5, 0.95 + q() * 0.5);
      const m2 = new T.Matrix4().makeRotationFromEuler(new T.Euler(q() * 6, q() * 6, q() * 6)).setPosition(end.x + (q() - 0.5) * 0.7, end.y + (q() - 0.5) * 0.6, end.z + (q() - 0.5) * 0.7);
      g.applyMatrix4(m2); out.copy(end).sub(heart); out.y += size * 0.5; out.normalize(); // light the crown as one round shape
      for (let v = 0; v < 4; v++) g.attributes.normal.setXYZ(v, out.x, out.y, out.z);
      k.add(leaves, g);
    }
    if (!depth) return;
    const n = depth > 4 ? 3 : 2 + (q() < 0.45);
    for (let i = 0; i < n; i++) {
      const spin = q() * 6.28, tilt = 0.3 + q() * 0.5;
      const d = new T.Vector3(Math.cos(spin) * Math.sin(tilt), Math.cos(tilt), Math.sin(spin) * Math.sin(tilt)).applyQuaternion(new T.Quaternion().setFromUnitVectors(up, dir));
      d.y += 0.12; d.normalize();
      grow(end, d, len * (0.68 + q() * 0.18), rad * 0.62, depth - 1);
    }
  };
  grow(new T.Vector3(x, 0, z), new T.Vector3(0.05, 1, 0).normalize(), size, size * 0.1, 7);
}

// Where the sun sits in the sky: low, just left of the courthouse as you look up the street.
export const SUN = new T.Vector3(-0.3, 0.105, -0.948).normalize();

// Sunset sky. Near the sun: gold, then orange. Opposite it: the blue-gray shadow of the Earth with a pink band on top.
// Clouds are lit from below on the side that faces the sun. `disc` draws the sun itself (left out of reflections).
export function sky(scene, disc = true) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN }, disc: { value: disc ? 1 : 0 } },
    vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }", // turns with the camera but never gets closer
    fragmentShader: `varying vec3 d; uniform vec3 sun; uniform float disc;
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.1;a*=.5;}return s;}
      float streaks(vec2 p){ vec2 q=vec2(fbm(p*.9+3.),fbm(p+11.)); return fbm(p*vec2(.55,1.9)+q*1.5); }
      void main(){
        vec3 v=normalize(d); float y=max(v.y,0.), near=max(dot(v,sun),0.);
        float w=dot(normalize(v.xz+1e-4),normalize(sun.xz))*.5+.5, w2=w*w*w;
        vec3 c=mix(vec3(.25,.25,.38),vec3(1.75,.46,.1),w2);                                   // horizon
        c=mix(c,mix(vec3(.62,.33,.42),vec3(1.3,.46,.17),w2),smoothstep(.0,.09,y));
        c=mix(c,mix(vec3(.42,.32,.5),vec3(.8,.38,.34),w2),smoothstep(.07,.22,y));
        c=mix(c,mix(vec3(.2,.23,.44),vec3(.36,.32,.52),w),smoothstep(.18,.45,y));
        c=mix(c,vec3(.07,.12,.31),smoothstep(.4,.95,y));
        c+=vec3(2.,.85,.28)*pow(near,22.)*.22+vec3(3.,1.3,.4)*pow(near,220.)*.6;              // glow in the haze around the sun
        vec2 p=v.xz/(y+.16)*.75, s2=normalize(sun.xz);
        float k=streaks(p), ahead=streaks(p+s2*.22), m=smoothstep(.43,.63,k)*smoothstep(.015,.12,y)*(1.-smoothstep(.75,1.,y)*.6);
        float face=clamp(.5+(k-ahead)*3.2,0.,1.), thick=smoothstep(.55,.82,k);
        vec3 lit=mix(vec3(.95,.38,.36),vec3(2.5,1.05,.42),w2)*(1.+pow(near,10.)*1.2), dark=mix(vec3(.2,.18,.31),vec3(.5,.27,.3),w2);
        c=mix(c,mix(dark,lit,face*(1.-thick*.6)),m*.88);
        float edge=smoothstep(.99979,.99987,dot(v,sun)); c=mix(c,vec3(8.5,4.,1.15),edge*disc*(1.-m*.75));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new T.Mesh(new T.SphereGeometry(400, 48, 32), mat); dome.frustumCulled = false; scene.add(dome);
}

// Four painted trees for woods that are always seen from far away.
export function woodCards() {
  const card = (seed, leafy, tint) => {
    const mat = new T.MeshStandardMaterial({ roughness: 1, alphaTest: 0.35, alphaToCoverage: true, side: T.DoubleSide, map: canvasTexture(512, 512, (x) => {
      const q = random(seed), tips = [];
      x.lineCap = "round";
      const grow = (X, Y, a, len, w, n) => {
        const X2 = X + Math.cos(a) * len, Y2 = Y + Math.sin(a) * len;
        x.strokeStyle = `rgb(${tint.map((c) => c * (0.55 + q() * 0.2) | 0).join()})`; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.stroke();
        if (!n) return; tips.push([X2, Y2]);
        for (let i = 0; i < (n > 5 ? 3 : 2 + (q() < 0.55)); i++) grow(X2, Y2, a + (q() - 0.5) * 1.5, len * (0.66 + q() * 0.2), Math.max(1.3, w * 0.62), n - 1);
      };
      grow(256, 512, -Math.PI / 2, 108, 17, 7);
      for (const [X, Y] of tips) for (let i = 0; i < leafy; i++) {
        const a = q() * 6.28, R3 = q() * 26, up = 1 - Y / 512, v = 0.55 + q() * 0.5 + up * 0.35;
        x.fillStyle = `rgb(${tint.map((c) => c * v | 0).join()})`; x.beginPath(); x.ellipse(X + Math.cos(a) * R3, Y + Math.sin(a) * R3, 2.2 + q() * 3, 1.6 + q() * 2, a, 0, 6.3); x.fill();
      }
    }) });
    mat.userData.noShadow = true;
    return mat;
  };
  return [card(5, 9, [84, 98, 50]), card(18, 8, [96, 104, 52]), card(31, 7, [112, 104, 50]), card(44, 12, [66, 84, 46])];
}

// Small things that make a street feel used: benches, planters, tables outside, a flag.
function streetLife(k, M, shrub) {
  const y = 0.15;
  for (const [s, z] of [[-1, 43.6], [1, 52.2]]) {
    k.at(place(s * 10.9, y, z, (-s * Math.PI) / 2), () => {
      for (let i = 0; i < 4; i++) k.box(M.wood, 1.7, 0.04, 0.09, 0, 0.44, -0.17 + i * 0.12);
      for (let i = 0; i < 3; i++) k.box(M.wood, 1.7, 0.09, 0.035, 0, 0.56 + i * 0.13, -0.25 - i * 0.025);
      for (const e of [-0.72, 0.72]) { k.box(M.iron, 0.05, 0.44, 0.05, e, 0, 0.17); k.box(M.iron, 0.05, 0.95, 0.05, e, 0, -0.24); k.box(M.iron, 0.05, 0.05, 0.46, e, 0.62, -0.02); }
    });
    k.cyl(M.dark, 0.25, 0.22, 0.85, s * 10.6, y, z + 1.7, 16); k.cyl(M.iron, 0.28, 0.28, 0.06, s * 10.6, y + 0.85, z + 1.7, 16);
  }
  for (const [s, z] of [[-1, 40.6], [-1, 46.2], [1, 62.6], [1, 96.4], [1, 113.9]]) {
    k.box(M.trim, 1.1, 0.5, 0.55, s * 10.5, y, z); k.box(M.trim, 1.2, 0.07, 0.65, s * 10.5, y + 0.48, z);
    shrub(s * 10.5 - 0.22, y + 0.46, z, 0.26, 130); shrub(s * 10.5 + 0.24, y + 0.46, z, 0.24, 130);
  }
  // Supper outside, under the first gallery on the right
  const chair = (x, z, ry) => k.at(place(x, y, z, ry), () => {
    k.cyl(M.iron, 0.2, 0.2, 0.03, 0, 0.45, 0, 18);
    for (const a of [-0.14, 0.14]) { k.box(M.iron, 0.025, 0.45, 0.025, a, 0, 0.14); k.box(M.iron, 0.025, 0.88, 0.025, a, 0, -0.16); }
    for (const h of [0.62, 0.72, 0.82]) k.box(M.iron, 0.32, 0.035, 0.02, 0, h, -0.16);
  });
  for (const z of [38, 41, 43.9, 46.8, 49]) {
    const x = 11.5;
    k.cyl(M.iron, 0.25, 0.28, 0.03, x, y, z, 20); k.cyl(M.iron, 0.03, 0.03, 0.7, x, y, z, 10); k.cyl(M.cream, 0.4, 0.4, 0.035, x, y + 0.7, z, 32);
    chair(x, z - 0.72, 0); chair(x, z + 0.72, Math.PI);
    for (const e of [-0.2, 0.2]) { k.cyl(M.white, 0.13, 0.09, 0.018, x, y + 0.737, z + e, 24); k.cyl(M.glassCar, 0.03, 0.025, 0.11, x + 0.2, y + 0.737, z + e * 0.7, 12); }
    k.cyl(M.bulb, 0.025, 0.025, 0.07, x - 0.14, y + 0.74, z, 10);
  }
  for (let run = 0; run < 4; run++) for (let i = 0; i < 9; i++) {
    const t = i / 8, z = 36.6 + run * 3.25 + t * 3.25, h = y + 3.2 - Math.sin(t * Math.PI) * 0.32;
    k.add(M.bulb, new T.SphereGeometry(0.042, 8, 6), place(10.75, h, z)); k.box(M.dark, 0.012, 0.012, 0.42, 10.75, h + 0.05, z);
  }
  // Flag in front of the courthouse
  k.cyl(M.post, 0.045, 0.07, 10, 5.4, 0.2, 18.4, 12); k.add(M.trim, new T.SphereGeometry(0.1, 12, 8), place(5.4, 10.25, 18.4));
  const cloth = new T.PlaneGeometry(2.4, 1.26, 24, 6), q = cloth.attributes.position;
  for (let i = 0; i < q.count; i++) { const t = q.getX(i) / 2.4 + 0.5; q.setZ(i, Math.sin(t * 7) * 0.13 * t); q.setY(i, q.getY(i) - t * t * 0.35); }
  cloth.computeVertexNormals();
  k.add(new T.MeshStandardMaterial({ roughness: 0.9, side: T.DoubleSide, map: canvasTexture(760, 400, (x) => {
    for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? "#e8e2d8" : "#8e2430"; x.fillRect(0, (i * 400) / 13, 760, 400 / 13 + 1); }
    x.fillStyle = "#27304f"; x.fillRect(0, 0, 304, (400 * 7) / 13); x.fillStyle = "#e8e2d8"; x.font = "26px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
    for (let a = 0; a < 9; a++) for (let b = 0; b < (a % 2 ? 5 : 6); b++) x.fillText("★", 25 + b * 50 + (a % 2 ? 25 : 0), 23 + a * 21.5);
  }) }), cloth, place(6.65, 9.4, 18.4));
}

export function buildTown(scene, M, model, street) {
  const k = new Kit();
  sky(scene);
  const hands = courthouse(k, M, scene, model);

  // Ground, lawn, streets
  k.box(M.field, 900, 0.2, 900, 0, -0.32, 30);
  k.box(M.asphalt, 176, 0.2, 222, 0, -0.2, 53);
  const lawn = new T.Shape(), X = 29, Z = 24.5, R = 17;
  lawn.moveTo(-X + R, -Z); lawn.lineTo(X - R, -Z); lawn.quadraticCurveTo(X, -Z, X, -Z + R); lawn.lineTo(X, Z - R); lawn.quadraticCurveTo(X, Z, X - R, Z); lawn.lineTo(-X + R, Z); lawn.quadraticCurveTo(-X, Z, -X, Z - R); lawn.lineTo(-X, -Z + R); lawn.quadraticCurveTo(-X, -Z, -X + R, -Z);
  const lay = (mat, s, y, depth) => k.add(mat, new T.ExtrudeGeometry(lawn, { depth, bevelEnabled: false }), new T.Matrix4().makeScale(s, 1, s).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)).setPosition(0, y, 2));
  lay(M.walk, 1.05, 0, 0.18); lay(M.lawn, 1, 0.1, 0.12);
  k.box(M.walk, 6, 0.06, 7.5, 0, 0.2, 19);
  const MONROE = [64, 72]; // the cross street, as on the real North Lamar
  const block = (z) => z < MONROE[0] - 1 || z > MONROE[1] + 1;
  for (const s of [-1, 1]) {
    k.box(M.walk, 6, 0.15, 28, s * 13, 0, 50);
    k.box(M.walk, 6, 0.15, 62, s * 13, 0, 103);
    for (const [len, z] of [[26, 49], [58, 104]]) k.box(M.yellow, 0.13, 0.012, len, s * 0.17, 0, z);
    for (let z = 41; z < 134; z += 3.1) if (block(z)) k.box(M.paint, 4.6, 0.012, 0.1, s * 7.7, 0, z, 0, s * 0.5);
  }
  for (const z of [33.5, 62.6, 73.4]) for (let x = -9; x < 9.5; x += 1.3) k.box(M.paint, 0.62, 0.014, 2.6, x, 0, z);
  k.cyl(M.iron, 0.04, 0.05, 3.1, -9.6, 0, 64.6, 8);
  k.box(M.dark, 1.5, 0.3, 0.03, -9.6, 3, 64.6);
  k.add(new T.MeshStandardMaterial({ map: canvasTexture(512, 96, (x) => {
    x.fillStyle = "#1f6b45"; x.fillRect(0, 0, 512, 96); x.fillStyle = "#f4f1e6"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "600 62px 'Hanken Grotesk', Arial"; x.fillText("Monroe Ave", 256, 51);
  }), roughness: 0.6 }), new T.PlaneGeometry(1.5, 0.28), place(-9.6, 3.15, 64.63));

  // Main street. The café sits in the gap on the right.
  const row = (side, list) => {
    let z = 36;
    for (const o of list) {
      if (!o.gap) k.at(place(side * 13, 0.15, z + o.w / 2, (-side * Math.PI) / 2), () => (o.books ? bookstore(k, M) : building(k, M, o)));
      z += o.w;
    }
  };
  // Square Books really sits across the courthouse lawn. It's brought around the corner so the walk passes it.
  row(-1, [{ w: 11, books: true }]);
  if (street) addModel(scene, M, street); // the real block, built in Blender from Street View
  else {
    row(-1, [{ w: 11, gap: true }, { w: 17, wall: M.brick, gallery: "white" }, { w: 11, gap: true }, { w: 34, wall: M.brick, gallery: "white" }]);
    const three = { w: 12.6, h: 12, floors: 3, curved: true };
    row(1, [{ w: 18, wall: M.cream, h: 11, floors: 3, gallery: "white" }, { w: 10, h: 12.2, floors: 3, curved: true, round: true }, { w: 8, gap: true }, { w: 10, wall: M.white, h: 7.7, gallery: "white" }, { w: 0.4, gap: true }, three, { w: 24, gap: true }, three]);
  }
  // Lawn in front of the county building
  k.box(M.lawn, 3, 0.17, 34, -17.5, 0, 92);
  if (street) shopSigns(scene);

  // Parked cars, nose-in like the real Square. The café's own spots stay empty for the camera.
  for (const s of [-1, 1]) for (let z = 42.5; z < 132; z += 3.1) {
    if (!block(z - 2) || !block(z + 2) || r() < 0.3 || (s > 0 && ((z > 90 && z < 121) || z < 57)) || (s < 0 && z > 102 && z < 116)) continue;
    car(k, M, s * 7.5, z, s > 0 ? 0.5 : Math.PI - 0.5);
  }
  for (const s of [-1, 1]) for (let z = -22; z < 20; z += 3.2) if (r() < 0.7) car(k, M, s * 41.5, z, s > 0 ? 0 : Math.PI);
  for (let x = -24; x < 26; x += 3.2) if (r() < 0.65) car(k, M, x, -34, Math.PI / 2);
  // The blocks behind Main Street
  for (const s of [-1, 1]) for (let z = 58; z < 132; z += 21) {
    k.at(place(s * 56, 0, z, (s * Math.PI) / 2), () => building(k, M, { w: 15 + r() * 4, d: 20, h: 6 + r() * 3.5, wall: [M.brick, M.brickDark, M.cream, M.white][(r() * 4) | 0], awning: M.slate }));
    for (let i = 0; i < 4; i++) if (r() < 0.7) car(k, M, s * 33, z - 6 + i * 3, 0);
  }

  // Buildings around the other sides of the Square
  const ring = (x, z, ry, o) => k.at(place(x, 0, z, ry), () => building(k, M, o));
  for (const s of [-1, 1]) {
    ring(s * 47, -14, (-s * Math.PI) / 2, { w: 22, wall: s > 0 ? M.brick : M.white, gallery: "white" });
    ring(s * 47, 9, (-s * Math.PI) / 2, { w: 22, wall: s > 0 ? M.cream : M.brickDark, awning: M.slate, round: true });
    ring(s * 36, 36, Math.PI, { w: 20, wall: s > 0 ? M.brickDark : M.brick, gallery: "white" });
    ring(s * 15, -40, 0, { w: 26, wall: s > 0 ? M.brick : M.cream, h: 9 });
  }

  // Trees and shrubs
  tree(k, M, 13.5, 18.5, 3.5, 77); tree(k, M, -15, 18, 4, 1234); tree(k, M, 25, 13, 3.6, 991); tree(k, M, -27, 6, 3.4, 556);
  const leaf = new T.PlaneGeometry(0.085, 0.13), mover = new T.Matrix4(), turn = new T.Quaternion(), dirn = new T.Vector3();
  const shrub = (x, y, z, b, n = 420) => {
    k.add(M.dark, new T.IcosahedronGeometry(b * 0.8, 2), new T.Matrix4().makeScale(1.25, 0.95, 1).setPosition(x, y + b * 0.5, z));
    for (let j = 0; j < n; j++) {
      const t = r() * 6.283, c = r() * 1.7 - 0.7, q = Math.sqrt(Math.max(0, 1 - c * c)), R3 = b * (0.8 + r() * 0.24);
      dirn.set(Math.cos(t) * q, c, Math.sin(t) * q);
      turn.setFromEuler(new T.Euler(r() * 6, r() * 6, r() * 6));
      mover.makeRotationFromQuaternion(turn).setPosition(x + dirn.x * R3 * 1.25, y + b * 0.5 + dirn.y * R3 * 0.95, z + dirn.z * R3);
      k.add(M.bush, leaf, mover);
    }
  };
  for (let i = 0; i < 26; i++) shrub((i % 2 ? 1 : -1) * (8 + r() * 14), 0.35, 11.8 + r() * 1.3, 0.5 + r() * 0.5);
  streetLife(k, M, shrub);
  // The planted beds and small trees along North Lamar, and hedges by the county building
  for (const [z, len] of [[74.4, 2.6], [117.6, 3.6]]) {
    k.box(M.walk, 3.4, 0.16, len, 8.1, 0, z); k.box(M.bark, 3.1, 0.17, len - 0.3, 8.1, 0, z);
    for (let i = 0; i < 7; i++) shrub(6.9 + (i % 4) * 0.8, 0.12, z + (i < 4 ? -0.6 : 0.6), 0.26 + r() * 0.12, 170);
  }
  tree(k, M, 8.3, 74.4, 1.5, 313); tree(k, M, -14.5, 113, 1.9, 818);
  for (let i = 0; i < 16; i++) if (Math.abs(i - 7.5) > 1.6) shrub(-17, 0.15, 76.5 + i * 2.06, 0.4, 230);
  // Woods beyond the rooftops: painted trees on flat cards, always seen from far away
  const kinds = woodCards();
  // Dark undergrowth behind the trunks, so no bright gap shows at the horizon
  k.add(new T.MeshStandardMaterial({ color: 0x23231c, roughness: 1, side: T.BackSide }), new T.CylinderGeometry(255, 255, 12, 64, 1, true), new T.Matrix4().makeScale(1, 1, 1.1).setPosition(0, 3, 25));
  for (let i = 0; i < 900; i++) {
    const t = r() * Math.PI * 2, R2 = 74 + r() * r() * 170, h = 12 + r() * 9, x = Math.cos(t) * R2, z = Math.sin(t) * R2 * 1.15 + 25;
    if (Math.abs(x) < 78 && z > 30 && z < 140) continue;
    const g = new T.PlaneGeometry(h * 1.05, h); // light them from above, like a rounded crown
    for (let v = 0; v < 4; v++) g.attributes.normal.setXYZ(v, 0, 0.75, 0.66);
    k.add(kinds[(r() * 4) | 0], g, place(x, h / 2 - 0.6, z, Math.atan2(-x, 45 - z)));
  }

  // Street lamps with a soft glow and a pool of light under each
  const glowTex = canvasTexture(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,226,170,1)"); g.addColorStop(0.18, "rgba(255,196,120,.42)"); g.addColorStop(1, "rgba(255,160,80,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  });
  const glow = new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6, fog: false });
  const pool = new T.MeshBasicMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.2, fog: false });
  const lamp = (x, z) => {
    k.cyl(M.iron, 0.2, 0.28, 0.5, x, 0, z, 10); k.cyl(M.iron, 0.055, 0.085, 3.4, x, 0.4, z, 8);
    k.add(M.bulb, new T.SphereGeometry(0.2, 14, 10), place(x, 4, z)); k.cyl(M.iron, 0.02, 0.19, 0.2, x, 4.16, z, 10);
    const s = new T.Sprite(glow); s.position.set(x, 4, z); s.scale.setScalar(2.7); scene.add(s);
    k.add(pool, new T.PlaneGeometry(8, 8), new T.Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, 0.19, z));
  };
  for (const s of [-1, 1]) { for (const z of [39, 50, 61.5, 75, 86, 97, 115.5, 127]) lamp(s * 9.7, z); lamp(s * 6.5, 21); lamp(s * 20, 21); lamp(s * 32, 12); }

  k.build(scene);
  return {
    setTime(h, m) {
      const a = -((m / 60) * Math.PI * 2), b = -(((h % 12) + m / 60) / 12) * Math.PI * 2;
      hands.forEach((q) => { q.min.rotation.z = a; q.hour.rotation.z = b; });
    },
  };
}
