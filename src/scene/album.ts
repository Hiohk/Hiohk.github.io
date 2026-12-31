import { createGallery } from "./space";
import { syncPaperSelect } from "../paper-select";
import { moments, photoGroups } from "../data/life";
import { onPage } from "../page";

onPage(".album", (signal) => {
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
  const filter = get<HTMLSelectElement>("#album-filter");
  const info = get<HTMLDialogElement>(".photo-info");
  const params = new URLSearchParams(location.search);
  const all = moments.map((_, i) => i);
  let order = all;
  function href(i: number) {
    const query = new URLSearchParams();
    if (spatial) query.set("mode", "gallery");
    if (filter.value) query.set("filter", filter.value);
    return moments[i].href + (query.size ? "?" + query : "");
  }
  let scale = 1,
    x = 0,
    y = 0;
  const adjacent = (step: number) =>
    order[(order.indexOf(index) + step + order.length) % order.length];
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
  function upgrade(node: HTMLImageElement, src: string) {
    if (node.dataset.loading === src) return;
    node.dataset.loading = src;
    const full = new Image();
    full.onload = () => {
      if (!node.isConnected) return;
      node.src = src;
      if (node.parentElement === light) transform();
    };
    full.onerror = () => {
      delete node.dataset.loading;
      console.warn("原图加载失败，保留预览图", src);
    };
    full.src = src;
  }
  function keepThumbnail(image: HTMLImageElement, photo: (typeof moments)[number]) {
    const fallback = () => {
      if (image.getAttribute("src") !== photo.preview) return;
      console.warn("预览图加载失败，改用缩略图", photo.preview);
      image.src = photo.thumbnail;
    };
    image.addEventListener("error", fallback, { once: true });
    // The server-rendered first photo may have failed before this script ran.
    if (image.complete && !image.naturalWidth) fallback();
  }
  const initialPhoto = stage.querySelector("img");
  if (initialPhoto) keepThumbnail(initialPhoto, moments[index]);
  function render(target: HTMLElement, dir: number) {
    const m = moments[index];
    const node = m.src ? new Image() : document.createElement("span");
    if (node instanceof HTMLImageElement) {
      node.src = m.preview;
      keepThumbnail(node, m);
      node.alt = m.alt;
      if (target === light) node.onload = transform;
    } else {
      node.className = "memo";
      node.textContent = m.alt;
    }
    target.replaceChildren(node);
    if (node instanceof HTMLImageElement) {
      if (target === light) upgrade(node, m.src);
      else if (!spatial && !viewer.open) upgradeStage();
    }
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
    index = next;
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
    stage.ariaLabel = "放大查看：" + m.title;
    get(".calendar time").textContent = m.date.replaceAll("-", ".");
    month.value = m.date.slice(0, 7);
    syncPaperSelect(month);
    get(".place").textContent = m.place;
    get(".legend strong").textContent = m.title;
    get("#photo-title").textContent = m.title;
    get(".photo-meta").textContent = [m.date, m.place, m.theme].join(" · ");
    get(".photo-story").textContent = m.story || m.alt;
    get(".photo-camera").hidden = !m.camera;
    get(".photo-camera").textContent = m.camera ?? "";
    get(".viewer-caption span").textContent = m.title + "　" + m.place;
    zoom.hidden = !m.src;
    for (const el of document.querySelectorAll(".switcher output"))
      el.textContent = pad(order.indexOf(index) + 1) + " / " + pad(order.length);
    for (const a of document.querySelectorAll<HTMLAnchorElement>("a[data-step]"))
      a.href = href(adjacent(Number(a.dataset.step)));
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
    signal,
  );
  function upgradeStage() {
    const image = stage.querySelector("img");
    const photo = moments[index];
    if (!image || image.getAttribute("src") !== photo.preview) return;
    const width = Math.min(stage.clientWidth, stage.clientHeight * (photo.portrait ? 0.75 : 4 / 3));
    if (width * devicePixelRatio > (photo.portrait ? 720 : 960)) upgrade(image, photo.src);
  }
  const stageObserver = new ResizeObserver(() => {
    if (!spatial && !viewer.open) upgradeStage();
  });
  stageObserver.observe(stage);
  signal.addEventListener("abort", () => stageObserver.disconnect());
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
    if (!value) upgradeStage();
  }
  function applyFilter() {
    const group = photoGroups.find(({ key }) =>
      filter.value.startsWith(key + ":"),
    );
    order = group
      ? all.filter((i) => `${group.key}:${group.values[i]}` === filter.value)
      : all;
    thumbs.forEach((a, i) => {
      a.hidden = !order.includes(i);
      a.href = href(i);
    });
    for (const option of month.options)
      option.disabled = !order.some((i) =>
        moments[i].date.startsWith(option.value),
      );
    syncPaperSelect(month);
    syncPaperSelect(filter);
    for (const control of document.querySelectorAll<HTMLElement>("[data-step]"))
      control.hidden = order.length === 1;
    const next = order.includes(index) ? index : order[0];
    gallery.reset(next, order);
    show(next, Math.sign(next - index));
    if (filter.value || new URLSearchParams(location.search).has("filter"))
      history.replaceState(history.state, "", href(index));
  }
  filter.value = params.get("filter") ?? "";
  if (filter.selectedIndex < 0) filter.selectedIndex = 0;
  spatial = params.get("mode") === "gallery";
  applyFilter();
  mode(spatial);
  filter.onchange = applyFilter;
  get("#photo-info").onclick = () => info.showModal();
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
    if (order.length < 2) return;
    if (spatial && !viewer.open) gallery.step(dir);
    else show(adjacent(dir), dir);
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
    const i = order.find((n) => moments[n].date.startsWith(month.value));
    if (i === undefined) return;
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
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      info.open ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLInputElement ||
      (e.target instanceof Element &&
        e.target.closest(".paper-select, .paper-select-panel"))
    )
      return;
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
  }, { signal });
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
      if (!spatial) upgradeStage();
      scale = 1;
      x = y = 0;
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
  window.addEventListener("resize", transform, { signal });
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
        advance(-Math.sign(dx));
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
});
