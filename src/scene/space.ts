import { orbitStep } from "./motion";
type Surface = ReturnType<typeof import("./photo-surface").createSurface>;
const radius = 0.78;
const project = (t: number) => radius * Math.atan(t / radius);
const stride = 0.68;
const clamp = (x: number, limit: number) =>
  Math.max(-limit, Math.min(limit, x));

export function createGallery(
  root: HTMLElement,
  images: (HTMLImageElement | null)[],
  select: (index: number, dir: number) => void,
  open: () => void,
  signal: AbortSignal,
) {
  const cards = Array.from(root.querySelectorAll("button"));
  const size = document.querySelector<HTMLInputElement>(".gallery-size input")!;
  size.oninput = paint;
  let order = cards.map((_, i) => i);
  let count = cards.length;
  let surface: Surface, loading: Promise<void> | undefined;
  function prepare() {
    return (loading ??= import("./photo-surface")
      .then(({ createSurface }) => {
        if (signal.aborted) return;
        surface = createSurface(root, images, radius, paint);
        paint();
      })
      .catch((error) => {
        console.warn("空间渲染不可用，使用平面照片", error);
        paint();
      }));
  }
  const copies = cards.map((card) => card.querySelector("canvas"));
  function snapshot() {
    if (!root.hidden) surface?.snapshot(order[current], cards[order[current]]);
  }
  const matchWide = matchMedia("(min-width:761px) and (aspect-ratio > 1/1)");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const wrap = (i: number) => ((i % count) + count) % count;
  const distance = (d: number) => wrap(d + count / 2) - count / 2;
  let position = 0,
    target = 0,
    current = 0,
    raf = 0,
    last = 0,
    timer = 0,
    wheelStart = 0,
    velocity = 0;
  let drag: PointerEvent | null = null,
    origin = 0,
    speed = 0,
    moved = false;
  let w = 0,
    h = 0;
  function clearWheel() {
    clearTimeout(timer);
    timer = 0;
  }
  function paint() {
    if (signal.aborted || root.hidden || document.hidden || !h || !w) return;
    const refocus = cards.includes(document.activeElement as HTMLButtonElement);
    const nearest = wrap(Math.round(position));
    if (current !== nearest) {
      const dir = Math.sign(distance(nearest - current));
      current = nearest;
      select(order[current], dir);
    }
    surface?.begin(
      Math.ceil(Math.min(w * (matchWide.matches ? 0.53 : 1), h * 1.06)),
      h,
    );
    const bend = reduced.matches ? 0 : Math.tanh(velocity * 0.21);
    const zoom = size.valueAsNumber / 100;
    order.forEach((i, slot) => {
      const card = cards[i];
      const center = distance(slot - position) * stride;
      const active = slot === current;
      card.tabIndex = active ? 0 : -1;
      if (active) card.setAttribute("aria-current", "true");
      else card.removeAttribute("aria-current");
      card.hidden = Math.abs(center) > 0.91;
      if (card.hidden) return;
      if (active && refocus && document.activeElement !== card)
        card.focus({ preventScroll: true });
      const image = images[i],
        copy = copies[i];
      if (image?.dataset.preview) {
        const preview = new Image();
        preview.onload = () => {
          images[i] = preview;
          surface?.replace(i, preview);
          paint();
        };
        preview.onerror = () => console.warn("空间照片加载失败，保留缩略图", preview.src);
        preview.src = image.dataset.preview;
        delete image.dataset.preview;
      }
      const aspect = image?.naturalWidth
        ? image.naturalWidth / image.naturalHeight
        : 1.16;
      const width = Math.min(
        w * (matchWide.matches ? 0.425 : 0.86) * zoom,
        h * 0.57 * zoom * Math.min(aspect, 1.52),
      );
      const height = Math.min(
        0.57 * zoom,
        width / h / Math.min(aspect, matchWide.matches ? 1.34 : 1.12),
      );
      const start = center - height / 2,
        end = center + height / 2;
      const top = project(start),
        bottom = project(end);
      const depth = Math.max(0, Math.abs(center) - height / 2);
      const span = 1 / (1 + 1.65 * depth * depth);
      card.style.width = width * span + "px";
      card.style.height = (bottom - top) * h + "px";
      card.style.transform = "translateY(" + top * h + "px)";
      if (!copy || !image?.naturalWidth) return;
      if (surface?.place(i, center, width / h, height, bend)) {
        copy.style.visibility = "hidden";
      } else {
        copy.style.visibility = "visible";
        copy.style.objectPosition =
          Number(image.dataset.focus ?? 0.5) * 100 + "% center";
        if (
          copy.width !== image.naturalWidth ||
          copy.height !== image.naturalHeight
        ) {
          copy.width = image.naturalWidth;
          copy.height = image.naturalHeight;
          copy.getContext("2d")?.drawImage(image, 0, 0);
        }
      }
    });
    surface?.draw();
  }
  function resize() {
    w = root.clientWidth;
    h = root.clientHeight;
    paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  images.forEach((img) => img?.addEventListener("load", paint));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) reset(order[current]);
    else resize();
  }, { signal });
  signal.addEventListener("abort", () => {
    clearWheel();
    cancelAnimationFrame(raf);
    observer.disconnect();
    surface?.dispose();
  });
  function tick(now: number) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    // Follow continuous input closely, then conserve velocity into a softer spring.
    const tracking = !!drag || !!timer;
    const rate = drag ? 1.4 : timer ? 0.6 : 1.38;
    const [next, v] = orbitStep(
      position,
      velocity / rate,
      target,
      dt * rate,
      tracking,
    );
    position = next;
    velocity = v * rate;
    if (
      reduced.matches ||
      (Math.abs(target - position) < 0.0003 && Math.abs(velocity) < 0.004)
    ) {
      position = reduced.matches ? Math.round(target) : target;
      velocity = 0;
    } else raf = requestAnimationFrame(tick);
    paint();
  }
  function glide(next: number) {
    target = next;
    if (reduced.matches) {
      position = Math.round(next);
      velocity = 0;
      paint();
    } else if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  function reset(i: number, subset = order) {
    clearWheel();
    cancelAnimationFrame(raf);
    raf = 0;
    drag = null;
    velocity = 0;
    if (subset !== order) {
      order = subset;
      count = order.length;
      cards.forEach((card) => {
        card.hidden = true;
        card.tabIndex = -1;
        card.removeAttribute("aria-current");
      });
    }
    current = target = position = order.indexOf(i);
    resize();
  }
  function go(i: number) {
    clearWheel();
    glide(position + distance(order.indexOf(i) - position));
  }
  function step(dir: number) {
    clearWheel();
    glide(Math.round(target) + dir);
  }
  document.addEventListener(
    "wheel",
    (e) => {
      if (
        root.hidden ||
        document.querySelector("dialog[open]") ||
        e.defaultPrevented
      )
        return;
      if (
        e.ctrlKey ||
        !e.deltaY ||
        drag ||
        count < 2 ||
        e.target instanceof HTMLSelectElement ||
        (e.target instanceof Element &&
          e.target.closest(".paper-select, .paper-select-panel"))
      )
        return;
      e.preventDefault();
      const delta =
        e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? h : 1);
      // Give a single wheel notch a full stride. Trackpad packets and
      // repeated notches accumulate continuously without queuing a long tail.
      const notch = !timer && Math.abs(delta) >= 90 && Math.abs(delta) <= 125;
      const travel = notch
        ? Math.sign(delta)
        : clamp(delta / Math.min(400, h * 0.54), 1);
      if (!timer) wheelStart = Math.round(target);
      clearWheel();
      glide(position + clamp(target - position + travel, 1.75));
      timer = window.setTimeout(() => {
        timer = 0;
        const next = Math.round(target);
        glide(
          Math.abs(target - wheelStart) > 0.18 && next === wheelStart
            ? wheelStart + Math.sign(target - wheelStart)
            : next,
        );
      }, 125);
    },
    { signal, passive: false },
  );
  root.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    resetMotion();
    drag = e;
    origin = e.clientY;
    moved = false;
    speed = 0;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  function resetMotion() {
    clearWheel();
    cancelAnimationFrame(raf);
    raf = 0;
    velocity = 0;
    target = position;
  }
  root.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return;
    if (count < 2 || (!moved && Math.abs(e.clientY - origin) < 6)) return;
    moved = true;
    const change = (drag.clientY - e.clientY) / (h * 0.49);
    speed =
      0.5 * speed + (0.5 * change) / Math.max(8, e.timeStamp - drag.timeStamp);
    drag = e;
    glide(target + change);
  };
  root.onpointerup = root.onpointercancel = (e: PointerEvent) => {
    if (drag?.pointerId !== e.pointerId) return;
    const inertia =
      e.type === "pointerup" &&
      !reduced.matches &&
      e.timeStamp - drag.timeStamp < 75
        ? clamp(speed * 118, 1.0)
        : 0;
    drag = null;
    glide(Math.round(target + inertia));
  };
  cards.forEach(
    (card, i) =>
      (card.onclick = (e) => {
        if (moved && e.detail) return;
        if (order[current] !== i) return go(i);
        reset(i);
        open();
      }),
  );
  return { reset, step, go, cards, prepare, snapshot, paint };
}
