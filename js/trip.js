// "Off the clock": one scroll that teleports between places. Each place is its own 3D world, loaded when needed.
import * as T from "three";
import { materials } from "./kit.js";
import { createFinish } from "./finish.js";
import { loadModel } from "./model.js";
import { buildTown } from "./town.js";
import { evening } from "./evening.js";
import { buildFriday } from "./friday.js";
import { buildRowan } from "./rowan.js";
import { buildCourts } from "./courts.js";

const V = (x, y, z) => new T.Vector3(x, y, z);
const { lerp: mix, smoothstep, clamp } = T.MathUtils;
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);

// Where the camera stands (p) and looks (l). `in` and `out` are where a teleport arrives from and leaves toward.
const STOPS = {
  square: { world: "square", p: V(-2.5, 9, 66), l: V(0, 13.5, 0), fov: 44, out: { p: V(-4, 24, 22), l: V(0, 34, -60) } },
  rowan: { world: "rowan", p: V(0.25, 1.75, 23), l: V(0, 4.3, 0), fov: 50, in: { p: V(0, 2.2, 84), l: V(0, 3.4, 0) } },
  woods: { world: "rowan", p: V(-14.9, 1.7, -48), l: V(-14.6, 3.1, -78), fov: 56, out: { p: V(-15, 2.2, -86), l: V(-15, 3.4, -130) } },
  school: { world: "friday", p: V(-7, 1.9, 261), l: V(5, 7.4, 212), fov: 56, in: { p: V(-6, 14, 350), l: V(0, 8, 214) } },
  field: { world: "friday", p: V(-9, 19, 88), l: V(4, 0.5, -6), fov: 50 },
  homecoming: { world: "friday", p: V(-15, 2.1, 13), l: V(20, 5.2, -5), fov: 50 },
  lights: { world: "friday", p: V(-4, 1.7, 18), l: V(46, 25, -34), fov: 54, out: { p: V(18, 14, -2), l: V(60, 42, -60) } },
  courts: { world: "courts", p: V(-0.6, 1.75, 11.5), l: V(1.4, 4.6, -10), fov: 56, in: { p: V(-1.5, 9, 54), l: V(0, 6, -10) } },
  friends: { world: "courts", p: V(5.05, 1.62, -5.4), l: V(5.3, 1.6, -10.4), fov: 40, tall: 66, shift: 0.62 }, // tall and shift: on phones, a wider view moved right so the photo fits
};
const VIA = {
  "rowan>woods": [{ p: V(-6.5, 2.3, 16.4), l: V(-5, 3.6, -3) }, { p: V(-14, 2.2, 4), l: V(-14, 2.8, -20) }, { p: V(-15, 1.9, -18), l: V(-14.5, 2.4, -46) }],
  "courts>friends": [{ p: V(4.5, 1.9, 1.6), l: V(4.6, 2.3, -10) }],
  "school>field": [{ p: V(-8, 23, 236), l: V(0, 8, 90) }, { p: V(-9, 25, 165), l: V(2, 1, 10) }],
};

