// Ties everything together: page scroll -> camera position -> one drawn frame.
import * as T from "three";
import { materials } from "./kit.js";
import { createFinish } from "./finish.js";
import { buildTown, sky, TOWER, CAFE_AT } from "./town.js";
import { loadModel } from "./model.js";
import { buildCafe, TABLE, DOOR, PAPER, BOOK, SHELF } from "./cafe.js";

const V = (x, y, z) => new T.Vector3(x, y, z);
const inCafe = (x, y, z) => V(x, y, z).applyMatrix4(CAFE_AT);
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const { x: tx, z: tz } = TABLE;

// Where the camera stands (p) and looks (l) at each stop on the page.
const STOPS = {
  above: { p: V(-1.5, 8.2, 121), l: V(0, 10.6, 0), fov: 36 },
  college: { p: V(1.5, 7, 86), l: V(-9, 6.6, 40), fov: 42 },
  friday: { p: V(-2, 14.5, 76), l: V(46, 17, -40), fov: 40 },
  table: { p: V(3.4, 2.3, 55), l: V(11.6, 2.1, 43.5), fov: 44 },
  print: { p: V(18.5, 2.3, 32), l: V(0, 9, 6), fov: 50 },
  clock: { p: V(10.5, 15.6, 25), l: V(0, 20.6, 6), fov: 40 },
  who: { p: V(3, 2.6, 88), l: V(-16, 15, 118), fov: 52 },
  street: { p: V(-6.5, 2.2, 108.5), l: V(13, 4.6, 104), fov: 54 },
  projects: { p: inCafe(tx + 0.12, 1.32, tz + 1.12), l: inCafe(tx, 0.9, tz - 0.2), fov: 44 },
  experience: { p: inCafe(-0.7, 1.75, -8.1), l: inCafe(-0.9, 2.35, -14), fov: 46 },
  awards: { p: inCafe(SHELF.x - 0.05, 1.68, -10.7), l: inCafe(SHELF.x, 1.62, SHELF.z), fov: 46 },
  publications: { p: inCafe(PAPER.x, 1.86, PAPER.z + 0.56), l: inCafe(PAPER.x, 0.76, PAPER.z + 0.03), fov: 40 },
  interests: { p: inCafe(BOOK.x, 1.62, BOOK.z + 0.56), l: inCafe(BOOK.x, 0.78, BOOK.z + 0.05), fov: 38 },
  end: { p: V(-2.5, 13.5, 121), l: V(0, 9, 0), fov: 44 },
};
// Points to pass through on the way from one stop to the next.
const VIA = {
  "table>print": [{ p: V(5, 2.4, 43), l: V(6, 6, 22) }, { p: V(8.5, 2.35, 33.5), l: V(3, 8, 10) }],
  "clock>who": [{ p: V(3, 15, 52), l: V(-14, 13, 60) }],
  "street>projects": [{ p: inCafe(DOOR, 1.8, 5), l: inCafe(DOOR, 1.8, -5) }, { p: inCafe(DOOR, 1.62, 0.3), l: inCafe(1.9, 1.4, -6) }, { p: inCafe(2, 1.5, -1.6), l: inCafe(tx, 1, tz) }],
  "projects>experience": [{ p: inCafe(0.9, 1.7, -4.6), l: inCafe(0, 1.9, -11) }],
  "experience>awards": [{ p: inCafe(2.2, 1.78, -9.6), l: inCafe(3.2, 1.8, -14) }],
  "awards>publications": [{ p: inCafe(3.1, 1.85, -9.4), l: inCafe(2.2, 1.0, -9.8) }],
  "interests>end": [{ p: inCafe(0.7, 1.7, -5.6), l: inCafe(1.2, 1.7, 0) }, { p: inCafe(DOOR, 1.75, -0.6), l: inCafe(DOOR, 1.9, 8) }, { p: inCafe(DOOR, 2, 3), l: inCafe(0, 3, 14) }, { p: V(-1, 7, 118), l: V(-1, 7, 60) }],
};

