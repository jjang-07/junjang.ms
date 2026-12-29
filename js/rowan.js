// Rowan Oak on a late summer afternoon: the brick walk between old cedars, and Bailey's Woods behind the house.
// The house comes from Blender (blender/rowan.py). Trees, ground, walk and light are made here.
import * as T from "three";
import { Kit, random, canvasTexture } from "./kit.js";
import { addModel } from "./model.js";
import { weather } from "./surfaces.js";
import { woodCards } from "./town.js";

const { smoothstep, clamp } = T.MathUtils, UP = new T.Vector3(0, 1, 0), V = (x, y, z) => new T.Vector3(x, y, z);
const SUN = V(-0.6, 0.7, 0.4).normalize();
const trail = (z) => -15 + 2.4 * Math.sin((z + 10) / 13) * smoothstep(z, -48, -20); // where the path through the woods runs
const hill = (x, z) => (Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) + 0.5 * Math.sin(x * 0.27 + z * 0.19)) * 0.85
  * smoothstep(Math.abs(x - trail(z)), 2, 13) * smoothstep(Math.hypot(x * 0.9, z - 14), 26, 46);

function daySky(scene) {
  scene.add(new T.Mesh(new T.SphereGeometry(500, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN } },
    vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 sun;
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.), s=max(dot(v,sun),0.);
        vec3 c=mix(vec3(1.25,1.16,.92),vec3(.42,.62,.95),smoothstep(0.,.6,y)); c+=vec3(1.5,1.1,.6)*pow(s,5.)*.8+vec3(6.,5.,3.4)*pow(s,90.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })));
}

