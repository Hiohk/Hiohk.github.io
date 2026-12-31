import { onPage } from "../page";

onPage(".desk .book", (signal) => {
  const book = document.querySelector<HTMLElement>(".book")!;
  const pages = [...book.querySelectorAll<HTMLElement>(".spread")];
  const [prev, next] = book.querySelectorAll("button");
  const label = book.querySelector("output")!;
  const mobile = matchMedia("(max-width: 780px), (max-aspect-ratio: 1/1)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const requested = Number(new URL(location.href).searchParams.get("page"));
  let current = Number.isInteger(requested)
    ? Math.min(pages.length - 1, Math.max(requested - 1, 0))
    : 0;
  let animating = false;
  function show(n: number) {
    pages.forEach((el, i) => (el.hidden = n !== i));
    current = n;
    label.value = [n + 1, pages.length]
      .map((v) => String(v).padStart(2, "0"))
      .join(" / ");
    prev.disabled = n === 0;
    next.disabled = n === pages.length - 1;
  }
  show(current);
  function flip(dir: number) {
    const to = current + dir;
    if (animating || !pages[to]) return;
    const leaving = pages[current],
      arriving = pages[to];
    const url = new URL(location.href);
    if (to) url.searchParams.set("page", String(to + 1));
    else url.searchParams.delete("page");
    history.replaceState(history.state, "", url);
    const hasFocus =
      document.activeElement === prev || document.activeElement === next;
    if (!reduced.matches) {
      // Keep a stationary sheet beneath each face. The moving leaf contains
      // the old right page and new left page, reversed when paging backwards.
      const moving = document.createElement("div");
      moving.className = "moving " + (dir > 0 ? "forward" : "reverse");
      moving.inert = true;
      const side = dir > 0 ? 1 : 0;
      const base = leaving.children[1 - side].cloneNode(true) as HTMLElement;
      base.classList.add("under");
      if (!mobile.matches) book.append(base);
      const front = mobile.matches
        ? leaving.cloneNode(true)
        : leaving.children[side].cloneNode(true);
      moving.append(front);
      if (!mobile.matches)
        moving.append(arriving.children[1 - side].cloneNode(true));
      base.inert = true;
      book.append(moving);
      animating = true;
      const animation = moving.animate(
        [
          { transform: "rotateY(0deg)" },
          { transform: "rotateY(" + -dir * 85 + "deg)", offset: 0.48 },
          { transform: "rotateY(" + -dir * 180 + "deg)" },
        ],
        {
          duration: mobile.matches ? 400 : 580,
          easing: "cubic-bezier(.36,.04,.17,1)",
          fill: "both",
        },
      );
      const clean = () => {
        moving.remove();
        base.remove();
        animating = false;
      };
      animation.onfinish = animation.oncancel = clean;
    }
    show(to);
    if (hasFocus) (dir > 0 ? prev : next).focus({ preventScroll: true });
  }
  prev.onclick = () => flip(-1);
  next.onclick = () => flip(1);
  document.addEventListener("keydown", (e) => {
    if (
      e.target instanceof Element &&
      e.target.closest("input, .catalog-bar, .paper-select, .paper-select-panel")
    )
      return;
    if (book.closest("[hidden]") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      flip(e.key === "ArrowLeft" ? -1 : 1);
    }
  }, { signal });
  let start: { x: number; y: number; id: number } | null = null;
  let dragged = false;
  book.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || (e.target as Element).closest(".turns"))
      return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    dragged = false;
  });
  book.addEventListener("pointermove", (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (Math.abs(e.clientX - start.x) > 10) {
      book.setPointerCapture(e.pointerId);
      dragged = true;
    }
  });
  book.addEventListener("pointerup", (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - start.y))
      flip(-Math.sign(dx));
    start = null;
  });
  book.onpointercancel = () => {
    start = null;
    dragged = false;
  };
  book.ondragstart = (e) => e.preventDefault();
  book.addEventListener(
    "click",
    (e) => {
      if (dragged && e.detail && !(e.target as Element).closest(".turns"))
        e.preventDefault();
      dragged = false;
    },
    true,
  );
});
