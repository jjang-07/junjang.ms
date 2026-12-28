const root = document.documentElement;
const $ = (q) => document.querySelector(q);
const canvas = $("#town"), toggle = $("#plain-toggle");
const saved = (() => { try { return localStorage.getItem("plain"); } catch { return null; } })();
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let scene, loading;

/* ---------- Oxford time ---------- */
const tell = () => { $("#oxford-time").textContent = new Date().toLocaleTimeString("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" }); };
tell(); setInterval(tell, 10000);

/* ---------- Shadow behind the words, until the clock scrolls away ---------- */
const clock = $("[data-stop=clock]");
const shade = () => root.classList.toggle("growing", clock.getBoundingClientRect().bottom > innerHeight * 0.55);
addEventListener("scroll", shade, { passive: true }); addEventListener("resize", shade); shade();

/* ---------- Project list drives the laptop screen ---------- */
const projects = [...document.querySelectorAll("[data-project]")];
function pick(el) {
  projects.forEach((p) => p.classList.toggle("is-on", p === el));
  scene?.show({ name: el.dataset.project, line: el.dataset.line, bg: el.dataset.bg, icon: el.querySelector("img") });
}
projects.forEach((p) => { p.addEventListener("pointerenter", () => pick(p)); p.addEventListener("focusin", () => pick(p)); p.addEventListener("click", () => pick(p)); });

/* ---------- 3D or plain ---------- */
function setPlain(plain) {
  root.classList.toggle("plain", plain);
  toggle.textContent = plain ? "3D version" : "Plain version";
}
async function open3D() {
  if (scene) return scene.layout();
  if (loading) return;
  loading = true;
  try {
    const { start } = await import("./scene.js");
    scene = await start({ canvas, sections: [...document.querySelectorAll("[data-stop]")], print: $("#print-photo") });
    window.__town = scene;
    pick(projects[0]);
    await Promise.all(projects.map((p) => p.querySelector("img").decode().catch(() => {})));
    pick(projects.find((p) => p.classList.contains("is-on")));
    root.classList.add("ready");
  } catch (err) {
    console.error("3D view unavailable, showing the plain version.", err);
    setPlain(true); toggle.hidden = true;
  }
  loading = false;
}
toggle.onclick = () => {
  const plain = !root.classList.contains("plain");
  setPlain(plain);
  try { localStorage.setItem("plain", plain ? "1" : "0"); } catch {}
  if (!plain) open3D();
  scrollTo(0, 0);
};
const plain = saved === null ? calm : saved === "1";
setPlain(plain);
if (!plain) open3D();