export async function start({ canvas, sections, calm }) {
  const small = innerWidth < 800;
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = T.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const finish = createFinish(renderer), camera = new T.PerspectiveCamera(45, 1, 0.3, 1300), M = materials();
  const model = (name) => loadModel(name, small).catch((err) => { console.warn(`Could not load ${name}.`, err); return null; });
  const clock = () => new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "numeric", hourCycle: "h23" }).format(new Date()).split(":").map(Number);

  const worlds = {}, loading = {};
  const BUILD = {
    async square() {
      const [court, street] = await Promise.all([model("courthouse"), model("street")]), scene = new T.Scene();
      evening(renderer, scene).bake.dispose();
      const town = buildTown(scene, M, court, street);
      return { scene, setTime: town.setTime, exposure: 1.4 };
    },
    async rowan() { return buildRowan(renderer, M, await model("rowan"), small); },
    async courts() { return buildCourts(renderer, M, small); },
    async friday() { return buildFriday(renderer, M, await model("friday"), small); },
  };
  const open = (name) => (loading[name] ||= BUILD[name]().then(async (w) => {
    w.setTime(...clock());
    await renderer.compileAsync(w.scene, camera);
    worlds[name] = w; dirty = true;
  }));

  const stops = sections.map((el) => ({ el, name: el.dataset.stop }));
  let W = 0, H = 0, dirty = true;
  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 800 ? 1.5 : 1.75)); renderer.setSize(W, H, false); finish.size(W, H, renderer.getPixelRatio(), W < 800);
    camera.aspect = W / H;
    for (const s of stops) { const b = s.el.getBoundingClientRect(); s.a = b.top + scrollY; s.b = s.a + Math.max(0, b.height - innerHeight); }
    dirty = true;
  }
  const curves = new Map();
  function along(a, b, t, P, L) {
    const key = `${a}>${b}`;
    if (!curves.has(key)) curves.set(key, ["p", "l"].map((q) => new T.CatmullRomCurve3([STOPS[a], ...(VIA[key] || []), STOPS[b]].map((v) => v[q]), false, "centripetal")));
    const [p, l] = curves.get(key); p.getPoint(t, P); l.getPoint(t, L);
  }

  const P = V(0, 0, 0), L = V(0, 0, 0), aim = { x: 0, y: 0, tx: 0, ty: 0 }, trip = { rush: 0, veil: 0, travel: 0, mid: new T.Vector2(0.5, 0.5) };
  let at = scrollY, current = "", shown = null;
  function pose(y) {
    let i = 0; while (i < stops.length - 1 && y >= stops[i + 1].a) i++;
    const s = stops[i], n = stops[i + 1], A = STOPS[s.name], B = n ? STOPS[n.name] : A;
    const raw = n && y > s.b ? clamp((y - s.b) / (n.a - s.b), 0, 1) : 0;
    const wideFov = (s) => (W / H < 0.8 ? s.tall || s.fov * 1.32 : W / H < 1.2 ? s.fov * 1.15 : s.fov);
    let world = A.world, fov; trip.rush = trip.veil = 0;
    if (A.world === B.world) {
      const t = smooth(raw); if (n) along(s.name, n.name, t, P, L); else { P.copy(A.p); L.copy(A.l); }
      const dx = W / H < 0.8 ? mix(A.shift || 0, B.shift || 0, t) : 0; P.x += dx; L.x += dx;
      fov = mix(wideFov(A), wideFov(B), t); current = t < 0.5 ? s.name : n.name;
    } else { // teleport: speed up out of one place, slow down into the next
      const going = raw < 0.5, t = going ? raw * 2 : (1 - raw) * 2, e = t * t * t;
      const from = going ? A : B, to = going ? A.out : B.in; world = from.world; current = going ? s.name : n.name;
      P.lerpVectors(from.p, to.p, calm ? 0 : e); L.lerpVectors(from.l, to.l, calm ? 0 : e);
      trip.veil = smoothstep(t, calm ? 0.3 : 0.82, calm ? 0.95 : 0.98); if (!calm) trip.rush = smoothstep(t, 0.12, 0.95);
      fov = wideFov(from) + (calm ? 0 : 40 * e);
    }
    camera.fov = Math.min(112, fov);
    const wide = W >= 860, k = 1 - trip.rush, sx = (wide ? W * 0.1 : 0) * k, sy = (wide ? H * 0.02 : -H * 0.12) * k;
    camera.setViewOffset(W, H, -sx, -sy, W, H); trip.mid.set(0.5 + sx / W, 0.5 - sy / H);
    camera.position.copy(P); camera.lookAt(L);
    const sway = Math.min(1.1, P.distanceTo(L) * 0.018) * k; camera.translateX(aim.x * sway * 1.6); camera.translateY(-aim.y * sway * 0.6); camera.lookAt(L);
    return world;
  }

  function draw(now) {
    const name = pose(at), w = worlds[name];
    trip.travel = now * 0.00035 + at * 0.0009;
    if (!w) { open(name); if (!shown) return false; trip.veil = 1; trip.rush = calm ? 0 : 1; } // not loaded yet: stay in the streaks
    const world = w || shown;
    renderer.toneMappingExposure = world.exposure;
    if (world !== shown && w) { shown = w; document.documentElement.classList.toggle("daytime", !!world.day); }
    if (!world.lit) { renderer.shadowMap.needsUpdate = true; world.lit = true; }
    finish.render(world.scene, camera, 1.4, trip);
    return true;
  }

  let live = true, last = 0, waiting = false;
  function frame(now) {
    if (!live) return; requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000), ease = 1 - Math.exp(-dt * 5), before = at, ax = aim.x, ay = aim.y; last = now;
    at += (scrollY - at) * ease; if (Math.abs(scrollY - at) < 0.4) at = scrollY;
    aim.x += (aim.tx - aim.x) * ease * 0.6; aim.y += (aim.ty - aim.y) * ease * 0.6;
    const moving = Math.abs(at - before) > 0.01 || Math.abs(ax - aim.x) + Math.abs(ay - aim.y) > 0.0002;
    if (W && H && (dirty || moving || trip.rush > 0.02)) { dirty = false; draw(now); }
  }
  addEventListener("resize", layout); new ResizeObserver(layout).observe(document.body);
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => { aim.tx = e.clientX / innerWidth - 0.5; aim.ty = e.clientY / innerHeight - 0.5; });
  setInterval(() => { for (const n in worlds) worlds[n].setTime(...clock()); dirty = true; }, 10000);

  layout();
  await open(pose(at)); draw(performance.now()); requestAnimationFrame(frame);
  // Load the other places quietly once this one is on screen
  (async () => { await new Promise((r) => setTimeout(r, 900)); for (const s of stops) await open(STOPS[s.name].world); })().catch((err) => console.error(err));
  return { layout, info: () => ({ current, rush: trip.rush, veil: trip.veil, ready: Object.keys(worlds), calls: renderer.info.render.calls }), snap() { at = scrollY; dirty = true; draw(performance.now()); }, time() { const t = performance.now(); for (let i = 0; i < 10; i++) draw(t); const g = renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); return (performance.now() - t) / 10; } };
}
