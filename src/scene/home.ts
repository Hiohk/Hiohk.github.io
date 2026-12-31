import { orbitStep } from "./motion";
import { navigate } from "astro:transitions/client";
import { fill, readPage } from "../data/mail";
import { onPage } from "../page";

onPage(".orbit", (signal) => {
  const stage = document.querySelector<HTMLElement>(".stage")!;
  const main = document.querySelector<HTMLElement>(".orbit")!;
  const canvas = stage.querySelector("canvas")!;
  const dialog = main.querySelector<HTMLDialogElement>(
    "dialog[aria-labelledby=sectionName]",
  )!;
  const tags = [...stage.querySelectorAll<HTMLAnchorElement>("[data-open]")];
  const panels = [...dialog.querySelectorAll("article")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = { x: 0, y: 0, active: false };
  let scene: Awaited<ReturnType<typeof import("./gallery").gallery>> | undefined;
  let visible = true;
  let frameId = 0;
  let previous = 0;
  let lastInput = 0;
  function requestFrame() {
    if (scene && !frameId && visible && !document.hidden)
      frameId = requestAnimationFrame(frame);
  }
  function invalidate() {
    lastInput = performance.now();
    requestFrame();
  }
  function frame(now: number) {
    frameId = 0;
    if (!scene || !visible || document.hidden) return;
    const elapsed = now - previous;
    // Keep the idle drift, but reserve full-rate rendering for interaction.
    if (!reduced.matches && now - lastInput > 2000 && elapsed < 32) {
      requestFrame();
      return;
    }
    const dt = Math.max(0, Math.min(0.05, elapsed / 1000));
    previous = now;
    [position, velocity] = orbitStep(position, velocity, target, dt, !!drag);
    if (reduced.matches || (Math.abs(target - position) < 0.0001 && Math.abs(velocity) < 0.001)) {
      position = target;
      velocity = 0;
    }
    scene.render(position, velocity * 0.32, dt, !!drag, active, reduced.matches);
    if (!reduced.matches) requestFrame();
  }
  function pause() {
    cancelAnimationFrame(frameId);
    frameId = 0;
  }
  let position = Number(history.state?.orbit ?? 0),
    target = position,
    velocity = 0;
  let active = -1,
    snapTimer = 0,
    wheelTime = -Infinity;
  let drag: {
    id: number;
    x: number;
    y: number;
    axis: "" | "x" | "y";
    time: number;
    start: number;
    last: number;
    speed: number;
  } | null = null;
  function step(delta: number) {
    invalidate();
    clearTimeout(snapTimer);
    target = Math.round(target) + delta;
    if (!scene || reduced.matches) {
      position = target;
      velocity = 0;
    }
  }
  function display(index: number) {
    if (index === active) return;
    active = index;
    invalidate();
    if (scene) {
      if (index === -1) scene.inspection.release();
      else scene.inspection.reset();
      examine = null;
    }
    main.classList.toggle("open", index !== -1);
    if (index === -1) {
      dialog.close();
      mouse.active = false;
      return;
    }
    clearTimeout(snapTimer);
    target = position;
    velocity = 0;
    panels.forEach((panel, i) => (panel.hidden = i !== index));
    document.querySelector("#sectionName")!.textContent =
      panels[index].querySelector("strong[data-title]")!.textContent;
    if (index === 3)
      readPage()
        .then(({ cards }) => {
          if (!cards.length) return;
          fill(panels[3].querySelector<HTMLElement>(".mail-card")!, cards[0]);
          panels[3].querySelector("strong")!.textContent = "见字如面";
        })
        .catch(() => {
          /* Keep the sample card available offline. */
        });
    dialog.showModal();
  }
  function open(index: number) {
    if (active !== -1) return;
    if (scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
    const orbit = Math.round(position);
    history.replaceState({ ...history.state, orbit }, "");
    void navigate("#preview-" + index, { state: { orbit, peek: index } });
    display(index);
  }
  function close() {
    if (active !== -1) history.back();
  }
  window.addEventListener("popstate", (e) => {
    display(e.state?.peek ?? -1);
    step(0);
  }, { signal });
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  dialog.querySelector<HTMLButtonElement>(".close")!.onclick = close;
  // Drag the enlarged object around its own center without moving the orbit.
  let examine: {
    x: number;
    y: number;
    id: number;
    pitch: number;
    yaw: number;
  } | null = null;
  let rotated = false;
  dialog.onpointerdown = (e) => {
    rotated = false;
    if (
      e.target !== dialog ||
      !scene ||
      active === 4 ||
      e.button !== 0 ||
      !e.isPrimary
    )
      return;
    point(e);
    if (scene.pick() !== active) return;
    examine = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      ...scene.inspection.grab(),
    };
    dialog.setPointerCapture(e.pointerId);
  };
  dialog.onpointermove = (e) => {
    if (!examine || !scene || examine.id !== e.pointerId) return;
    const dx = e.clientX - examine.x,
      dy = e.clientY - examine.y;
    if (!rotated && Math.hypot(dx, dy) < 5) return;
    rotated = true;
    invalidate();
    scene.inspection.yaw =
      examine.yaw + (dx * 6.28) / Math.max(250, canvas.clientWidth * 0.48);
    scene.inspection.pitch = Math.max(
      -0.94,
      Math.min(0.94, examine.pitch + dy * 0.009),
    );
  };
  dialog.onpointerup = dialog.onpointercancel = () => {
    if (examine && scene) {
      scene.inspection.release();
      rotated = true;
    }
    examine = null;
  };
  dialog.onclick = (e) => {
    if (e.target === dialog && !rotated) close();
  };

  tags.forEach(
    (tag, i) =>
      (tag.onclick = (e) => {
        if (!e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          open(i);
        }
      }),
  );
  document
    .querySelectorAll<HTMLButtonElement>("[data-direction]")
    .forEach((b) => (b.onclick = () => step(Number(b.dataset.direction))));
  stage.querySelectorAll<HTMLAnchorElement>(".still").forEach(
    (a, i) =>
      (a.onclick = (e) => {
        e.preventDefault();
        open(i);
      }),
  );
  const photos = [
    ...document.querySelectorAll<HTMLButtonElement>(".prints button"),
  ];
  photos.forEach(
    (button) =>
      (button.onclick = (e) => {
        if (e.isTrusted && button.matches("[aria-pressed=true]")) {
          void navigate(button.dataset.href!);
          return;
        }
        photos.forEach((b) =>
          b.setAttribute("aria-pressed", String(b === button)),
        );
        panels[2].querySelector("strong")!.textContent =
          button.getAttribute("aria-label");
        panels[2].querySelector("time")!.textContent = button.dataset.date!;
        panels[2].querySelector<HTMLAnchorElement>(".caption a")!.href =
          button.dataset.href!;
        history.replaceState(
          { ...history.state, print: photos.indexOf(button) },
          "",
        );
      }),
  );
  window.addEventListener("keydown", (e) => {
    if (document.querySelector("#footprints[open]")) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const direction = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!direction) return;
    if (active === 2) {
      e.preventDefault();
      photos[
        (photos.findIndex((b) => b.matches("[aria-pressed=true]")) +
          direction +
          3) %
          3
      ].click();
    }
    if (active === -1 && scrollY < main.clientHeight) {
      e.preventDefault();
      step(direction);
    }
  }, { signal });
  function point(e: PointerEvent) {
    invalidate();
    const box = canvas.getBoundingClientRect();
    mouse.active = e.pointerType === "mouse";
    mouse.x = ((e.clientX - box.left) * 2) / box.width - 1;
    mouse.y = 1 - ((e.clientY - box.top) * 2) / box.height;
  }
  // Wait for the native click before mounting the preview. Otherwise the
  // compatibility click from a touch can land on a newly opened postcard/photo.
  let picked = -1;
  canvas.onclick = () => {
    if (picked !== -1) open(picked);
    picked = -1;
  };
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary || active !== -1) return;
    picked = -1;
    point(e);
    clearTimeout(snapTimer);
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: position,
      axis: "",
      last: position,
      time: e.timeStamp,
      speed: 0,
    };
    target = position;
    velocity = 0;
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    point(e);
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.axis && Math.hypot(dx, dy) < 6) return;
    if (!drag.axis) drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    const delta = drag.axis === "x" ? dx : -dy;
    target =
      drag.start +
      delta /
        Math.max(
          132,
          Math.min(stage.clientWidth * 0.28, stage.clientHeight * 0.56),
        );
    const elapsed = Math.max(5, e.timeStamp - drag.time);
    const measured = (target - drag.last) / elapsed;
    drag.speed += (measured - drag.speed) * (1 - Math.exp(-elapsed / 33));
    drag.last = target;
    drag.time = e.timeStamp;
  };
  canvas.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    point(e);
    if (drag.axis) {
      const release = reduced.matches
        ? 0
        : drag.speed *
          1000 *
          Math.exp(-Math.max(0, e.timeStamp - drag.time) / 52);
      const momentum = 1.08 * Math.tanh(release * 0.146);
      target = Math.round(target + momentum);
      velocity = Math.max(-6, Math.min(6, velocity * 0.48 + release * 0.52));
    } else {
      picked = scene?.pick() ?? -1;
      if (picked === -1) step(0);
    }
    drag = null;
    if (!mouse.active) mouse.x = mouse.y = 0;
  };
  canvas.onpointercancel = () => {
    drag = null;
    step(0);
  };
  canvas.onpointerleave = () => {
    invalidate();
    if (!drag) {
      mouse.active = false;
      mouse.x = mouse.y = 0;
    }
  };
  window.addEventListener(
    "wheel",
    (e) => {
      if (
        active !== -1 ||
        e.ctrlKey ||
        document.querySelector("#footprints[open]") ||
        drag ||
        !stage.contains(e.target as Node) ||
        Math.abs(e.deltaY) >= Math.abs(e.deltaX)
      )
        return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      invalidate();
      e.preventDefault();
      const first = e.timeStamp - wheelTime > 185;
      if (reduced.matches) {
        if (first) step(Math.sign(delta));
      } else {
        target +=
          Math.sign(delta) *
          Math.min(
            0.96,
            Math.max(
              first ? 0.53 : 0,
              (Math.abs(delta) * (e.deltaMode ? 18 : 1)) / 390,
            ),
          );
        target = Math.max(position - 2, Math.min(position + 2, target));
        clearTimeout(snapTimer);
        snapTimer = window.setTimeout(() => step(0), 130);
      }
      wheelTime = e.timeStamp;
    },
    { signal, passive: false },
  );
  signal.addEventListener("abort", () => clearTimeout(snapTimer));
  async function start() {
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!context) return;
    const { gallery } = await import("./gallery");
    if (signal.aborted) return;
    const view = await gallery(canvas, context, mouse, invalidate);
    if (signal.aborted) return view.dispose();
    scene = view;
    previous = lastInput = performance.now();
    frame(previous);
    main.classList.add("ready");
    const loop = () => {
      if (document.hidden || !visible) pause();
      else invalidate();
    };
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      loop();
    });
    viewport.observe(main);
    const theme = new MutationObserver(invalidate);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    reduced.addEventListener("change", invalidate, { signal });
    window.addEventListener("scroll", invalidate, { signal, passive: true });
    document.addEventListener("visibilitychange", loop, { signal });
    window.addEventListener("pageshow", loop, { signal });
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      pause();
      main.classList.remove("ready");
      scene = undefined;
    });
    canvas.addEventListener("webglcontextrestored", () => location.reload(), { signal });
    window.addEventListener("pagehide", pause, { signal });
    signal.addEventListener("abort", () => {
      pause();
      scene = undefined;
      viewport.disconnect();
      theme.disconnect();
      view.dispose();
    });
  }
  if (history.state?.peek === 2) photos[history.state.print]?.click();
  if (panels[history.state?.peek]) display(history.state.peek);
  start().catch((error) => console.warn("使用静态物件预览", error));
});
