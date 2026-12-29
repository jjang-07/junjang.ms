// Small modeling kit. Every shape is added to one big mesh per material,
// so the whole town draws in a few dozen calls instead of thousands.
import * as T from "three";
import { weather, rooms } from "./surfaces.js";

const I = new T.Matrix4();
export const place = (x = 0, y = 0, z = 0, ry = 0) =>
  new T.Matrix4().makeRotationY(ry).setPosition(x, y, z);

export class Kit {
  constructor() {
    this.parts = new Map();
    this.m = I.clone();
  }
  // Run fn with everything it adds moved by `matrix`.
  at(matrix, fn) {
    const prev = this.m;
    this.m = prev.clone().multiply(matrix);
    fn();
    this.m = prev;
  }
  add(mat, geo, local = I) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(this.m.clone().multiply(local));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
  }
  // y is the bottom of the box. UVs are in meters so textures keep their scale.
  box(mat, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    const uv = g.attributes.uv;
    const s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < 24; i++) {
      const [a, b] = s[(i / 4) | 0];
      uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b);
    }
    this.add(mat, g, new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y + h / 2, z));
  }
  cyl(mat, r1, r2, h, x, y, z, seg = 12, open = false) {
    this.add(mat, new T.CylinderGeometry(r1, r2, h, seg, 1, open), place(x, y + h / 2, z));
  }
  // Four-sided tapered block, used for roofs.
  frustum(mat, w1, d1, w2, d2, h, x, y, z) {
    const a = [w1 / 2, d1 / 2], b = [w2 / 2, d2 / 2];
    const p = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    const pos = [], uv = [];
    const tri = (...v) => v.forEach(([q, u]) => { pos.push(...q); uv.push(...u); });
    for (let i = 0; i < 4; i++) {
      const s = p[i], t = p[(i + 1) % 4];
      const A = [s[0] * a[0], 0, s[1] * a[1]], B = [t[0] * a[0], 0, t[1] * a[1]];
      const C = [t[0] * b[0], h, t[1] * b[1]], D = [s[0] * b[0], h, s[1] * b[1]];
      const L = Math.hypot(B[0] - A[0], B[2] - A[2]);
      tri([A, [0, 0]], [B, [L, 0]], [C, [L, h]], [A, [0, 0]], [C, [L, h]], [D, [0, h]]);
    }
    const top = p.map((s) => [[s[0] * b[0], h, s[1] * b[1]], [s[0] * b[0], s[1] * b[1]]]);
    tri(top[0], top[1], top[2], top[0], top[2], top[3]);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    this.add(mat, g, place(x, y, z));
  }
  extrude(mat, shape, depth, x, y, z, seg = 14) {
    this.add(mat, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: seg }), place(x, y, z));
  }
  flat(mat, shape, x, y, z, seg = 14) {
    this.add(mat, new T.ShapeGeometry(shape, seg), place(x, y, z));
  }
  build(scene) {
    for (const [mat, list] of this.parts) {
      const g = new T.BufferGeometry();
      for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
        const out = new Float32Array(list.reduce((n, q) => n + q.attributes[name].array.length, 0));
        let o = 0;
        for (const q of list) { out.set(q.attributes[name].array, o); o += q.attributes[name].array.length; }
        g.setAttribute(name, new T.BufferAttribute(out, size));
      }
      list.forEach((q) => q.dispose());
      const mesh = new T.Mesh(g, mat);
      mesh.castShadow = !mat.transparent && !mat.isMeshBasicMaterial && !mat.userData.noShadow;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    this.parts.clear();
  }
}

// Rectangle with a half-circle top. Origin is bottom center, h is the full height.
export function arch(w, h, Type = T.Shape, x = 0) {
  const s = new Type(), r = w / 2;
  s.moveTo(x - r, 0); s.lineTo(x + r, 0); s.lineTo(x + r, h - r);
  s.absarc(x, h - r, r, 0, Math.PI, false);
  s.lineTo(x - r, 0);
  return s;
}
export function rect(w, h) {
  const s = new T.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  return s;
}

// Same "random" numbers on every visit, so the town never changes shape.
export function random(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function canvasTexture(w, h, draw, { repeat, color = true } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / repeat[0], 1 / repeat[1]); }
  return t;
}

const std = (o) => new T.MeshStandardMaterial({ roughness: 0.85, ...o });

