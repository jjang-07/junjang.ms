// Pickleball courts at sunset, from Jun's photos: blue courts, black windscreen, rolling nets, tall trees and a pink sky.
import * as T from "three";
import { Kit, random, canvasTexture } from "./kit.js";
import { weather } from "./surfaces.js";
import { leafy, leafSpray, barkMaterial, trunk, limb, Bunch } from "./trees.js";

const V = (x, y, z) => new T.Vector3(x, y, z), SUN = V(-0.3, 0.16, -0.94).normalize();
const BACK = -10.5, SIDE = 16.5, TOP = 3.05, GATE = [0.9, 2.3], PRINT = [5.75, 1.74];

function sunset(scene) {
  scene.add(new T.Mesh(new T.SphereGeometry(600, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN } },
    vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 sun;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(.8,.6,-.6,.8)*p*2.07+7.1;a*=.5;}return s;}
      void main(){
        vec3 v=normalize(d); float y=max(v.y,0.), west=dot(normalize(v.xz+1e-4),normalize(sun.xz))*.5+.5, w=west*west;
        vec3 c=mix(vec3(.46,.30,.44),vec3(1.75,.62,.26),w);
        c=mix(c,mix(vec3(.34,.34,.60),vec3(.86,.46,.50),w),smoothstep(.05,.45,y)); c=mix(c,vec3(.27,.34,.66),smoothstep(.22,.8,y));
        vec2 p=v.xz/(y+.2)*3.1; p=mat2(.92,.39,-.39,.92)*p; p+=1.5*vec2(fbm(p*.6+3.),fbm(p*.6+11.));   // rippled bands of cloud
        float k=fbm(p*vec2(.8,2.1)), f=smoothstep(.34,.6,k)*smoothstep(.0,.10,y);
        vec3 lit=mix(vec3(.85,.40,.50),vec3(2.2,.82,.36),w*(1.-smoothstep(.1,.9,y))), under=mix(vec3(.38,.30,.50),vec3(.95,.44,.42),w);
        c=mix(c,mix(under,lit,smoothstep(.44,.72,k)),f*.85);
        c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.35)*.56;
        gl_FragColor=vec4(max(c,0.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })));
}