// Leaves glow when the sun is behind them
function glow(mat, power) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGp;").replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vGp=(modelMatrix*q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGp;").replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      { float b=max(dot(normalize(vGp-cameraPosition),vec3(${SUN.toArray().map((n) => n.toFixed(3))})),0.);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.15,.5)*(.10+b*b*${power.toFixed(2)}); }`);
  };
  mat.customProgramCacheKey = () => `glow${power}`;
  return mat;
}
const leafy = (map, power) => glow(new T.MeshStandardMaterial({ map, roughness: 0.8, alphaTest: 0.42, alphaToCoverage: true, side: T.DoubleSide }), power);

// Flat drooping sprays, like red cedar
const cedarSpray = () => canvasTexture(1024, 1024, (c) => {
  const r = random(12); c.lineCap = "round";
  const twig = (x, y, a, len, n) => {
    const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len, v = 0.62 + r() * 0.7;
    c.strokeStyle = n > 1 ? "#57442e" : `rgb(${80 * v | 0},${104 * v | 0},${46 * v | 0})`; c.lineWidth = n > 1 ? 7 : n ? 6 : 5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke();
    if (n) for (let i = 0, m = n > 1 ? 15 : 9; i < m; i++) { const t = 0.12 + (i / m) * 0.88; twig(x + (X - x) * t, y + (Y - y) * t, a + (i % 2 ? 1 : -1) * (0.55 + r() * 0.35), len * (n > 1 ? 0.36 : 0.34) * (1.1 - t * 0.6), n - 1); }
  };
  for (let i = 0; i < 9; i++) twig(512, 512, i * 0.7 + r() * 0.35, 300 + r() * 190, 2);
});
const leafSpray = () => canvasTexture(512, 512, (c) => {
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
function barkMaterial(base, seed) {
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
function trunk(k, mat, x, z, h, rad, seed, { sides = 14, rows = 9, flute = 0.15, lean = 0.5 } = {}) {
  const r = random(seed), p1 = r() * 6, p2 = r() * 6, lx = (r() - 0.5) * lean, lz = (r() - 0.5) * lean, y0 = hill(x, z) - 0.15;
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
function limb(k, mat, a, b, rad, sides = 5) {
  const d = b.clone().sub(a), L = d.length();
  k.add(mat, new T.CylinderGeometry(rad * 0.35, rad, L, sides, 1, true), new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())).setPosition(a.clone().lerp(b, 0.5)));
}

// Many copies of one bunch of leaves
class Bunch {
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

// Old worn bricks laid across the walk
function walkMaterial() {
  const r = random(21), list = [];
  for (let j = 0; j < 20; j++) for (let i = 0; i < 10; i++) list.push([i, j, 0.62 + r() * 0.55, r() * 5, r() * 4, (r() - 0.5) * 0.05, r()]);
  const lay = (back, paint) => (c) => {
    c.fillStyle = back; c.fillRect(0, 0, 1024, 1024);
    for (const b of list) for (const w of [0, 1024]) {
      c.save(); c.translate(b[0] * 102.4 + (b[1] % 2 ? 51 : 0) - w + 51, b[1] * 51.2 + 25.6); c.rotate(b[5]); c.fillStyle = paint(b); c.beginPath(); c.roundRect(-47 + b[3] / 2, -22 + b[4] / 2, 94 - b[3], 43 - b[4], 7); c.fill(); c.restore();
    }
    const d = c.getImageData(0, 0, 1024, 1024), q = random(4); for (let i = 0; i < d.data.length; i += 4) { const n = (q() - 0.5) * 36; for (let e = 0; e < 3; e++) d.data[i + e] += n; } c.putImageData(d, 0, 0);
  };
  const opt = { repeat: [2.1, 2.1] };
  return weather(new T.MeshStandardMaterial({ roughness: 0.93, color: new T.Color(1.45, 1.4, 1.35), map: canvasTexture(1024, 1024, lay("#3b3a26", (b) => `rgb(${(b[6] < 0.3 ? [122, 108, 94] : [126, 92, 74]).map((q) => q * b[2] | 0).join()})`), opt),
    bumpMap: canvasTexture(1024, 1024, lay("#202020", (b) => `rgb(${[0, 0, 0].map(() => 120 + b[2] * 100 | 0).join()})`), { ...opt, color: false }), bumpScale: 4 }), { vary: 0.7, patch: 0.5, bump: 0.006, size: 30 });
}

const HALF = 1.65; // half the width of the walk
function groundMap(small) { // painted from above, 150 m across. Lawn by the house, needles under the cedars, leaves in the woods.
  const px = small ? 1024 : 2048;
  return canvasTexture(px, px, (c) => {
    c.scale(px / 150, px / 150); c.translate(75, 100); const r = random(8);
    c.fillStyle = "#4a4a28"; c.fillRect(-75, -100, 150, 150);
    for (let i = 0; i < 52000; i++) {
      const x = -75 + r() * 150, z = -100 + r() * 150, wood = smoothstep(Math.hypot(x * 0.95, z - 14), 23, 33), path = 1 - smoothstep(Math.abs(x - trail(z)) + r() * 0.5, 0.6, 1.5) * 1, needles = (1 - smoothstep(Math.abs(x), 3.4, 8.5)) * (z > 3 ? 1 : 0), v = 0.55 + r() * 0.75, q = r();
      const col = z < -14 && path > r() * 0.9 ? [112, 92, 68] : wood > r() ? (q < 0.55 ? [98, 72, 46] : q < 0.8 ? [122, 88, 50] : [66, 70, 36]) : needles > r() * 1.15 ? [122, 82, 50] : [104, 116, 54];
      c.fillStyle = `rgba(${col.map((n) => n * v | 0).join()},.75)`; c.beginPath(); c.ellipse(x, z, 0.12 + r() * 0.55, 0.1 + r() * 0.3, r() * 3.1, 0, 6.3); c.fill();
    }
  });
}

export function buildRowan(renderer, M, model, small) {
  const scene = new T.Scene(), k = new Kit(), r = random(64);
  scene.fog = new T.Fog(new T.Color(0.72, 0.76, 0.42), 30, 230);
  daySky(scene);
  const bake = new T.PMREMGenerator(renderer), mirror = new T.Scene(); daySky(mirror);
  const under = new T.Mesh(new T.CylinderGeometry(200, 200, 90, 40, 1, true), new T.MeshBasicMaterial({ color: 0x4c5a30, side: T.BackSide })), floor = new T.Mesh(new T.CircleGeometry(300, 30).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x5c5634 }));
  floor.position.y = -3; mirror.add(under, floor); scene.environment = bake.fromScene(mirror, 0.02, 0.1, 900).texture; bake.dispose(); scene.environmentIntensity = 1.15;
  const sun = new T.DirectionalLight(0xffcf8c, 14); sun.position.copy(SUN).multiplyScalar(130).add(V(-6, 0, -14)); sun.target.position.set(-6, 0, -14);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 270 });
  scene.add(sun, sun.target, new T.HemisphereLight(0xdfe6e4, 0x8c7c48, 1.5));
  if (model) addModel(scene, M, model);

  // Ground and walk
  const n = small ? 100 : 150, g = new T.PlaneGeometry(150, 150, n, n).rotateX(-Math.PI / 2).translate(0, 0, -25), gp = g.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, hill(gp.getX(i), gp.getZ(i))); g.computeVertexNormals();
  const ground = new T.Mesh(g, weather(new T.MeshStandardMaterial({ map: groundMap(small), color: new T.Color(1.5, 1.45, 1.3), roughness: 1 }), { vary: 0.75, patch: 0.7, bump: 0.05, size: 18 })); ground.material.map.anisotropy = 16; ground.receiveShadow = true; scene.add(ground);
  const far = new T.Mesh(new T.CircleGeometry(300, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x5a5030, roughness: 1 })); far.position.y = -2.2; scene.add(far);
  const brick = walkMaterial(), wg = new T.PlaneGeometry(HALF * 2, 86, 10, 150).rotateX(-Math.PI / 2).translate(0, 0.03, 47), wp = wg.attributes.position, wu = wg.attributes.uv;
  for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i); wu.setXY(i, x, z); wp.setXYZ(i, x + (Math.abs(x) > HALF - 0.1 ? Math.sin(z * 2.1) * 0.06 : 0), 0.045 - Math.abs(x) ** 3 * 0.012 + Math.sin(z * 1.3 + x) * 0.008, z); }
  wg.computeVertexNormals(); const walk = new T.Mesh(wg, brick); walk.receiveShadow = true; scene.add(walk);

  // The two rows of cedars, with a gap on the left where you leave the walk
  const cedarBark = barkMaterial([136, 108, 88], 17), oakBark = barkMaterial([108, 98, 84], 29);
  const cedar = new Bunch(leafy(cedarSpray(), 0.9), 3, 71), leaf = new Bunch(leafy(leafSpray(), 1.5), small ? 2 : 3, 72), low = new Bunch(leaf.mat, 3, 73);
  const cedarOpen = new Bunch(cedar.mat, cedar.cards, 74), leafOpen = new Bunch(leaf.mat, leaf.cards, 75); // these cast no shadow, so sun reaches the ground
  const cedarTree = (x, z, seed, big = 1) => {
    const q = random(seed), h = (14 + q() * 4) * big, rad = (0.27 + q() * 0.17) * big, mid = trunk(k, cedarBark, x, z, h, rad, seed);
    for (let i = 0; i < (small ? 13 : 19); i++) {
      const t = 0.44 + (i / 19) * 0.55 * (small ? 1.4 : 1), a = i * 2.4 + q(), s = Math.min(1, t), L = (3.7 - s * 2.5) * (0.7 + q() * 0.5), a0 = mid(s), end = a0.clone().add(V(Math.cos(a) * L, 0.25 + q() * 1.1, Math.sin(a) * L));
      if (Math.abs(x) < 4 && end.x * x < x * x) end.x = x + (x - end.x) * 0.8 - Math.sign(x) * 0.5; // keep the view up the walk open
      limb(k, cedarBark, a0, end, 0.045 * big);
      for (let j = 0; j < 6; j++) (j % 4 ? cedarOpen : cedar).add(a0.clone().lerp(end, 0.3 + j * 0.15).add(V((q() - 0.5) * 0.9, (q() - 0.6) * 0.8, (q() - 0.5) * 0.9)), 1.3 + q() * 0.9);
    }
    for (let i = 0; i < 5; i++) { const a = q() * 6.28, b = mid(0.1 + q() * 0.2); limb(k, cedarBark, b, b.clone().add(V(Math.cos(a) * (0.4 + q()), 0.1, Math.sin(a) * (0.4 + q()))), 0.016, 4); } // dead stubs
  };
  for (const s of [-1, 1]) for (let z = 7.2, i = 0; z < 88; z += 3.1 + r() * 1.9, i++) if (s > 0 || z < 12 || z > 20.5) cedarTree(s * (2.75 + r() * 0.65), z, 100 + i * 7 + s * 31);
  for (const [x, z] of [[-9.6, 13.5], [8.2, 15], [12.5, 9], [-19, 20], [17, 21], [10.5, 27], [-9, 33], [-14, 40], [14, 37]]) cedarTree(x, z, 900 + Math.round(x * 13 + z), 1.08);

  // Oaks and hickories all around
  const taken = [];
  for (let i = 0; i < (small ? 420 : 800); i++) {
    const x = -72 + r() * 144, z = -98 + r() * 146, off = Math.abs(x - trail(z)), open = Math.hypot(x * 0.95, z - 14);
    if (open < 25 || off < 2.1 || (Math.abs(x) < 4.5 && z > 0) || (Math.abs(x + 15) < 3 && z < -36) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 2.5)) continue;
    taken.push([x, z]);
    const near = off < 16 && z < -22, h = 15 + r() * 9, rad = (0.13 + r() * r() * 0.33), mid = trunk(k, oakBark, x, z, h, rad, 3000 + i, { sides: near ? 12 : 7, rows: near ? 7 : 4, flute: 0.05, lean: 1.8 });
    for (let j = 0; j < (near ? 8 : 6); j++) {
      const t = 0.42 + j * 0.075, a = j * 2.4 + r(), L = 1.6 + r() * 3, a0 = mid(Math.min(1, t)), end = a0.clone().add(V(Math.cos(a) * L, 0.8 + r() * 1.6, Math.sin(a) * L));
      limb(k, oakBark, a0, end, rad * 0.26, 4);
      for (let e = 0; e < 4; e++) ((e + j) % 5 ? leafOpen : leaf).add(a0.clone().lerp(end, 0.45 + e * 0.24).add(V((r() - 0.5) * 1.4, (r() - 0.5) * 1.2, (r() - 0.5) * 1.4)), 2 + r() * 1.5);
    }
  }
  // Saplings and brush, thicker away from the path
  for (let i = 0; i < (small ? 1400 : 3400); i++) {
    const z = -96 + r() * 110, side = r() < 0.5 ? -1 : 1, off = 1.9 + r() * r() * 30, x = trail(z) + side * off; if (Math.hypot(x * 0.95, z - 14) < 25) continue;
    const y = hill(x, z), h = 0.15 + r() * Math.min(2.6, off * 0.42); low.add(V(x, y + h, z), 0.4 + r() * 0.65, 1.0, 1.4);
    if (h > 1) limb(k, oakBark, V(x, y - 0.1, z), V(x + (r() - 0.5) * 0.3, y + h, z), 0.018, 4);
  }
  for (let i = 0; i < 260; i++) { const a = -Math.PI * r(), d = 62 + r() * 9, x = -15 + Math.cos(a) * d, z = -34 + Math.sin(a) * d; low.add(V(x, 0.6 + r() * 5, z), 2.6 + r() * 2, 0.8, 1.4); } // closes off the end of the path
  // Boxwood by the porch
  for (const [cx, cz, w] of [[-5.4, 3.1, 2.1], [5.2, 3.1, 1.9], [-8.8, 1.2, 1.1], [9, 1.4, 1.2]]) for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = Math.sqrt(r()); low.add(V(cx + Math.cos(a) * d * w, 0.15 + r() * 0.75 * (1 - d * d * 0.7), cz + Math.sin(a) * d * 0.65), 0.42 + r() * 0.2, 0.62, 2); }

  // Grass near the house, fallen leaves along the path
  const blade = canvasTexture(128, 128, (c) => { const q = random(6); for (let i = 0; i < 26; i++) { const x = 8 + q() * 112, v = 0.7 + q() * 0.6, h = 45 + q() * 75; c.fillStyle = `rgb(${96 * v | 0},${112 * v | 0},${50 * v | 0})`; c.beginPath(); c.moveTo(x - 3.5, 128); c.quadraticCurveTo(x, 128 - h * 0.6, x + (q() - 0.5) * 34, 128 - h); c.quadraticCurveTo(x + 4, 128 - h * 0.5, x + 3.5, 128); c.fill(); } });
  const scatter = (geo, mat, count, spot) => { const m = new T.InstancedMesh(geo, mat, count), c = new T.Color(); let i = 0, tries = 0; while (i < count && tries++ < count * 6) { const s = spot(); if (!s) continue; m.setMatrixAt(i, s[0]); m.setColorAt(i++, c.setRGB(...s[1])); } m.count = i; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); };
  const up = (geo) => { const N = geo.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); return geo; };
  const spin = (x, y, z, s, a = r() * 6.28, tilt = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt, a, tilt * 0.6)), V(s, s, s));
  const tuft = leafy(blade, 0.3);
  scatter(up(new T.PlaneGeometry(0.36, 0.13).translate(0, 0.055, 0)), tuft, small ? 14000 : 46000, () => {
    const x = -24 + r() * 46, z = -14 + r() * 50, edge = Math.abs(x) - HALF; if (edge < 0.05 && z > 3 || (Math.abs(x) < 10.5 && z < 2.6) || r() > 0.12 + smoothstep(Math.abs(x), 2.4, 8)) return null;
    const v = 1.15 + r() * 0.6; return [spin(x, hill(x, z), z, 0.55 + r() * 0.75), [v * 1.05, v, v * 0.85]];
  });
  const oneLeaf = leafy(canvasTexture(64, 64, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(4, 32); c.quadraticCurveTo(30, 2, 60, 32); c.quadraticCurveTo(30, 62, 4, 32); c.fill(); }), 0.1);
  scatter(up(new T.PlaneGeometry(0.11, 0.08).rotateX(-Math.PI / 2)), oneLeaf, small ? 6000 : 15000, () => {
    const lane = r() < 0.12, z = lane ? 4 + r() * 40 : -92 + r() * 84, x = lane ? (r() - 0.5) * 8 : trail(z) + (r() - 0.5) * 22 * Math.sqrt(r()), v = 0.35 + r() * 0.45;
    return [spin(x, hill(x, z) + 0.05 + r() * 0.03, z, 0.7 + r() * 0.8, r() * 6.28, (r() - 0.5) * 0.9), r() < 0.7 ? [0.34 * v, 0.2 * v, 0.1 * v] : [0.5 * v, 0.34 * v, 0.12 * v]];
  });
  for (const [b, s] of [[cedar, true], [cedarOpen, false], [leaf, true], [leafOpen, false], [low, !small]]) b.build(scene, s);

  // Woods in the distance
  const cards = woodCards(); for (const c of cards) c.color.set(0x9fb07a);
  k.add(new T.MeshStandardMaterial({ color: 0x3e4a26, roughness: 1, side: T.BackSide }), new T.CylinderGeometry(150, 150, 13, 48, 1, true), new T.Matrix4().setPosition(0, 4, -25));
  for (let i = 0; i < (small ? 500 : 950); i++) {
    const a = r() * 6.28, d = 76 + r() * r() * 70, x = Math.cos(a) * d, z = -25 + Math.sin(a) * d, h = 17 + r() * 9; if (Math.abs(x) < 5 && z > 0) continue;
    const c = new T.PlaneGeometry(h * 0.95, h); for (let v = 0; v < 4; v++) c.attributes.normal.setXYZ(v, 0, 0.8, 0.5);
    k.add(cards[(r() * 4) | 0], c, new T.Matrix4().makeRotationY(Math.atan2(-x, -25 - z)).setPosition(x, h / 2 - 1.5, z));
  }
  k.build(scene);
  return { scene, setTime() {}, day: true, exposure: 1.62 };
}
