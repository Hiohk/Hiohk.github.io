import { onPage } from "../page";

onPage(".post .hills", (signal) => {
  const post = document.querySelector<HTMLElement>(".post")!;
  const hills = post.querySelector<SVGSVGElement>(".hills")!;
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const ridges = [...hills.querySelectorAll("path")].map((path, i) => {
    const original = path.getAttribute("d")!;
    const edge = path.cloneNode() as SVGPathElement;
    edge.setAttribute("d", original.split("V340")[0]);
    const length = edge.getTotalLength();
    const points = Array.from({ length: 81 }, (_, n) =>
      edge.getPointAtLength((n * length) / 80),
    );
    return { path, original, points, depth: 1 - i * 0.13, x: 720, y: 0, v: 0 };
  });
  let drag: number | null = null,
    start = 0;
  let center = 720,
    pull = 0,
    raf = 0,
    last = 0;
  function schedule() {
    if (!raf && motion.matches) raf = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    raf = 0;
    const dt = Math.min(2, (now - last) / 16.67) || 1;
    last = now;
    let moving = false;
    for (const [i, r] of ridges.entries()) {
      if (!pull && !r.y && !r.v) continue;
      r.x += (center - r.x) * (1 - Math.pow(0.82 + i * 0.025, dt));
      r.v = (r.v + (pull - r.y) * 0.055 * dt) * Math.pow(0.77, dt);
      r.y += r.v * dt;
      const settled = Math.abs(r.y - pull) + Math.abs(r.v) < 0.06;
      if (settled && !pull) {
        r.y = r.v = 0;
        r.path.setAttribute("d", r.original);
        continue;
      }
      moving ||= !settled || Math.abs(r.x - center) > 0.5;
      const curve = r.points.map((p) => {
        const offset = (p.x - r.x) / (235 + i * 26);
        return (
          p.x.toFixed(1) +
          "," +
          (p.y + r.depth * r.y * Math.exp(-offset * offset)).toFixed(1)
        );
      });
      r.path.setAttribute("d", "M" + curve.join("L") + "V340H0Z");
    }
    if (moving) schedule();
  }
  function move(e: PointerEvent) {
    if (!motion.matches || !e.isPrimary) return;
    const rect = hills.getBoundingClientRect();
    center = Math.max(
      0,
      Math.min(1440, ((e.clientX - rect.left) * 1440) / rect.width),
    );
    const dy =
      drag === null
        ? ((e.clientY - rect.top) / rect.height) * 36 - 55
        : ((e.clientY - start) * 340) / rect.height - 45;
    pull = Math.max(drag === null ? -53 : -114, Math.min(80, dy));
    schedule();
  }
  function release() {
    drag = null;
    post.classList.remove("dragging");
    pull = 0;
    schedule();
  }
  hills.addEventListener("pointerdown", (e) => {
    if (!motion.matches || e.button !== 0 || !e.isPrimary) return;
    drag = e.pointerId;
    start = e.clientY;
    hills.setPointerCapture(drag);
    post.classList.add("dragging");
    move(e);
  });
  hills.addEventListener("lostpointercapture", release);
  post.addEventListener("pointermove", move, { passive: true });
  post.addEventListener("pointerleave", release);
  window.addEventListener("blur", release, { signal });
  signal.addEventListener("abort", () => cancelAnimationFrame(raf));
  window.addEventListener(
    "scroll",
    () => {
      if (drag === null && pull) release();
    },
    { signal, passive: true },
  );
  motion.addEventListener("change", () => {
    cancelAnimationFrame(raf);
    raf = 0;
    release();
    for (const r of ridges) {
      r.path.setAttribute("d", r.original);
      r.y = r.v = 0;
    }
  }, { signal });
});