export async function buildCourts(renderer, M, small) {
  const scene = new T.Scene(), k = new Kit(), r = random(88);
  scene.fog = new T.Fog(new T.Color(0.50, 0.36, 0.36), 45, 420);
  sunset(scene);
  const bake = new T.PMREMGenerator(renderer), mirror = new T.Scene(); sunset(mirror);
  const rim = new T.Mesh(new T.CylinderGeometry(200, 200, 110, 40, 1, true), new T.MeshBasicMaterial({ color: 0x20261a, side: T.BackSide })); rim.position.y = 5; mirror.add(rim);
  scene.environment = bake.fromScene(mirror, 0.02, 0.1, 900).texture; bake.dispose(); scene.environmentIntensity = 2.1;
  const glow = new T.DirectionalLight(0xffb79c, 1.7); glow.position.set(-9, 30, -8); // soft light straight from the sky
  glow.castShadow = true; glow.shadow.mapSize.setScalar(small ? 1024 : 2048); glow.shadow.radius = 9; glow.shadow.bias = -0.0005; glow.shadow.normalBias = 0.03;
  Object.assign(glow.shadow.camera, { left: -20, right: 20, top: 16, bottom: -16, near: 5, far: 60 });
  scene.add(glow, new T.HemisphereLight(0xe0b7bd, 0x4a4f5c, 0.9));

  // Court surface: gritty paint, green around blue, white lines
  const paint = (color, opt) => weather(new T.MeshStandardMaterial({ color, roughness: 0.78 }), { vary: 0.16, patch: 0.35, bump: 0.0025, size: 70, ...opt });
  const green = paint(0x5d7466), blue = paint(0x2a5a9c), white = paint(0xd9dcdc, { vary: 0.22, patch: 2 });
  const flat = (mat, w, d, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); };
  flat(green, SIDE * 2 + 0.6, 24, 0, 0, 1.2); flat(M.asphalt, 160, 70, 0, -0.05, 48); flat(weather(new T.MeshStandardMaterial({ color: 0x3f4a28, roughness: 1 }), { vary: 0.7, patch: 0.3, bump: 0.04, size: 18 }), 400, 300, 0, -0.08, -60);
  const nets = [];
  for (const x of [-9.5, 0, 9.5]) {
    const L = 13.41, W = 6.1, b = 0.05, K = 2.13;
    flat(blue, W, L, x, 0.004, 0);
    for (const s of [-1, 1]) { flat(white, W, b, x, 0.008, s * (L / 2 - b / 2)); flat(white, b, L, x + s * (W / 2 - b / 2), 0.008, 0); flat(white, W, b, x, 0.008, s * K); flat(white, b, L / 2 - K, x, 0.008, s * (K + (L / 2 - K) / 2)); }
    nets.push(x);
  }

  // Rolling nets: black steel base on wheels, white posts and tape, black mesh
  const mesh = canvasTexture(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = "#fff"; c.fillRect(0, 0, 9, 64); c.fillRect(0, 0, 64, 9); }, { repeat: [0.045, 0.045] });
  const netting = new T.MeshStandardMaterial({ color: 0x0c0d10, map: mesh, transparent: true, side: T.DoubleSide, depthWrite: false, roughness: 0.9 });
  const steel = new T.MeshStandardMaterial({ color: 0x17181b, roughness: 0.45, metalness: 0.4 }), tape = new T.MeshStandardMaterial({ color: 0xdedcda, roughness: 0.7 }), rubber = new T.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.9 });
  const tube = (mat, a, b, rad, n = 8) => { const d = b.clone().sub(a), L = d.length(); k.add(mat, new T.CylinderGeometry(rad, rad, L, n), new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).setPosition(a.clone().lerp(b, 0.5))); };
  for (const x of nets) {
    const w = 3.35, n = 24, top = (t) => 0.86 + 0.055 * (2 * t - 1) ** 2, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const t = i / n, X = -w + 2 * w * t, sway = Math.sin(t * 9 + x) * 0.012; pos.push(X, 0.13, sway, X, top(t) - 0.02, 0); uv.push(X, 0.13, X, top(t)); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    k.add(netting, g, new T.Matrix4().setPosition(x, 0, 0));
    for (let i = 0; i < n; i++) tube(tape, V(x - w + (2 * w * i) / n, top(i / n), 0), V(x - w + (2 * w * (i + 1)) / n, top((i + 1) / n), 0), 0.028, 6);
    k.box(steel, 2 * w, 0.045, 0.06, x, 0.09, 0);
    for (const s of [-1, 1]) {
      k.box(tape, 0.05, 0.84, 0.05, x + s * w, 0.1, 0); k.box(steel, 0.055, 0.045, 1.1, x + s * w, 0.09, 0); tube(steel, V(x + s * w, 0.5, 0), V(x + s * (w - 0.35), 0.11, 0), 0.014);
      for (const e of [-0.5, 0.5]) { k.add(rubber, new T.CylinderGeometry(0.042, 0.042, 0.03, 14).rotateZ(Math.PI / 2), new T.Matrix4().setPosition(x + s * w, 0.042, e)); k.box(steel, 0.05, 0.05, 0.05, x + s * w, 0.06, e); }
    }
    k.box(steel, 0.05, 0.75, 0.03, x, 0.11, 0);
  }

  // Fence with a black windscreen that sags a little between the ties
  const pipe = new T.MeshStandardMaterial({ color: 0x7c8084, roughness: 0.5, metalness: 0.55 });
  const cloth = weather(new T.MeshStandardMaterial({ color: 0x2b2b31, roughness: 0.82, side: T.DoubleSide }), { vary: 0.35, patch: 0.8, bump: 0.002, size: 60 });
  const link = canvasTexture(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = "#fff"; c.lineWidth = 11; c.beginPath(); c.moveTo(0, 0); c.lineTo(128, 128); c.moveTo(128, 0); c.lineTo(0, 128); c.stroke(); }, { repeat: [0.09, 0.09] });
  const wire = new T.MeshStandardMaterial({ color: 0x8b9094, map: link, transparent: true, side: T.DoubleSide, depthWrite: false, roughness: 0.5, metalness: 0.4 });
  const at = (x, z, ry) => new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
  function fence(m, a, b, screen, seed) { // along local x, facing +z
    const L = b - a, posts = Math.max(1, Math.round(L / 3));
    k.at(m, () => {
      for (let i = 0; i <= posts; i++) { k.cyl(pipe, 0.032, 0.032, TOP, a + (L * i) / posts, 0, -0.05, 10); k.add(pipe, new T.SphereGeometry(0.042, 10, 6), new T.Matrix4().setPosition(a + (L * i) / posts, TOP, -0.05)); }
      tube(pipe, V(a, TOP - 0.05, -0.05), V(b, TOP - 0.05, -0.05), 0.022);
      const net = new T.PlaneGeometry(L, TOP - 0.1), nu = net.attributes.uv; for (let i = 0; i < nu.count; i++) nu.setXY(i, nu.getX(i) * L, nu.getY(i) * TOP);
      k.add(wire, net, new T.Matrix4().setPosition((a + b) / 2, TOP / 2, -0.02));
      if (!screen) return;
      const nx = Math.ceil(L * 9), g = new T.PlaneGeometry(L - 0.12, TOP - 0.22, nx, 20), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const X = p.getX(i) + L / 2, v = p.getY(i) / (TOP - 0.22) + 0.5, u = ((X * posts) / L) % 1, belly = Math.sin(u * Math.PI);
        const calm = m.elements[0] > 0.9 ? T.MathUtils.clamp((Math.abs(X + a - PRINT[0]) - 1.3) / 1.2, 0, 1) : 1; // flat where the photo hangs
        p.setZ(i, 0.02 + calm * (0.08 * belly * Math.sin(v * Math.PI) + 0.03 * Math.sin(X * 3.1 + v * 5 + seed) * (0.4 + v) + 0.045 * Math.sin((X * 1.3 - v * 2.6 + seed) * 2.4) * belly));
        p.setY(i, p.getY(i) - (1 - Math.abs(2 * u - 1)) * 0.05 * v);
      }
      g.computeVertexNormals(); k.add(cloth, g, new T.Matrix4().setPosition((a + b) / 2, TOP / 2 + 0.03, 0));
    });
  }
  fence(at(0, BACK, 0), -SIDE, GATE[0], true, 1); fence(at(0, BACK, 0), GATE[1], SIDE, true, 5);
  fence(at(-SIDE, 0, Math.PI / 2), -12, -BACK, true, 9); fence(at(SIDE, 0, -Math.PI / 2), BACK, 12, true, 3);
  fence(at(0, BACK, 0), GATE[0] + 0.12, GATE[1] - 0.12, false, 0); tube(pipe, V(GATE[0] + 0.1, 1.05, BACK - 0.04), V(GATE[1] - 0.1, 1.05, BACK - 0.04), 0.02); k.box(pipe, 0.16, 0.06, 0.08, GATE[1] - 0.2, 1.1, BACK);

  // The photo: a big matte print held up with four clips
  const photo = await new T.TextureLoader().loadAsync(new URL("../assets/pickleball.webp", import.meta.url).href); photo.colorSpace = T.SRGBColorSpace; photo.anisotropy = 16;
  const PW = 2.12, PH = PW * 0.75, bend = (w, h, z) => { const g = new T.PlaneGeometry(w, h, 24, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / PW, y = p.getY(i) / PH; p.setZ(i, z + 0.05 * Math.max(0, -y) ** 2 * (1 + 3 * x * x) + 0.006 * Math.sin(x * 7)); } g.computeVertexNormals(); return g; };
  const hang = (g, mat) => { const m = new T.Mesh(g, mat); m.position.set(PRINT[0], PRINT[1], BACK + 0.07); m.rotation.z = -0.012; m.castShadow = m.receiveShadow = true; scene.add(m); };
  hang(bend(PW + 0.14, PH + 0.14, 0), new T.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.8, side: T.DoubleSide, emissive: 0xe6dccb, emissiveIntensity: 0.3 }));
  hang(bend(PW, PH, 0.004), new T.MeshStandardMaterial({ map: photo, roughness: 0.65, emissive: 0xfff0dc, emissiveMap: photo, emissiveIntensity: 0.72 }));
  for (const e of [-0.94, -0.32, 0.32, 0.94]) { k.box(steel, 0.075, 0.05, 0.04, PRINT[0] + e, PRINT[1] + PH / 2 + 0.035 - e * 0.012, BACK + 0.07); for (const q of [-0.022, 0.022]) tube(pipe, V(PRINT[0] + e + q, PRINT[1] + PH / 2 + 0.07 - e * 0.012, BACK + 0.09), V(PRINT[0] + e + q * 0.5, PRINT[1] + PH / 2 + 0.14 - e * 0.012, BACK + 0.09), 0.004, 5); }

  // Paddles and a couple of balls
  const face = (color) => new T.MeshStandardMaterial({ color, roughness: 0.6 }), charcoal = face(0x23262a), teal = face(0x2f9c8d), black = face(0x121315), grip = face(0xc9c6bf);
  const paddle = (m, edge, handle) => k.at(m, () => {
    const s = (w, h, q) => { const o = new T.Shape(); o.moveTo(-w + q, -h); o.lineTo(w - q, -h); o.quadraticCurveTo(w, -h, w, -h + q); o.lineTo(w, h - q); o.quadraticCurveTo(w, h, w - q, h); o.lineTo(-w + q, h); o.quadraticCurveTo(-w, h, -w, h - q); o.lineTo(-w, -h + q); o.quadraticCurveTo(-w, -h, -w + q, -h); return o; };
    k.extrude(edge, s(0.098, 0.138, 0.05), 0.013, 0, 0.27, 0, 8); k.extrude(charcoal, s(0.091, 0.131, 0.046), 0.016, 0, 0.27, -0.0015, 8);
    k.cyl(handle, 0.017, 0.016, 0.14, 0, 0, 0.0065, 12); k.cyl(edge, 0.019, 0.019, 0.012, 0, 0, 0.0065, 12);
  });
  const lean = (x, z, ry, rx, rz, y = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, "YXZ")).setPosition(x, y, z);
  paddle(lean(7.12, BACK + 0.24, 0.1, -0.36, 0.1), teal, grip); paddle(lean(7.46, BACK + 0.26, -0.15, -0.38, -0.12), black, black);
  paddle(lean(1.9, 3.2, 0.7, -Math.PI / 2, 0, 0.012), teal, grip);
  const dots = canvasTexture(256, 128, (c) => { c.fillStyle = "#d8e34a"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#4b5216"; for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const y = 20 + j * 29; c.beginPath(); c.ellipse(i * 28.4 + (j % 2) * 14 + 8, y, 6 / Math.max(0.45, Math.sin((y / 128) * 3.14)), 6, 0, 0, 6.3); c.fill(); } });
  const ball = new T.MeshStandardMaterial({ map: dots, roughness: 0.5 });
  for (const [x, z] of [[2.35, 2.9], [7.0, BACK + 0.45], [-3.6, -1.1], [4.9, -7.6]]) k.add(ball, new T.SphereGeometry(0.037, 20, 14).rotateX(1 + x), new T.Matrix4().setPosition(x, 0.045, z));

  // Light poles, a utility pole and its lines
  const wood = new T.MeshStandardMaterial({ color: 0x3a2f29, roughness: 1 }), lamp = new T.MeshStandardMaterial({ color: 0xb9bcbd, roughness: 0.35, metalness: 0.5, side: T.DoubleSide });
  for (const [x, z] of [[-7.6, -13], [8.8, -17]]) {
    k.cyl(pipe, 0.06, 0.1, 8, x, 0, z, 12); k.box(pipe, 1.5, 0.07, 0.07, x, 7.9, z);
    for (const e of [-0.6, 0, 0.6]) k.add(lamp, new T.CylinderGeometry(0.1, 0.27, 0.42, 18, 1, true).rotateX(-0.95), new T.Matrix4().setPosition(x + e, 8.0, z + 0.24));
  }
  k.cyl(wood, 0.11, 0.16, 11, -15.5, 0, -15.5, 10); k.box(wood, 1.9, 0.1, 0.1, -15.5, 10.2, -15.5); k.cyl(pipe, 0.22, 0.22, 0.65, -15.15, 8.4, -15.4, 16); k.cyl(wood, 0.1, 0.14, 9.4, 21, 0, -23, 10);
  for (const [y1, y2, o] of [[10.4, 9.2, -0.8], [10.4, 9.1, 0.8], [8.3, 7.7, 0], [7.2, 6.6, 0]]) { let p = null; for (let i = 0; i <= 16; i++) { const t = i / 16, q = V(-15.5 + o + (36.5 - o) * t, y1 + (y2 - y1) * t - 4 * t * (1 - t) * 0.9, -15.5 - 7.5 * t); if (p) tube(rubber, p, q, 0.013, 4); p = q; } }

  // Tall summer trees: a big stand on the left, lower on the right
  const bark = barkMaterial([46, 40, 35], 41), leaf = new Bunch(leafy(leafSpray(), 0.12, SUN), 3, 51), pine = new Bunch(leaf.mat, 3, 52), brush = new Bunch(leaf.mat, 3, 53);
  leaf.mat.color.setRGB(0.42, 0.95, 0.5); leaf.mat.envMap = scene.environment; leaf.mat.envMapIntensity = 0.75; leaf.mat.roughness = 1; // green, but nearly a silhouette
  for (let i = 0; i < (small ? 80 : 135); i++) {
    const x = -52 + r() * 108, row = r(), z = -21 - row * 26 - Math.max(0, x) * 0.25, H = (x < -6 ? 14 : x < 3 ? 11.5 : 8.5) + r() * 4 + row * 3, isPine = r() < 0.2, h = isPine ? H + 2.5 : H, rad = 0.16 + r() * 0.18;
    const mid = trunk(k, bark, x, z, h * 0.96, rad, 700 + i, { sides: 7, rows: 4, flute: 0.05, lean: 1 }), n = isPine ? 12 : small ? 22 : 30;
    for (let j = 0; j < n; j++) {
      const t = isPine ? 0.62 + (j / n) * 0.38 : 0.2 + (j / n) * 0.8, a = j * 2.4 + r(), R = isPine ? 1.9 * (1.1 - t * 0.6) : (0.7 + 3.1 * Math.sin(Math.min(1, (t - 0.12) * 1.12) * Math.PI) ** 0.7), a0 = mid(t * 0.97), p = a0.clone().add(V(Math.cos(a) * R * (0.5 + r() * 0.6), (r() - 0.4) * 1.1, Math.sin(a) * R * (0.5 + r() * 0.6)));
      if (j % 3 === 0) limb(k, bark, a0, p, rad * 0.3, 4);
      const size = (isPine ? 1.6 : 2.3) + r() * 1.2, shade = 0.2 + t * 0.2;
      (isPine ? pine : leaf).add(p, size, shade); if (!isPine) leaf.add(p.clone().add(V((r() - 0.5) * 2, (r() - 0.5) * 1.6, (r() - 0.5) * 2)), size * 0.8, shade);
    }
  }
  for (let i = 0; i < (small ? 260 : 480); i++) { const x = -52 + r() * 108; brush.add(V(x, 0.4 + r() * 3.6, -17.5 - r() * 9 - Math.max(0, x) * 0.2), 1.6 + r() * 1.7, 0.3, 1.2); }
  k.add(new T.MeshStandardMaterial({ color: 0x10150c, roughness: 1, side: T.DoubleSide }), new T.PlaneGeometry(190, 11), new T.Matrix4().setPosition(0, 4.5, -56));
  for (const b of [leaf, pine, brush]) b.build(scene, false);
  k.build(scene);
  return { scene, setTime() {}, day: true, exposure: 1.45 };
}
