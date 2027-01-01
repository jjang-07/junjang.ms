// Dark or light for the plain pages. Dark is the default. This file loads in <head>,
// before the page is drawn, so a saved choice never flashes the wrong color.
(() => {
  const root = document.documentElement;
  const light = () => root.dataset.theme === "light";
  const set = (on) => { on ? (root.dataset.theme = "light") : delete root.dataset.theme; };
  try { set(localStorage.getItem("theme") === "light"); } catch {}

  // A circle around (x, y) whose edge ripples. Every step has the same number of points, so the browser can blend between them.
  function ring(x, y, r, ripple, turn) {
    const pts = [];
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2, d = Math.max(0, r + ripple * (Math.sin(a * 9 + turn) * 0.6 + Math.sin(a * 14 - turn * 1.4) * 0.4));
      pts.push(`${(x + Math.cos(a) * d).toFixed(1)}px ${(y + Math.sin(a) * d).toFixed(1)}px`);
    }
    return `polygon(${pts.join()})`;
  }

  addEventListener("DOMContentLoaded", () => {
    const button = document.createElement("button");
    button.id = "theme"; button.type = "button";
    button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5a9.5 9.5 0 0 1 0 19z" fill="currentColor"/></svg>';
    const name = () => button.setAttribute("aria-label", light() ? "Switch to dark" : "Switch to light");
    name();
    const bar = document.querySelector(".bar");
    bar.insertBefore(button, bar.querySelector("#plain-toggle"));

    button.onclick = () => {
      const flip = () => { set(!light()); name(); try { localStorage.setItem("theme", light() ? "light" : "dark"); } catch {} };
      if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return flip();
      const b = button.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60;
      const steps = Array.from({ length: 25 }, (_, i) => { const t = i / 24, e = t * t * (3 - 2 * t); return ring(x, y, far * e, Math.min(34, far * e * 0.16), t * 7); });
      root.classList.add("waving");
      const wave = document.startViewTransition(flip);
      wave.ready.then(() => root.animate({ clipPath: steps }, { duration: 850, easing: "linear", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
      wave.finished.finally(() => root.classList.remove("waving"));
    };
  });
})();
