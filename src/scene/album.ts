import { createGallery } from "./space";
import { moments } from "../data/life";
const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const album = get(".album"),
  stage = get<HTMLButtonElement>(".exposure"),
  viewer = get<HTMLDialogElement>(".viewer"),
  light = get(".light");
const thumbs = [...document.querySelectorAll<HTMLAnchorElement>(".strip a")];
const month = get<HTMLSelectElement>(".calendar select"),
  zoom = get<HTMLButtonElement>(".magnify");
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
let index = Number(album.dataset.index);
const space = get(".gallery");
const modes = document.querySelectorAll<HTMLButtonElement>(
  ".album-controls button",
);
let spatial = false;
const href = (i: number) => moments[i].href + (spatial ? "?mode=gallery" : "");
let scale = 1,
  x = 0,
  y = 0;
const wrap = (i: number) => (i + moments.length) % moments.length;
const pad = (n: number) => String(n).padStart(2, "0");
const hasModifier = (e: MouseEvent) =>
  e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
function animate(el: Element, frames: Keyframe[], duration = 350) {
  if (!reduced.matches)
    return el.animate(frames, {
      duration,
      easing: "cubic-bezier(.2,.76,.2,1)",
    });
}
function transform() {
  const img = light.querySelector("img");
  if (!img) return;
  const fit = Math.min(
    light.clientWidth / img.naturalWidth,
    light.clientHeight / img.naturalHeight,
  );
  const limit = (offset: number, size: number, container: number) => {
    const max = Math.max(0, (size * fit * scale - container) / 2);
    return Math.min(max, Math.max(-max, offset));
  };
  if (img.naturalWidth) {
    x = limit(x, img.naturalWidth, light.clientWidth);
    y = limit(y, img.naturalHeight, light.clientHeight);
  }
  img.style.transform =
    "translate(" + x + "px," + y + "px) scale(" + scale + ")";
  light.classList.toggle("enlarged", scale > 1);
  zoom.textContent = scale > 1 ? "−" : "＋";
  zoom.ariaLabel = scale > 1 ? "恢复原图" : "放大两倍";
}
function setScale(value: number, cx = 0, cy = 0) {
  const next = Math.max(1, Math.min(4, value));
  x = cx - ((cx - x) * next) / scale;
  y = cy - ((cy - y) * next) / scale;
  scale = next;
  transform();
}
function render(target: HTMLElement, dir: number) {
  const m = moments[index];
  const node = m.src ? new Image() : document.createElement("span");
  if (node instanceof HTMLImageElement) {
    node.src = m.src;
    node.alt = m.alt;
    if (target === light) node.onload = transform;
  } else {
    node.className = "memo";
    node.textContent = m.alt;
  }
  target.replaceChildren(node);
  if (dir)
    animate(
      node,
      [
        { opacity: 0.2, transform: "translateX(" + dir * 9 + "%)" },
        { opacity: 1, transform: "none" },
      ],
      410,
    );
}
function show(next: number, dir = 0) {
  index = wrap(next);
  const m = moments[index];
  if (dir) {
    if (document.activeElement === month) month.blur();
    history.replaceState(history.state, "", href(index));
    document.title = m.title + " · 生活碎片 · HAKLIU";
    render(stage, viewer.open || spatial ? 0 : dir);
    if (spatial && viewer.open) gallery.reset(index);
    if (viewer.open) {
      setScale(1);
      render(light, dir);
    }
  }
  stage.toggleAttribute(
    "data-wide",
    ["coast", "coffee", "dusk"].includes(m.id),
  );
  stage.ariaLabel = "放大查看：" + m.title;
  get(".calendar time").textContent = m.date.replaceAll("-", ".");
  month.value = m.date.slice(0, 7);
  get(".place").textContent = m.place;
  get(".legend strong").textContent = m.title;
  get(".viewer-caption span").textContent = m.title + "　" + m.place;
  zoom.hidden = !m.src;
  for (const el of document.querySelectorAll("output"))
    el.textContent = pad(index + 1) + " / " + pad(moments.length);
  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[data-step]"))
    a.href = href(wrap(index + Number(a.dataset.step)));
  thumbs.forEach((a, i) =>
    i === index
      ? a.setAttribute("aria-current", "true")
      : a.removeAttribute("aria-current"),
  );
  const strip = get(".strip"),
    thumb = thumbs[index];
  strip.scrollTo({
    left:
      thumb.offsetLeft -
      strip.offsetLeft +
      (thumb.clientWidth - strip.clientWidth) / 2,
    behavior: dir && !reduced.matches ? "smooth" : "instant",
  });
}
const gallery = createGallery(
  space,
  thumbs.map((a) => a.querySelector("img")),
  show,
  openViewer,
);
function mode(value: boolean) {
  spatial = value;
  album.classList.toggle("in-space", value);
  space.hidden = !value;
  modes.forEach((b) =>
    b.setAttribute(
      "aria-pressed",
      String((b.dataset.mode === "gallery") === value),
    ),
  );
  gallery.reset(index);
  show(index);
}
mode(new URLSearchParams(location.search).get("mode") === "gallery");
if (spatial) void gallery.prepare();
modes.forEach(
  (b) =>
    (b.onclick = () => {
      const next = b.dataset.mode === "gallery";
      if (next === spatial) return;
      if (next) void gallery.prepare();
      gallery.reset(index);
      const change = () => {
        mode(next);
        history.replaceState(history.state, "", href(index));
      };
      if (document.startViewTransition && !reduced.matches) {
        gallery.snapshot();
        const transition = document.startViewTransition(() => {
          change();
          gallery.snapshot();
        });
        transition.finished.then(gallery.paint, gallery.paint);
      } else change();
    }),
);
function advance(dir: number) {
  if (spatial && !viewer.open) gallery.step(dir);
  else show(index + dir, dir);
}
thumbs.forEach(
  (a, i) =>
    (a.onclick = (e) => {
      if (hasModifier(e)) return;
      e.preventDefault();
      if (i !== index) show(i, Math.sign(i - index));
    }),
);
month.onchange = () => {
  const i = moments.findIndex((m) => m.date.startsWith(month.value));
  if (spatial) {
    month.blur();
    gallery.go(i);
  } else show(i, Math.sign(i - index));
};
for (const el of document.querySelectorAll<HTMLElement>("[data-step]"))
  el.onclick = (e) => {
    if (hasModifier(e)) return;
    e.preventDefault();
    const dir = Number(el.dataset.step);
    advance(dir);
  };