// Returns the brick color and a matching height map, so mortar lines sit back from the face.
function brick(base, seed, mortar) {
  const r = random(seed), list = [];
  for (let j = 0; j < 24; j++) for (let i = 0; i < 6; i++) {
    const odd = r(), v = (r() - 0.5) * 34 + (odd < 0.1 ? -38 : odd > 0.93 ? 26 : 0), warm = (r() - 0.5) * 14;
    list.push([i, j, [base[0] + v + warm, base[1] + v * 0.8, base[2] + v * 0.75 - warm * 0.4], 150 + r() * 90, r() * 3, r() * 3]);
  }
  const size = 1024, bw = size / 6, bh = size / 24, repeat = [1.28, 1.8];
  const lay = (back, paint) => (x) => {
    x.fillStyle = back; x.fillRect(0, 0, size, size);
    for (const b of list) for (const wrap of [0, size]) {
      const X = b[0] * bw + (b[1] % 2 ? bw / 2 : 0) - wrap;
      x.fillStyle = paint(b); x.beginPath(); x.roundRect(X + 3 + b[4], b[1] * bh + 3, bw - 7 - b[5], bh - 6, 3); x.fill();
    }
    const d = x.getImageData(0, 0, size, size), q = random(seed + 5);
    for (let i = 0; i < d.data.length; i += 4) { const n = (q() - 0.5) * 30; for (let c = 0; c < 3; c++) d.data[i + c] += n; }
    x.putImageData(d, 0, 0);
  };
  return {
    map: canvasTexture(size, size, lay(mortar, (b) => `rgb(${b[2].map((c) => Math.max(0, c | 0)).join()})`), { repeat }),
    bumpMap: canvasTexture(size, size, lay("#404040", (b) => `rgb(${b[3] | 0},${b[3] | 0},${b[3] | 0})`), { repeat, color: false }),
    bumpScale: 2.2,
  };
}
function speckle(base, spread, seed, size) {
  const r = random(seed);
  return canvasTexture(256, 256, (x, w, h) => {
    const d = x.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = (r() - 0.5) * spread;
      for (let c = 0; c < 3; c++) d.data[i + c] = base[c] + v;
      d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
  }, { repeat: [size, size] });
}
export function wood(base, seed, repeat, planks = 1) {
  const r = random(seed);
  return canvasTexture(1024, 1024, (x, w, h) => {
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const v = (r() - 0.5) * 24;
      x.save(); x.beginPath(); x.rect(0, p * ph, w, ph); x.clip();
      x.fillStyle = `rgb(${base.map((c) => c + v).join()})`; x.fillRect(0, p * ph, w, ph);
      for (let i = 0; i < 620 / planks; i++) { // long grain lines, mostly thin
        const y = p * ph + r() * ph, big = r() < 0.06, a = r() * (big ? 0.1 : 0.17), s = (r() - 0.5) * 16;
        x.strokeStyle = `rgba(${r() > 0.42 ? "24,10,4" : "255,205,150"},${a})`; x.lineWidth = big ? 5 + r() * 9 : 0.5 + r() * 1.3;
        x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + s, w * 0.7, y - s, w, y); x.stroke();
      }
      for (let i = 0; i < 900 / planks; i++) { x.fillStyle = `rgba(20,8,2,${r() * 0.3})`; x.fillRect(r() * w, p * ph + r() * ph, 6 + r() * 26, 1); } // pores
      x.restore();
      if (planks > 1) { x.fillStyle = "rgba(0,0,0,.6)"; x.fillRect(0, p * ph, w, 3); }
    }
  }, { repeat });
}

