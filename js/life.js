// Off the clock: the page already works with plain links. This adds the animation where
// the photo you click grows into the photo on its own page (and shrinks back again).
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const title = document.title;
const open = () => document.getElementById(location.hash.slice(1));
const strip = (id) => document.querySelector(`.strips a[href="#${id}"] img`);

function named() { const el = open(); document.title = el ? `${el.querySelector("h2").textContent} · Jun Jang` : title; }
addEventListener("hashchange", named); named();

document.querySelectorAll("main a[href^='#']").forEach((a) => a.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const from = open(), to = a.hash.slice(1);
  const change = () => {
    location.hash = to;
    scrollTo(0, 0);
    (open()?.querySelector(".ways a") ?? strip(from?.id)?.parentElement)?.focus({ preventScroll: true });
  };
  if (!document.startViewTransition || calm.matches) return change();
  const before = from ? from.querySelector(":scope > img") : strip(to);
  let after;
  before.style.viewTransitionName = "photo";
  const move = document.startViewTransition(() => {
    before.style.viewTransitionName = "";
    change();
    after = open()?.querySelector(":scope > img") ?? strip(from.id);
    after.style.viewTransitionName = "photo";
  });
  move.finished.finally(() => { after.style.viewTransitionName = ""; });
}));
