const root = document.documentElement;
const system = matchMedia("(prefers-color-scheme: dark)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const key = "hakliu.theme";
type Mode = "night" | "day";
let preference: Mode | null = null;
function apply(mode: Mode) {
  const button = document.querySelector<HTMLButtonElement>("#theme-toggle")!;
  root.dataset.theme = mode;
  button.ariaPressed = String(mode === "night");
  button.title = mode === "night" ? "切换至日间" : "切换至夜间";
}
function sync() {
  try {
    const saved = localStorage.getItem(key);
    preference = saved === "day" || saved === "night" ? saved : null;
  } catch {
    /* Storage can be disabled by the browser. */
  }
  apply(preference ?? (system.matches ? "night" : "day"));
}
sync();
system.addEventListener("change", sync);
window.addEventListener("pageshow", sync);
window.addEventListener("storage", (e) => {
  if (!e.key || e.key === key) sync();
});
let transition: ViewTransition | undefined;
document.addEventListener("astro:before-swap", (event) => {
  event.newDocument.documentElement.dataset.theme = root.dataset.theme;
});
document.addEventListener("astro:after-swap", sync);
document.addEventListener("click", async (event) => {
  const button = event.target instanceof Element && event.target.closest("#theme-toggle");
  if (!button) return;
  const next = root.dataset.theme === "night" ? "day" : "night";
  preference = next;
  try {
    localStorage.setItem(key, next);
  } catch {}
  if (transition || reduced.matches || !document.startViewTransition) {
    transition?.skipTransition();
    apply(next);
    return;
  }
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2,
    y = rect.top + rect.height / 2;
  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  root.style.setProperty("--reveal-origin", x + "px " + y + "px");
  root.style.setProperty("--reveal-radius", Math.ceil(radius) + "px");
  root.dataset.reveal = "";
  try {
    transition = document.startViewTransition(() => apply(preference ?? next));
    await transition.finished;
  } catch {
    apply(preference ?? next);
  } finally {
    delete root.dataset.reveal;
    transition = undefined;
  }
});
export {};
