// A home game at night: Oxford High out front, Bobby Holcomb Field under the lights behind it.
// The buildings and stands come from Blender (blender/friday.py). Turf, track, crowd, woods and sky are made here.
import * as T from "three";
import { Kit, place, random, canvasTexture } from "./kit.js";
import { addModel } from "./model.js";
import { woodCards, tree } from "./town.js";
import { weather } from "./surfaces.js";

const YARD = 0.9144;
// Painted block letters, drawn as strokes on a grid 4 wide and 6 tall
const O = [[[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [2, 0]]];
const LETTERS = {
  O, 0: O, D: [[[0, 0], [2.8, 0], [4, 1.2], [4, 4.8], [2.8, 6], [0, 6], [0, 0], [1, 0]]],
  C: [[[4, 1.8], [4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4.2]]],
  G: [[[4, 1.8], [4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 3.3], [2.3, 3.3]]],
  H: [[[0, -0.5], [0, 6.5]], [[4, -0.5], [4, 6.5]], [[0, 3], [4, 3]]],
  A: [[[0, 6.5], [0, 1.5], [1.4, 0], [2.6, 0], [4, 1.5], [4, 6.5]], [[0, 3.8], [4, 3.8]]],
  R: [[[0, 6.5], [0, 0], [3, 0], [4, 1], [4, 2.4], [3, 3.4], [0, 3.4]], [[2.1, 3.4], [4, 6.5]]],
  E: [[[4.3, 0], [0, 0], [0, 6], [4.3, 6]], [[0, 3], [3.3, 3]]],
  S: [[[4, 1.6], [4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5], [0, 4.4]]],
  X: [[[0, -0.4], [4, 6.4]], [[4, -0.4], [0, 6.4]]], F: [[[4.3, 0], [0, 0], [0, 6.5]], [[0, 3], [3.3, 3]]],
  1: [[[0.9, 1.1], [2, 0], [2, 6.5]]], 2: [[[0, 1.6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.4], [0, 6], [4.4, 6]]],
  3: [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]], 4: [[[3, 6.5], [3, 0], [0, 4], [4.4, 4]]],
  5: [[[4.2, 0], [0, 0], [0, 2.6], [3, 2.6], [4, 3.6], [4, 5], [3, 6], [1, 6], [0, 5]]],
};
function write(c, text, x, y, w, h, turn, gap = 1.9) { // centered at x, y
  const n = text.length, U = n * 4 + (n - 1) * gap;
  c.save(); c.translate(x, y); c.rotate(turn); c.scale(w / (U + 1.1), h / 7.1); c.translate(-U / 2, -3);
  c.lineWidth = 1.1; c.lineJoin = "miter"; c.miterLimit = 3;
  [...text].forEach((ch, i) => { for (const line of LETTERS[ch]) { c.beginPath(); line.forEach(([X, Y], j) => c[j ? "lineTo" : "moveTo"](X + i * (4 + gap), Y)); c.stroke(); } });
  c.restore();
}

