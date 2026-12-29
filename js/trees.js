// Trees shared by Rowan Oak and the pickleball courts: trunks, limbs and bunches of leaves.
import * as T from "three";
import { random, canvasTexture } from "./kit.js";
import { weather } from "./surfaces.js";

const { clamp } = T.MathUtils, UP = new T.Vector3(0, 1, 0), V = (x, y, z) => new T.Vector3(x, y, z);

// Leaves glow when the sun is behind them
function glow(mat, power, sun) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGp;").replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vGp=(modelMatrix*q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGp;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      { float b=max(dot(normalize(vGp-cameraPosition),vec3(${sun.toArray().map((n) => n.toFixed(3))})),0.);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.15,.5)*(.10+b*b*${power.toFixed(2)}); }`);
  };
  mat.customProgramCacheKey = () => `glow${power}${sun.toArray()}`;
  return mat;
}
export const leafy = (map, power, sun) => glow(new T.MeshStandardMaterial({ map, roughness: 0.8, alphaTest: 0.42, alphaToCoverage: true, side: T.DoubleSide }), power, sun);

export const leafSpray = () => canvasTexture(512, 512, (c) => {
  const r = random(33);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + r(); c.strokeStyle = "#43372a"; c.lineWidth = 4; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + Math.cos(a) * 210, 256 + Math.sin(a) * 210); c.stroke(); }
  for (let i = 0; i < 520; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 238, v = 0.62 + r() * 0.62, y = r() < 0.12 ? 26 : 0, s = 0.42 + r() * 0.36;
    c.save(); c.translate(256 + Math.cos(a) * d, 256 + Math.sin(a) * d); c.rotate(r() * 6.28); c.scale(s, s);
    c.fillStyle = `rgb(${(82 + y) * v | 0},${108 * v | 0},${42 * v | 0})`; c.beginPath(); c.moveTo(-23, 0); c.quadraticCurveTo(-2, -17, 24, 0); c.quadraticCurveTo(-2, 17, -23, 0); c.fill();
    c.strokeStyle = "rgba(200,215,130,.35)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-22, 0); c.lineTo(22, 0); c.stroke(); c.restore();
  }
});


// Long peeling strips
export function barkMaterial(base, seed) {
  const r = random(seed), strips = [];
  for (let i = 0; i < 520; i++) strips.push([r() * 512, r() * 1024, 5 + r() * 15, 130 + r() * 420, r(), (r() - 0.5) * 26]);
  const draw = (paint, back) => (c) => {
    c.fillStyle = back; c.fillRect(0, 0, 512, 1024);
    for (const [x, y, w, h, v, lean] of strips) for (const ox of [0, -512]) for (const oy of [0, -1024]) {
      c.fillStyle = paint(v); c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + w + ox, y + h / 2 + oy, x + lean + ox, y + h + oy); c.quadraticCurveTo(x - w * 0.4 + ox, y + h / 2 + oy, x + ox, y + oy); c.fill();
    }
  };
  const opt = { repeat: [1, 1] };
  return weather(new T.MeshStandardMaterial({ roughness: 0.96,
    map: canvasTexture(512, 1024, draw((v) => `rgb(${base.map((q) => q * (0.6 + v * 0.75) | 0).join()})`, `rgb(${base.map((q) => q * 0.36 | 0).join()})`), opt),
    bumpMap: canvasTexture(512, 1024, draw((v) => `rgb(${[0, 0, 0].map(() => 90 + v * 165 | 0).join()})`, "#101010"), { ...opt, color: false }), bumpScale: 7 }), { vary: 0.35, patch: 0.7 });
}

// Trunk with a flared foot and long ridges. Returns points up the trunk so branches can start there.
export function trunk(k, mat, x, z, h, rad, seed, { sides = 14, rows = 9, flute = 0.15, lean = 0.5, ground = 0 } = {}) {
  const r = random(seed), p1 = r() * 6, p2 = r() * 6, lx = (r() - 0.5) * lean, lz = (r() - 0.5) * lean, y0 = ground - 0.15;
  const g = new T.CylinderGeometry(1, 1, 1, sides, rows, true), P = g.attributes.position, U = g.attributes.uv;
  const mid = (t) => V(x + lx * t * t * 2 + Math.sin(t * 5 + p1) * 0.1, y0 + t * h, z + lz * t * t * 2 + Math.cos(t * 4 + p2) * 0.1);
  for (let i = 0; i < P.count; i++) {
    const t = clamp(P.getY(i) + 0.5, 0, 1) ** 1.35, a = Math.atan2(P.getX(i), P.getZ(i)), m = mid(t);
    const R = rad * (1 - t * 0.72) * (1 + 0.55 * Math.exp(-t * h * 1.9)) * (1 + flute * Math.sin(3 * a + p1 + t * 2.5) + flute * 0.6 * Math.sin(5 * a + p2 - t * 3));
    P.setXYZ(i, m.x + Math.sin(a) * R, m.y, m.z + Math.cos(a) * R); U.setXY(i, U.getX(i) * Math.max(1, Math.round(rad * 5)), (t * h) / 2.2);
  }
  g.computeVertexNormals(); k.add(mat, g);
  return mid;
}
export function limb(k, mat, a, b, rad, sides = 5) {
  const d = b.clone().sub(a), L = d.length();
  k.add(mat, new T.CylinderGeometry(rad * 0.35, rad, L, sides, 1, true), new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())).setPosition(a.clone().lerp(b, 0.5)));
}

// Many copies of one bunch of leaves
export class Bunch {
  constructor(mat, cards, seed) { this.mat = mat; this.cards = cards; this.list = []; this.r = random(seed); }
  add(p, size, tint = 1, flat = 0.6) {
    const r = this.r, m = new T.Matrix4().compose(p, new T.Quaternion().setFromEuler(new T.Euler((r() - 0.5) * flat, r() * 6.28, (r() - 0.5) * flat)), V(size, size * (0.7 + r() * 0.3), size));
    this.list.push([m, tint * (0.72 + r() * 0.5), r()]);
  }
  build(scene, shadow = true) {
    const pos = [], nor = [], uv = [], e = new T.Euler(), v = V(0, 0, 0), r = random(5);
    for (let i = 0; i < this.cards; i++) { // cards at different tilts, lit as one soft shape
      e.set(-1.2 + r() * 1.5, (i * 3.14) / this.cards + r() * 0.5, r() * 0.8); const o = V((r() - 0.5) * 0.35, (r() - 0.5) * 0.3, (r() - 0.5) * 0.35);
      const q = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => [v.set(a, b, 0).applyEuler(e).add(o).clone(), a + 0.5, b + 0.5]);
      for (const j of [0, 1, 2, 0, 2, 3]) { const [p, a, b] = q[j]; pos.push(p.x, p.y, p.z); v.copy(p).add(V(0, 0.45, 0)).normalize(); nor.push(v.x, v.y, v.z); uv.push(a, b); }
    }
    const g = new T.BufferGeometry(); for (const [n, a, s] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2]]) g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    const m = new T.InstancedMesh(g, this.mat, this.list.length), c = new T.Color();
    this.list.forEach(([q, b, warm], i) => { m.setMatrixAt(i, q); m.setColorAt(i, c.setRGB(b * (0.9 + warm * 0.35), b, b * 0.9)); });
    m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  }
}