document.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target === month) return;
  const dir =
    e.key === "ArrowLeft" || (spatial && e.key === "ArrowUp")
      ? -1
      : e.key === "ArrowRight" || (spatial && e.key === "ArrowDown")
        ? 1
        : 0;
  if (dir) {
    e.preventDefault();
    advance(dir);
  }
});
function frame() {
  const box = (spatial ? gallery.cards[index] : stage).getBoundingClientRect();
  const img = stage.querySelector("img");
  const ratio = img?.naturalWidth
    ? Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight) /
      Math.min(
        light.clientWidth / img.naturalWidth,
        light.clientHeight / img.naturalHeight,
      )
    : box.height / light.clientHeight;
  return {
    transform:
      "translate(" +
      (box.x + box.width / 2 - light.clientWidth / 2) +
      "px," +
      (box.y + box.height / 2 - light.clientHeight / 2) +
      "px) scale(" +
      ratio +
      ")",
  };
}
let closing = false;
function close() {
  if (closing) return;
  closing = true;
  animate(
    viewer,
    [{ backgroundColor: "#0c0c0e" }, { backgroundColor: "transparent" }],
    260,
  );
  const done = () => {
    viewer.close();
    if (spatial) gallery.cards[index].focus({ preventScroll: true });
    closing = false;
    light.replaceChildren();
  };
  const animation = animate(
    light.firstElementChild!,
    [
      {
        transform:
          (light.firstElementChild as HTMLElement).style.transform || "none",
      },
      frame(),
    ],
    260,
  );
  if (animation) animation.finished.then(done, done);
  else done();
}
get(".dismiss").onclick = close;
viewer.oncancel = (e) => {
  e.preventDefault();
  close();
};
function toggleZoom(cx = 0, cy = 0) {
  const img = light.querySelector("img");
  if (!img) return;
  const from = img.style.transform;
  setScale(scale > 1 ? 1 : 2, cx, cy);
  animate(img, [{ transform: from }, { transform: img.style.transform }], 240);
}
zoom.onclick = () => toggleZoom();
window.addEventListener("resize", transform);
light.onwheel = (e) => {
  if (!moments[index].src) return;
  e.preventDefault();
  setScale(
    scale * Math.exp(-e.deltaY * 0.002),
    e.clientX - innerWidth / 2,
    e.clientY - innerHeight / 2,
  );
};
let swallowed = false;
stage.onclick = (e) => {
  if (swallowed && e.detail) return;
  openViewer();
};
function openViewer() {
  viewer.showModal();
  render(light, 0);
  setScale(1);
  animate(viewer, [
    { backgroundColor: "transparent" },
    { backgroundColor: "#0c0c0e" },
  ]);
  animate(light.firstElementChild!, [frame(), { transform: "none" }]);
}
light.onclick = (e) => {
  if (swallowed && e.detail) return;
  if (!moments[index].src) return close();
  toggleZoom(e.clientX - innerWidth / 2, e.clientY - innerHeight / 2);
};
for (const surface of [stage, light]) {
  const pointers = new Map<number, PointerEvent>();
  let startX = 0,
    startY = 0,
    distance = 0,
    pinched = false;
  const gap = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  surface.onpointerdown = (e) => {
    if (e.button !== 0 || closing) return;
    pointers.set(e.pointerId, e);
    surface.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
      startX = e.clientX;
      startY = e.clientY;
      pinched = false;
      swallowed = false;
    } else {
      settle();
      pinched = swallowed = true;
      distance = gap();
    }
  };
  surface.onpointermove = (e) => {
    const last = pointers.get(e.pointerId);
    if (!last) return;
    pointers.set(e.pointerId, e);
    if (pointers.size === 2 && surface === light && moments[index].src) {
      const d = gap();
      setScale((scale * d) / Math.max(1, distance));
      distance = d;
      return;
    }
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8)
      swallowed = true;
    if (!pinched && swallowed && scale === 1 && !reduced.matches) {
      const face = surface.firstElementChild as HTMLElement;
      face.style.translate = (e.clientX - startX) * 0.42 + "px 0";
    }
    if (surface === light && scale > 1) {
      x += e.clientX - last.clientX;
      y += e.clientY - last.clientY;
      transform();
    }
  };
  function settle() {
    const face = surface.firstElementChild as HTMLElement | null;
    if (!face?.style.translate) return;
    animate(
      face,
      [{ translate: face.style.translate }, { translate: "0px" }],
      190,
    );
    face.style.translate = "";
  }
  surface.onpointerup = (e) => {
    settle();
    if (
      !pointers.delete(e.pointerId) ||
      pinched ||
      (surface === light && scale > 1)
    )
      return;
    const dx = e.clientX - startX,
      dy = e.clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      swallowed = true;
      show(index - Math.sign(dx), -Math.sign(dx));
    } else if (surface === light && dy > 80 && dy > Math.abs(dx)) {
      swallowed = true;
      close();
    }
  };
  surface.onpointercancel = (e) => {
    settle();
    pointers.delete(e.pointerId);
    swallowed = false;
  };
}
