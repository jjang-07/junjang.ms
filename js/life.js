// Off the clock: starts the 3D trip, or shows the same words as a plain page.
const root = document.documentElement, $ = (q) => document.querySelector(q), toggle = $("#plain-toggle");
const saved = (() => { try { return localStorage.getItem("plain"); } catch { return null; } })();
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let trip, loading;

function setPlain(plain) { root.classList.toggle("plain", plain); toggle.textContent = plain ? "3D version" : "Plain version"; }
async function open3D() {
  if (trip) return trip.layout();
  if (loading) return;
  loading = true;
  try {
    const { start } = await import("./trip.js");
    trip = window.__trip = await start({ canvas: $("#town"), sections: [...document.querySelectorAll("[data-stop]")], calm });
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