export async function start({ canvas, sections, print }) {
  // Add ?old to the address to see the town from before Blender
  const old = location.search.includes("old");
  const load = (name) => (old ? null : loadModel(name, innerWidth < 800).catch((err) => { console.warn(`Using the simpler ${name}.`, err); return null; }));
  const models = Promise.all([load("courthouse"), load("street")]);
  await Promise.all(["700 60px 'Hanken Grotesk'", "600 40px 'Hanken Grotesk'", "400 40px 'Libre Caslon Text'", "700 40px 'Libre Caslon Text'"].map((f) => document.fonts.load(f).catch(() => {})));
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 1.5;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;

  const scene = new T.Scene();
  scene.fog = new T.Fog(new T.Color(0.45, 0.33, 0.44), 100, 700);
  const camera = new T.PerspectiveCamera(45, 1, 0.05, 700);
  const hemi = new T.HemisphereLight(0xcfc4dc, 0x86695a, 1.1);
  const sun = new T.DirectionalLight(0xffb48a, 5);
  sun.position.set(-80, 72, 130); sun.target.position.set(0, 0, 50);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 78, bottom: -70, near: 10, far: 320 });
  scene.add(hemi, sun, sun.target);

  // Reflected light: the sky outside, and a warm room with bright windows inside
  const bake = new T.PMREMGenerator(renderer);
  const outside = new T.Scene(); sky(outside);
  const ground = new T.Mesh(new T.CircleGeometry(380, 40), new T.MeshBasicMaterial({ color: 0x4a4034 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -2; outside.add(ground);
  scene.environment = bake.fromScene(outside, 0.01, 0.1, 900).texture; scene.environmentIntensity = 1.25;
  const inside = new T.Scene(), block = (c, w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(...c), side: T.DoubleSide })); m.position.set(x, y, z); inside.add(m); };
  block([0.035, 0.036, 0.03], 14, 4.2, 12, 0, 0.6, 0); block([0.06, 0.04, 0.028], 14, 0.1, 12, 0, -1.4, 0);
  for (const z of [-4, -1.4, 1.4, 4]) block([1.1, 0.8, 0.72], 0.1, 2.4, 2, -6.8, 0.8, z);
  for (const [x, z] of [[-3, -3], [0, 2], [3, -2], [4, 3], [-2, 4]]) block([9, 5.6, 2.8], 0.35, 0.2, 0.35, x, 2.3, z);
  const roomEnv = bake.fromScene(inside, 0.02).texture; bake.dispose();

  const M = materials();
  const [model, street] = await models;
  const town = buildTown(scene, M, model, street);

  // Laptop screen: shows whichever project is picked in the list
  const lap = document.createElement("canvas"); lap.width = 1280; lap.height = 800;
  const lapTex = new T.CanvasTexture(lap); lapTex.colorSpace = T.SRGBColorSpace; lapTex.anisotropy = 8;
  let dirty = true;
  function show({ name, line, icon, bg }) {
    const x = lap.getContext("2d");
    x.fillStyle = bg; x.fillRect(0, 0, 1280, 800);
    x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(0, 0, 1280, 44);
    if (icon?.complete && icon.naturalWidth) {
      const s = Math.min(320 / icon.naturalWidth, 250 / icon.naturalHeight), w = icon.naturalWidth * s * (icon.naturalWidth > icon.naturalHeight * 2 ? 1.5 : 1), h = (w * icon.naturalHeight) / icon.naturalWidth;
      x.drawImage(icon, 640 - w / 2, 280 - h / 2, w, h);
    }
    x.fillStyle = "#fff6e4"; x.textAlign = "center";
    x.font = "700 92px 'Hanken Grotesk', Arial, sans-serif"; x.fillText(name, 640, 560);
    x.font = "500 42px 'Hanken Grotesk', Arial, sans-serif"; x.fillText(line, 640, 650);
    lapTex.needsUpdate = true; dirty = true;
  }

  const cafe = buildCafe(scene, M, CAFE_AT, { screen: lapTex, env: roomEnv, street });

  const finish = createFinish(renderer);

  // ---- Layout: match the 3D courthouse to the one in the old photo ----
  const stops = sections.map((el) => ({ el, name: el.dataset.stop }));
  let W = 0, H = 0, hero = { zoom: 1, sx: 0, sy: 0 };
  const proj = new T.Vector3();
  function fovFor(f) { return W / H < 0.8 ? f * 1.38 : W / H < 1.2 ? f * 1.15 : f; }
  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 800 ? 1.5 : 1.75));
    renderer.setSize(W, H, false); finish.size(W, H, renderer.getPixelRatio(), W < 800);
    camera.aspect = W / H;
    const y0 = scrollY;
    stops.forEach((s) => { const b = s.el.getBoundingClientRect(); s.a = b.top + y0; s.b = s.a + Math.max(0, b.height - innerHeight); });
    // Two landmarks in the photo, as fractions of its width and height
    const b = print.getBoundingClientRect(), top = b.top - print.closest(".pin").getBoundingClientRect().top;
    const A = { x: b.left + b.width * 0.487, y: top + b.height * 0.2554 }, B = { x: b.left + b.width * 0.487, y: top + b.height * 0.8208 };
    const s = STOPS.print;
    camera.clearViewOffset(); camera.zoom = 1; camera.fov = fovFor(s.fov); camera.position.copy(s.p); camera.lookAt(s.l); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const px = (v) => { proj.copy(v).project(camera); return { x: ((proj.x + 1) / 2) * W, y: ((1 - proj.y) / 2) * H }; };
    const a = px(V(TOWER.x, TOWER.top - 1, TOWER.z)), c = px(V(TOWER.x, 0.3, 15));
    const zoom = (B.y - A.y) / (c.y - a.y);
    hero = { zoom, sx: A.x - (W / 2 + (a.x - W / 2) * zoom), sy: A.y - (H / 2 + (a.y - H / 2) * zoom) };
    dirty = true;
  }

  // How far to slide the picture so it isn't behind the text panel
  function shift(name) {
    if (name === "print") return hero;
    if (name === "above") return { zoom: 1, sx: 0, sy: -H * 0.07 };
    const wide = W >= 860;
    if (name === "end") return { zoom: 1, sx: 0, sy: wide ? H * 0.08 : H * 0.1 };
    return wide ? { zoom: 1, sx: W * 0.13, sy: 0 } : { zoom: { experience: 0.68, awards: 0.8, publications: 0.56, interests: 0.6 }[name] ?? 1, sx: 0, sy: -H * 0.23 };
  }

  const P = new T.Vector3(), L = new T.Vector3(), mix = T.MathUtils.lerp;
  const curves = new Map();
  function curve(a, b) {
    const key = `${a}>${b}`;
    if (!curves.has(key)) {
      const pts = [STOPS[a], ...(VIA[key] || []), STOPS[b]];
      curves.set(key, ["p", "l"].map((q) => new T.CatmullRomCurve3(pts.map((v) => v[q]), false, "centripetal")));
    }
    return curves.get(key);
  }

  let at = scrollY, look = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, current = "", reach = 1.5;
  function pose(y) {
    let i = 0;
    while (i < stops.length - 1 && y >= stops[i + 1].a) i++;
    const s = stops[i], n = stops[i + 1];
    let t = 0;
    if (n && y > s.b) t = smooth(Math.min(1, (y - s.b) / (n.a - s.b)));
    const from = STOPS[s.name], to = n ? STOPS[n.name] : from, S = shift(s.name), E = n ? shift(n.name) : S;
    if (n) { const [p, l] = curve(s.name, n.name); p.getPoint(t, P); l.getPoint(t, L); } else { P.copy(from.p); L.copy(from.l); }
    const local = P.clone().applyMatrix4(CAFE_INV), away = Math.hypot(local.x - DOOR, local.z);
    // Start drawing as far out as is safe. Too close, and surfaces a few cm apart flicker from a distance.
    const high = T.MathUtils.clamp((P.y - 9) * 0.6, 0.4, 8);
    camera.near = mix(0.05, high, T.MathUtils.smoothstep(away, 9, 16));
    camera.fov = fovFor(mix(from.fov, to.fov, t));
    camera.zoom = mix(S.zoom, E.zoom, t);
    camera.setViewOffset(W, H, -mix(S.sx, E.sx, t), -mix(S.sy, E.sy, t), W, H);
    current = t < 0.5 ? s.name : n.name;

    if (i === 0) { // a slow drift while the visitor reads, fading out as they scroll
      const k = (1 - t) ** 2, a = performance.now() / 1000;
      P.x += Math.sin(a * 0.07) * 2.2 * k; P.y += Math.sin(a * 0.05) * 0.6 * k; dirty = true;
    }
    camera.position.copy(P); camera.lookAt(L);
    const sway = P.distanceTo(L) * 0.022;
    if (current !== "print") { camera.translateX(aim.x * sway * 1.6); camera.translateY(-aim.y * sway); camera.lookAt(L); }

    // Inside the café the evening light fades and the lamps take over
    const inside = T.MathUtils.smoothstep(-local.z, -1.5, 2.5) * (Math.abs(local.x) < 6 ? 1 : 0);
    hemi.intensity = mix(0.95, 0.22, inside); sun.intensity = mix(4.2, 3, inside); reach = mix(1.5, 0.3, inside); renderer.toneMappingExposure = mix(1.4, 1.5, inside);
    const near = 1 - T.MathUtils.smoothstep(away, 3, 8);
    cafe.door.rotation.y = 1.75 * (Math.abs(local.x - DOOR) < 3 ? T.MathUtils.smoothstep(near, 0, 0.55) : 0);
    return inside;
  }
  const CAFE_INV = CAFE_AT.clone().invert();

  function setClock() {
    const [h, m] = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "numeric", hourCycle: "h23" }).format(new Date()).split(":").map(Number);
    town.setTime(h, m); dirty = true;
  }
  setClock();
  const clockTimer = setInterval(setClock, 10000);

  addEventListener("resize", layout);
  new ResizeObserver(layout).observe(document.body);
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => { aim.tx = e.clientX / innerWidth - 0.5; aim.ty = e.clientY / innerHeight - 0.5; });

  layout();
  let live = true, last = 0;
  function frame(now) {
    if (!live) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const ease = 1 - Math.exp(-dt * 5), before = at;
    at += (scrollY - at) * ease;
    if (Math.abs(scrollY - at) < 0.4) at = scrollY;
    const ax = aim.x, ay = aim.y;
    aim.x += ((aim.tx || 0) - aim.x) * ease * 0.6; aim.y += ((aim.ty || 0) - aim.y) * ease * 0.6;
    const inside = pose(at);
    const moving = Math.abs(at - before) > 0.01 || Math.abs(ax - aim.x) + Math.abs(ay - aim.y) > 0.0002;
    if (W && H && (dirty || moving || inside > 0.5)) { cafe.tick(now / 1000); finish.render(scene, camera, reach); dirty = false; }
  }
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  pose(at); finish.render(scene, camera, reach);
  requestAnimationFrame(frame);

  return {
    show, layout,
    stop() { live = false; clearInterval(clockTimer); renderer.dispose(); },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, current }),
    snap() { at = scrollY; dirty = true; },
  };
}