function turf(small) {
  const px = small ? 1024 : 2048;
  return canvasTexture(px, px * 2, (c, w, h) => {
    c.scale(w / 62, h / 160); c.translate(31, 80); // from here on, meters. Up on the image is north.
    c.fillStyle = "#3f6a35"; c.fillRect(-31, -80, 62, 160);
    for (let i = -5; i < 5; i++) { c.fillStyle = i % 2 ? "rgba(255,255,220,.035)" : "rgba(0,20,0,.06)"; c.fillRect(-24.4, i * 10 * YARD, 48.8, 10 * YARD); }
    const r = random(9);
    for (let i = 0; i < 26000; i++) { c.fillStyle = r() < 0.5 ? "rgba(10,30,8,.10)" : "rgba(190,210,140,.06)"; c.fillRect(-31 + r() * 62, -80 + r() * 160, 0.06 + r() * 0.3, 0.1 + r() * 0.8); }
    const W = 24.38, G = 50 * YARD, E = 60 * YARD, white = "#dfe3da";
    c.fillStyle = "#15254f"; c.fillRect(-W, -E, 2 * W, E - G); c.fillRect(-W, G, 2 * W, E - G);
    c.strokeStyle = white; c.lineWidth = 1.2; c.strokeRect(-W - 0.6, -E - 0.6, 2 * W + 1.2, 2 * E + 1.2);
    c.fillStyle = white;
    for (let y = -50; y <= 50; y += 5) c.fillRect(-W, y * YARD - (y % 50 ? 0.06 : 0.1), 2 * W, y % 50 ? 0.12 : 0.2);
    for (let y = -49; y < 50; y++) if (y % 5) for (const x of [-W + 0.1, -8.4, 7.8, W - 0.7]) c.fillRect(x, y * YARD - 0.05, 0.6, 0.1);
    c.strokeStyle = white;
    for (let y = -40; y <= 40; y += 10) for (const s of [-1, 1]) write(c, String(50 - Math.abs(y)), s * 15.4, y * YARD, 3.9, 1.9, -s * Math.PI / 2, 2.6);
    write(c, "CHARGERS", 0, -(G + E) / 2, 38, 5.6, 0); write(c, "OXFORD", 0, (G + E) / 2, 30, 5.6, Math.PI);
    c.save(); c.scale(1.05, 1); c.translate(0, 0); c.strokeStyle = white; // the big O at midfield
    c.save(); c.scale(0.86, 0.86); c.translate(-2, -3); c.lineJoin = "miter";
    for (const [lw, col] of [[2.5, white], [1.9, "#15254f"]]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); O[0].forEach(([X, Y], j) => c[j ? "lineTo" : "moveTo"](X, Y)); c.stroke(); }
    c.restore(); c.restore();
    const wear = c.createRadialGradient(0, 0, 4, 0, 0, 60); wear.addColorStop(0, "rgba(150,150,110,.09)"); wear.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = wear; c.fillRect(-31, -80, 62, 160);
  });
}

