const root = document.documentElement;
const $ = (q) => document.querySelector(q);
const canvas = $("#town"), toggle = $("#plain-toggle");
const saved = (() => { try { return localStorage.getItem("plain"); } catch { return null; } })();
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let scene, loading;

/* ---------- Oxford time ---------- */
const tell = () => { $("#oxford-time").textContent = new Date().toLocaleTimeString("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" }); };
tell(); setInterval(tell, 10000);

/* ---------- Shadow behind the words, until the walk reaches the café ---------- */
const growing = $("[data-stop=clock]");
const shade = () => root.classList.toggle("growing", growing.getBoundingClientRect().bottom > innerHeight * 0.55);
addEventListener("scroll", shade, { passive: true }); addEventListener("resize", shade); shade();

/* ---------- Side bar: mark the section on screen ---------- */
const rail = [...document.querySelectorAll(".rail a[href^='#']")].map((a) => [a, $(a.getAttribute("href"))]);
const mark = () => {
  const now = rail.filter(([, el]) => el.getBoundingClientRect().top < innerHeight * 0.5).pop();
  for (const [a, el] of rail) {
    const on = now && el === now[1] && $(".last").getBoundingClientRect().top > innerHeight * 0.5;
    if (on === a.hasAttribute("aria-current")) continue;
    on ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    const bar = a.closest("ul"); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - 40, behavior: "smooth" });
  }
};
addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); mark();

/* ---------- Links to a section cut straight to it, with no walk in between ---------- */
root.style.scrollBehavior = "auto"; // also covers the back button
document.querySelectorAll("a[href^='#']").forEach((a) => a.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const el = $(a.getAttribute("href"));
  if (location.hash !== a.hash) history.pushState(null, "", a.hash);
  el.scrollIntoView();
  el.tabIndex = -1; el.focus({ preventScroll: true });
  scene?.snap();
}));
addEventListener("popstate", () => requestAnimationFrame(() => requestAnimationFrame(() => scene?.snap())));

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
  toggle.innerHTML = plain ? "3D<span> version</span>" : "Plain version";
}
async function open3D() {
  if (scene) return scene.layout();
  if (loading) return;
  loading = true;
  try {
    const { start } = await import("./scene.js");
    scene = await start({ canvas, sections: [...document.querySelectorAll("[data-stop]")] });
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
