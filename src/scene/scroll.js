import { onPage } from "../page";

onPage(".opening", (signal) => {
  // All positions come from the current scroll offset, so reversing a gesture
  // also reverses the transition. Content remains available without scripting.
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const opening = document.querySelector(".opening");
  const stage = opening.querySelector(".stage");
  const controls = opening.querySelectorAll(".scroll, .switches, .foot-trigger");
  const intro = opening.querySelector(".hello");
  const notes = document.querySelector(".notebook");
  const shelf = document.querySelector("#books");
  const shelfScene = shelf.querySelector(".shelf-scene");
  const frames = document.querySelector(".frames");
  const film = document.querySelector(".film");
  const roll = document.querySelector(".roll");
  const post = document.querySelector(".post");
  const bound = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => v * v * (3 - 2 * v);
  const reveal = (top, height, distance) =>
    ease(bound((height - top) / (height * distance)));
  let frame = 0;
  function setInert(el, hidden) {
    if (el.inert !== hidden) el.inert = hidden;
  }
  function syncControls(flight) {
    for (const el of controls) setInert(el, flight >= 1 / 3);
    setInert(intro, flight >= 0.74);
    setInert(stage, flight >= 0.98);
  }
  function draw() {
    frame = 0;
    const height = innerHeight;
    const top = opening.getBoundingClientRect().top;
    const book = notes.getBoundingClientRect();
    const page = notes.querySelector(".spread").offsetHeight;
    const rack = shelf.getBoundingClientRect();
    const gallery = roll.getBoundingClientRect();
    const filmStart = parseFloat(getComputedStyle(film).top) || 0;
    const travel = Math.max(1, gallery.height - film.offsetHeight);
    const pan = bound((filmStart - gallery.top) / travel);
    const maxPan = frames.scrollWidth - frames.clientWidth;
    const fanStart = parseFloat(getComputedStyle(shelfScene).top) || 0;
    const fanTravel = Math.max(1, rack.height - shelfScene.offsetHeight);
    const postTop = post.getBoundingClientRect().top;
    const flight = ease(bound(-top / (height * 0.83)));
    syncControls(flight);
    const fly = String(flight * 0.8);
    if (stage.dataset.fly !== fly) stage.dataset.fly = fly;
    opening.style.setProperty("--flight", flight);
    const start = Math.max(26, (height - page) / 2);
    const flip = ease(
      bound(
        (start + height * 0.1 - book.top) /
          Math.max(1, (book.height - page) * 0.94),
      ),
    );
    notes.style.setProperty("--flip", flip);
    shelf.style.setProperty(
      "--fan",
      ease(
        bound(
          (fanStart + height * 0.28 - rack.top) / (fanTravel + height * 0.14),
        ),
      ),
    );
    roll.style.setProperty("--focus", reveal(gallery.top, height, 0.88));
    if (gallery.top > height || gallery.bottom < 0) delete frames.dataset.manual;
    if (
      !frames.dataset.manual &&
      Math.abs(frames.scrollLeft - pan * maxPan) > 0.6
    )
      frames.scrollTo({ left: pan * maxPan, behavior: "instant" });
    post.style.setProperty(
      "--turn",
      reveal(postTop, height, Math.min(0.74, post.offsetHeight / height)),
    );
  }
  function update() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function setup() {
    document.body.classList.toggle("kinetic", motion.matches);
    if (motion.matches) {
      draw();
      addEventListener("scroll", update, { signal, passive: true });
      addEventListener("resize", update, { signal });
    } else {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
      cancelAnimationFrame(frame);
      frame = 0;
      notes.style.removeProperty("--flip");
      shelf.style.removeProperty("--fan");
      roll.style.removeProperty("--focus");
      post.style.removeProperty("--turn");
      syncControls(0);
      stage.dataset.fly = "0";
    }
  }
  motion.addEventListener("change", setup, { signal });
  signal.addEventListener("abort", () => cancelAnimationFrame(frame));
  setup();
});