const HALF = 49.5;
const oval = (r, n = 48) => { const p = []; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const a = (Math.PI * i) / n; p.push([s * r * Math.cos(a), s * (HALF + r * Math.sin(a))]); } p.push([r, HALF]); return p; };
function ribbon(r1, r2, y) { // flat band around the field; u runs across the lanes
  const a = oval(r1), b = oval(r2), pos = [], uv = [], idx = []; let L = 0;
  a.forEach((p, i) => { if (i) L += Math.hypot(b[i][0] - b[i - 1][0], b[i][1] - b[i - 1][1]); pos.push(p[0], y, p[1], b[i][0], y, b[i][1]); uv.push(0, L / 8, 1, L / 8); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(4) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}

function nightSky(scene) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
      void main(){
        vec3 v=normalize(d); float y=max(v.y,0.), west=dot(normalize(v.xz+1e-4),vec2(-.94,-.34))*.5+.5, w=west*west*west;
        vec3 c=mix(vec3(.030,.042,.085),vec3(.62,.25,.12),w*.9);            // last light at the horizon
        c=mix(c,mix(vec3(.026,.038,.09),vec3(.22,.13,.19),w),smoothstep(0.,.14,y));
        c=mix(c,vec3(.012,.020,.062),smoothstep(.1,.6,y));
        vec2 p=v.xz/(y+.25); float k=smoothstep(.5,.8,fbm(p*vec2(.8,1.9)+4.))*smoothstep(.04,.2,y);
        c=mix(c,mix(vec3(.030,.034,.060),vec3(.33,.15,.13),w),k*.7);
        vec2 q=v.xz/(1.+y)*170.; float s=h(floor(q)); vec2 o=fract(q)-.5;
        c+=vec3(.8,.85,1.)*smoothstep(.985,1.,s)*smoothstep(.16,0.,length(o))*(1.-k)*smoothstep(.15,.5,y)*(1.-w)*.55;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new T.Mesh(new T.SphereGeometry(600, 32, 20), mat));
}

// People in the stands. Always far from the camera, so each is a few rounded shapes.
function crowd(scene, small) {
  const r = random(77), seats = [];
  const fill = (rows, w, run, rise, y0, aisles, at, packed) => {
    for (let i = 0; i < rows; i++) for (let x = -w / 2 + 0.5; x < w / 2 - 0.4; x += 0.56) {
      if (aisles.some((a) => Math.abs(x - a) < 0.85)) continue;
      if (r() < packed(x, i)) seats.push(new T.Matrix4().makeRotationY((r() - 0.5) * 0.7).setPosition(x + (r() - 0.5) * 0.12, y0 + i * rise, -i * run - 0.5).premultiply(at));
    }
  };
  fill(22, 56, 0.82, 0.36, 1.7, [-18, -6, 6, 18], place(44, 0, 0, -Math.PI / 2), (x, i) => (small ? 0.4 : 0.62) * (1 - Math.abs(x) / 44) * (i < 3 ? 0.75 : 1));
  fill(10, 73, 0.82, 0.36, 1.1, [-24, -8, 8, 24], place(-42.4, 0, 0, Math.PI / 2), (x) => 0.3 * (1 - Math.abs(x) / 50));
  const n = seats.length, cloth = new T.MeshStandardMaterial({ roughness: 0.95 });
  const part = (geo, colors) => {
    const m = new T.InstancedMesh(geo, cloth, n), c = new T.Color();
    seats.forEach((s, i) => { m.setMatrixAt(i, s); m.setColorAt(i, c.set(colors[(r() * colors.length) | 0]).multiplyScalar(0.7 + r() * 0.5)); });
    m.castShadow = false; m.receiveShadow = true; scene.add(m);
  };
  const cap = (rad, len, x, y, z, rx = 0, rz = 0) => new T.CapsuleGeometry(rad, len, 3, 7).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)).setPosition(x, y, z));
  const join = (list) => { // merge without another library
    const g = new T.BufferGeometry(), L = list.map((q) => q.toNonIndexed());
    for (const key of ["position", "normal"]) { const a = new Float32Array(L.reduce((s, q) => s + q.attributes[key].array.length, 0)); let o = 0; for (const q of L) { a.set(q.attributes[key].array, o); o += q.attributes[key].array.length; } g.setAttribute(key, new T.BufferAttribute(a, 3)); }
    return g;
  };
  part(join([cap(0.155, 0.3, 0, 0.74, -0.04, 0.12), cap(0.055, 0.26, -0.21, 0.72, 0.06, -0.55, -0.15), cap(0.055, 0.26, 0.21, 0.72, 0.06, -0.55, 0.15)]), [0x1b2f66, 0x1b2f66, 0x243c80, 0xcdd0d2, 0xcdd0d2, 0xc99a24, 0x2b2c30, 0x6f7479, 0x7d3330, 0x9fb0c4]);
  part(join([cap(0.075, 0.34, -0.1, 0.47, 0.18, 1.57), cap(0.075, 0.34, 0.1, 0.47, 0.18, 1.57), cap(0.06, 0.3, -0.1, 0.22, 0.4), cap(0.06, 0.3, 0.1, 0.22, 0.4)]), [0x232c40, 0x2c3850, 0x1c1c1f, 0x57504a, 0x8d8573]);
  part(new T.SphereGeometry(0.105, 9, 7).scale(0.9, 1.15, 1).translate(0, 1.13, 0.01), [0xc99a7c, 0xe0b394, 0x8a5b40, 0x5d3b2a, 0xd8a582]);
  part(new T.SphereGeometry(0.118, 9, 6, 0, 6.3, 0, 1.7).scale(0.94, 1.12, 1.03).translate(0, 1.15, -0.02), [0x1c1512, 0x2c1e16, 0x4b3422, 0x8a6a44, 0x15254f, 0x15100e]);
}