export function materials() {
  const seam = canvasTexture(64, 64, (x) => {
    x.fillStyle = "#fff"; x.fillRect(0, 0, 64, 64);
    x.fillStyle = "#8a8f90"; x.fillRect(0, 0, 5, 64);
  }, { repeat: [0.6, 0.6] });
  const rail = canvasTexture(128, 128, (x) => {
    x.clearRect(0, 0, 128, 128);
    x.fillStyle = "#fff";
    x.fillRect(0, 0, 128, 11); x.fillRect(0, 114, 128, 9);
    for (let i = 0; i < 4; i++) x.fillRect(i * 32 + 11, 0, 9, 123);
  }, { repeat: [0.62, 1] });
  const railing = (color) => {
    const m = std({ color, map: rail, alphaTest: 0.45, alphaToCoverage: true, side: T.DoubleSide });
    m.userData.noShadow = true;
    return m;
  };
  const glass = (power) => rooms(std({ color: 0x0b0d10, roughness: 0.06, emissive: 0xffffff }), power);
  const W = weather;
  // Balcony mesh and iron bars: thin lines that fade evenly with distance instead of flickering
  const net = (mesh) => canvasTexture(128, 128, (x) => {
    x.clearRect(0, 0, 128, 128); x.fillStyle = "#fff";
    if (mesh) { x.fillRect(0, 0, 10, 128); x.fillRect(0, 0, 128, 10); } else x.fillRect(0, 0, 24, 128);
  }, { repeat: mesh ? [0.11, 0.11] : [0.12, 0.12] });
  const see = (map, color) => new T.MeshStandardMaterial({ color, map, roughness: 0.6, transparent: true, side: T.DoubleSide, depthWrite: false });
  return {
    white: W(std({ color: 0xcfc8ba }), { vary: 0.13, grime: 0.55, bump: 0.004, size: 40 }),
    trim: W(std({ color: 0xd6cfc0, roughness: 0.7 }), { vary: 0.12, grime: 0.4 }),
    cream: W(std({ color: 0xbfae8c, roughness: 0.75 }), { vary: 0.16, grime: 0.5 }),
    brick: W(std(brick([124, 70, 54], 11, "#8b8074")), { vary: 0.3, grime: 0.5 }),
    brickDark: W(std(brick([98, 56, 47], 23, "#756a61")), { vary: 0.3, grime: 0.5 }),
    tan: W(std({ color: 0x9a8465, roughness: 0.75 }), { vary: 0.2, grime: 0.5 }),
    concrete: W(std({ color: 0xa09781, roughness: 0.9 }), { vary: 0.3, grime: 0.6, bump: 0.003, size: 40 }),
    orange: W(std({ color: 0xa84a1c, roughness: 0.45 }), { vary: 0.25, patch: 2 }),
    teal: W(std({ color: 0x2f5f68, roughness: 0.6 }), { vary: 0.15 }),
    shutter: W(std({ color: 0x8f8d84, roughness: 0.8 }), { vary: 0.2, grime: 0.4 }),
    steel: W(std({ color: 0x4d4e44, roughness: 0.55, metalness: 0.3 }), { vary: 0.2 }),
    wire: see(net(true), 0x8b8a78), bars: see(net(false), 0x1d1b1a),
    glassroof: new T.MeshStandardMaterial({ color: 0xb9c0ae, roughness: 0.35, transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false }),
    alum: W(std({ color: 0x9da3a6, roughness: 0.5, metalness: 0.35 }), { vary: 0.18, patch: 1.2 }),
    navy: W(std({ color: 0x14224a, roughness: 0.6 }), { vary: 0.12 }), gold: W(std({ color: 0xd9a521, roughness: 0.45 }), { vary: 0.08 }),
    red: W(std({ color: 0x86402f }), { vary: 0.25, grime: 0.5, bump: 0.003, size: 30 }),
    slate: W(std({ color: 0x48555a }), { vary: 0.3 }),
    metal: W(std({ color: 0x4b585b, map: seam, roughness: 0.55, metalness: 0.35 }), { vary: 0.35 }),
    copper: W(std({ color: 0x45544f, map: seam, roughness: 0.5, metalness: 0.4 }), { vary: 0.5, patch: 0.8 }),
    dark: W(std({ color: 0x191715, roughness: 0.5 }), { vary: 0.2 }),
    iron: std({ color: 0x191817, roughness: 0.45, metalness: 0.5 }),
    railDark: railing(0x1b1918),
    railWhite: railing(0xb9b7b0),
    post: W(std({ color: 0x858b8c, roughness: 0.7 }), { vary: 0.2 }),
    asphalt: W(std({ color: 0xdadada, map: speckle([66, 65, 66], 34, 3, 1.6), roughness: 0.88 }), { vary: 0.6, bump: 0.012, size: 55, patch: 0.22 }),
    walk: W(std({ color: 0x8d857b, map: speckle([236, 232, 228], 26, 6, 1.4), roughness: 0.9 }), { vary: 0.45, bump: 0.005, size: 45, patch: 0.6 }),
    lawn: W(std({ color: 0x6a7440, map: speckle([215, 215, 200], 110, 8, 1.1), roughness: 1 }), { vary: 0.8, bump: 0.05, size: 26, patch: 0.5 }),
    roof: W(std({ color: 0xaaa59b, roughness: 0.95 }), { vary: 0.5, patch: 0.3 }),
    roofDark: W(std({ color: 0x4d4a47, roughness: 0.95 }), { vary: 0.5, patch: 0.3 }),
    field: W(std({ color: 0x4f5a34, roughness: 1 }), { vary: 0.9, patch: 0.06 }),
    paintwork: [0xb9bcbe, 0xe4e3de, 0x1c1e21, 0x5c6167, 0x6e1f1c, 0x27364d, 0x8d8a80].map((color) => std({ color, roughness: 0.24, metalness: 0.35 })),
    glassCar: std({ color: 0x0c0f12, roughness: 0.07 }), tire: std({ color: 0x141414, roughness: 0.9 }), rim: std({ color: 0x9a9c9e, roughness: 0.3, metalness: 0.8 }),
    tail: std({ color: 0x7a0f0c, roughness: 0.25 }), head: std({ color: 0xdfe3e4, roughness: 0.1 }),
    wood: W(std({ color: 0x6b4a33, roughness: 0.8 }), { vary: 0.45, patch: 2 }),
    bush: std({ color: 0x3a4a26, roughness: 0.85, side: T.DoubleSide }),
    bark: W(std({ color: 0x40362f, roughness: 1 }), { vary: 0.5, bump: 0.02, size: 22, patch: 2 }),
    paint: W(std({ color: 0xbdb9ae }), { vary: 0.2, wear: 0.75 }),
    yellow: W(std({ color: 0xa87f2c }), { vary: 0.2, wear: 0.75 }),
    winA: glass(1.7), winB: glass(0.6), winOff: glass(0.025),
    bulb: new T.MeshBasicMaterial({ color: new T.Color(0xffd9a0).multiplyScalar(3.2) }),
  };
}