export function buildFriday(renderer, M, model, small) {
  const scene = new T.Scene(), k = new Kit(), r = random(41);
  scene.fog = new T.Fog(new T.Color(0.035, 0.040, 0.066), 140, 1500);
  nightSky(scene);
  const bake = new T.PMREMGenerator(renderer), mirror = new T.Scene(); nightSky(mirror);
  for (const s of [-1, 1]) for (const z of [-34, 34]) { const b = new T.Mesh(new T.BoxGeometry(3, 5, 9), new T.MeshBasicMaterial({ color: new T.Color(26, 27, 30) })); b.position.set(s * 60, 28, z); mirror.add(b); }
  scene.environment = bake.fromScene(mirror, 0.01, 0.1, 900).texture; bake.dispose();
  scene.environmentIntensity = 0.9;
  if (model) addModel(scene, M, model);

  const flat = (mat, w, d, x, y, z, ry = 0) => { const m = new T.Mesh(new T.PlaneGeometry(w, d).applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI / 2)), mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; };
  const grass = weather(new T.MeshStandardMaterial({ color: 0x35421f, roughness: 1 }), { vary: 0.8, patch: 0.12, bump: 0.05, size: 14 });
  flat(grass, 2400, 2400, 0, -0.06, 80);
  // Turf inside the track
  const shape = new T.Shape(oval(31).map(([x, z]) => new T.Vector2(x, -z))), g = new T.ShapeGeometry(shape, 1), uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 62 + 0.5, p.getY(i) / 160 + 0.5);
  const grassy = new T.Mesh(g, weather(new T.MeshStandardMaterial({ map: turf(small), roughness: 0.92 }), { vary: 0.12, patch: 0.3, bump: 0.02, size: 30 }));
  grassy.material.map.anisotropy = 16; grassy.rotation.x = -Math.PI / 2; grassy.position.y = 0.02; grassy.receiveShadow = true; scene.add(grassy);
  const lanes = canvasTexture(1024, 64, (c) => { c.fillStyle = "#7a2b28"; c.fillRect(0, 0, 1024, 64); c.fillStyle = "#c9b9b0"; for (let i = 0; i <= 8; i++) c.fillRect(4 + i * 126.4, 0, 6, 64); });
  lanes.wrapT = T.RepeatWrapping; lanes.anisotropy = 16;
  const track = new T.Mesh(ribbon(31, 40.6, 0.03), weather(new T.MeshStandardMaterial({ map: lanes, roughness: 0.95 }), { vary: 0.22, patch: 0.4 })); track.receiveShadow = true; scene.add(track);
  const apron = new T.Mesh(ribbon(40.6, 43.6, 0), M.walk); apron.receiveShadow = true; scene.add(apron);
  flat(M.walk, 16, 62, 52, 0.0, 0); flat(M.walk, 30, 9, 40, 0.01, 88, 0.6);
  // The school's drive, parking and front walk
  flat(M.asphalt, 190, 12, 0, 0.01, 250); flat(M.asphalt, 12, 90, 0, 0.012, 298); flat(M.walk, 150, 3, 0, 0.02, 241.5); flat(M.walk, 12, 34, 0, 0.03, 224);
  flat(M.asphalt, 46, 60, -88, 0.0, 130); flat(M.asphalt, 46, 60, 84, 0.0, 140);

  // Woods all around, and a few trees by the school
  const cards = woodCards(); for (const c of cards) c.color.setScalar(0.62);
  k.add(new T.MeshStandardMaterial({ color: 0x0d100c, roughness: 1, side: T.BackSide }), new T.CylinderGeometry(330, 330, 15, 64, 1, true), new T.Matrix4().makeScale(0.8, 1, 1.1).setPosition(0, 5, 90));
  for (let i = 0; i < (small ? 700 : 1100); i++) {
    const t = r() * Math.PI * 2, q = r() * r(), h = 13 + r() * 9, x = Math.cos(t) * (112 + q * 130), z = 90 + Math.sin(t) * (208 + q * 130);
    if (Math.abs(x) < 26 && z > 200) continue;
    const c = new T.PlaneGeometry(h * 1.05, h); for (let v = 0; v < 4; v++) c.attributes.normal.setXYZ(v, 0, 0.6, 0.8);
    k.add(cards[(r() * 4) | 0], c, place(x, h / 2 - 0.6, z, Math.atan2(-x, 90 - z)));
  }
  tree(k, M, -52, 244, 2.1, 77); tree(k, M, 58, 247, 2.3, 1234);
  if (!small) { tree(k, M, -70, 250, 2.2, 991); }

  // Stadium lights
  const glowMap = canvasTexture(128, 128, (c) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 24; i++) { const t = i / 24; q.addColorStop(t, `rgba(${230 - 50 * t | 0},${238 - 32 * t | 0},255,${((1 - t) ** 2 * 0.9 / (1 + 38 * t * t)).toFixed(4)})`); } c.fillStyle = q; c.fillRect(0, 0, 128, 128); });
  const halo = (x, y, z, size, opacity, color = 0xffffff) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowMap, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); scene.add(s); };
  const hot = new T.MeshBasicMaterial({ color: new T.Color(9, 9.4, 10), fog: false });
  for (const [px, face] of [[68.5, -1], [-54.5, 1]]) for (const s of [-1, 1]) {
    const z = s * 34, x = px + face * 0.75;
    for (const y of [26, 27.4, 28.8]) for (let i = 0; i < 5; i++) k.add(hot, new T.SphereGeometry(0.3, 10, 8), new T.Matrix4().makeScale(0.55, 0.9, 1).setPosition(x, y, z - 1.9 + i * 0.95));
    halo(x + face * 0.6, 27.4, z, 46, 0.75);
    const l = new T.SpotLight(0xeef3ff, 25000, 0, 1.0, 0.7, 2); l.position.set(x, 28, z); l.target.position.set(-face * 6, 0, z * 0.45);
    if (!small || s > 0) { l.castShadow = true; l.shadow.mapSize.setScalar(small ? 1024 : 2048); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.06; l.shadow.radius = 4; l.shadow.camera.near = 6; l.shadow.camera.far = 170; }
    scene.add(l, l.target);
  }
  // Last light in the west, and warm lamps at the school doors
  const west = new T.DirectionalLight(0xff9d78, 0.42); west.position.set(-90, 26, 60); scene.add(new T.HemisphereLight(0x44588f, 0x1c1a16, 1.15), west);
  for (const [x, y, z, power] of [[0, 6.5, 207, 260], [-22, 5, 220, 120], [22, 5, 220, 120], [31, 1.2, 240, 45], [-46, 7, 226, 130], [46, 7, 226, 130]]) { const l = new T.PointLight(0xffc88c, power, 46, 2); l.position.set(x, y, z); scene.add(l); }
  for (const x of [-58, -19, 19, 58]) { k.cyl(M.iron, 0.07, 0.1, 6, x, 0, 244, 8); k.box(M.iron, 0.9, 0.12, 0.3, x, 6, 244.3); k.box(M.bulb, 0.6, 0.05, 0.22, x, 5.94, 244.4); halo(x, 5.9, 244.5, 6, 0.6, 0xffcf98); }
  for (const x of [-22, 22]) { const l = new T.SpotLight(0xffc88c, 900, 60, 1.25, 1, 2); l.position.set(x, 9, 246); l.target.position.set(x * 0.5, 0, 254); scene.add(l, l.target); }

  crowd(scene, small);

  // The scoreboard shows the real time in Oxford
  const board = document.createElement("canvas"); board.width = 512; board.height = 200;
  const face = new T.CanvasTexture(board); face.colorSpace = T.SRGBColorSpace;
  const screen = new T.Mesh(new T.PlaneGeometry(4.4, 1.7), new T.MeshBasicMaterial({ map: face, color: new T.Color(2.4, 2.4, 2.4), fog: false })); screen.position.set(0, 6.3, -99.94); scene.add(screen);
  const SEG = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"], BAR = { a: [8, 0, 44, 11], b: [49, 6, 11, 62], c: [49, 76, 11, 62], d: [8, 133, 44, 11], e: [0, 76, 11, 62], f: [0, 6, 11, 62], g: [8, 66, 44, 11] };
  function setTime(h, m) {
    const c = board.getContext("2d"); c.fillStyle = "#0b0a0a"; c.fillRect(0, 0, 512, 200);
    const s = `${h % 12 || 12}`.padStart(2, " ") + `${m}`.padStart(2, "0");
    [...s].forEach((ch, i) => { const x = 72 + i * 88 + (i > 1 ? 34 : 0); for (const q in BAR) { c.fillStyle = ch !== " " && SEG[ch].includes(q) ? "#ff9a2a" : "#1d1511"; const b = BAR[q]; c.fillRect(x + b[0], 28 + b[1], b[2], b[3]); } });
    c.fillStyle = "#ff9a2a"; c.fillRect(248, 68, 13, 13); c.fillRect(248, 118, 13, 13); face.needsUpdate = true;
  }
  k.build(scene);
  return { scene, setTime, exposure: 1.35 };
}
