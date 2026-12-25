const $ = (selector) => document.querySelector(selector);
const reduce = matchMedia("(prefers-reduced-motion:reduce)");
const hero = $(".hero"),
  scene = $(".stage"),
  intro = $(".hello"),
  works = $("#works"),
  lead = $("#works .p0"),
  journal = $(".journal"),
  photo = $(".photohero"),
  end = $(".end");
const sky = $(".sky");
const rows = [...journal.querySelectorAll(".row")];
const wrap = (el, cls) => {
  const parent = document.createElement("div");
  parent.className = cls;
  el.before(parent);
  parent.append(el);
  return parent;
};
const start = $(".opening");
const feature = wrap(lead, "feature");
const reel = wrap(photo, "reel");

const cover = lead.querySelector("img");
const copy = lead.querySelector("div");
const productShot = document.createElement("img");
productShot.src = "/images/waveform.webp";
productShot.className = "interface";
productShot.alt = "Waveform 多轨编辑界面";
lead.append(productShot);
const sheet = $(".sheet");
const progress = document.createElement("div");
progress.className = "progress";
document.body.append(progress);
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const style = (el, transform, opacity = 1) => {
  el.style.transform = transform;
  el.style.opacity = opacity;
};
const hide = (el, amount) => {
  el.inert = amount < 0.05;
};
let raf = 0;
function draw() {
  raf = 0;
  const vh = innerHeight,
    mobile = innerWidth <= 800;
  const box = start.getBoundingClientRect(),
    stage = feature.getBoundingClientRect(),
    book = journal.getBoundingClientRect(),
    film = reel.getBoundingClientRect(),
    out = end.getBoundingClientRect();
  const h = hero.offsetHeight;
  const total = document.documentElement.scrollHeight - vh;
  const first = ease(-box.top, 0, Math.max(box.height - h + vh * 0.27, 1));
  const t = ease(-stage.top, 0, Math.max(1, stage.height - vh));
  const rise = ease(stage.top / vh, 1, 0.06);
  const turn = ease(book.top / vh, 0.9, 0.15);
  const frame = ease(film.top / vh, 1, 0.02);
  const drift = ease(-film.top, 0, Math.max(1, film.height - vh));
  const finish = ease(out.top / vh, 0.95, 0.46);
  const cards = [...works.querySelectorAll(".p1,.p2")];
  const positions = cards.map(
    (card) => card.parentElement.getBoundingClientRect().top + card.offsetTop,
  );
  style(progress, "scaleX(" + clamp(scrollY / total) + ")");
  const fly = ease(first, 0.03, 0.89),
    fade = 1 - ease(first, 0.1, 0.47);
  hero.style.opacity = 1 - ease(first, 0.68, 1);
  style(
    sky,
    `translate3d(${-32 * first}%,${-28 * first}%,0) rotate(${-43 * first}deg) scale(${1 + 1.65 * first})`,
    1 - ease(first, 0.41, 0.96),
  );
  style(
    intro,
    `translate3d(${-24 * fly}vw,${-16 * fly}vh,0) scale(${1 + 0.28 * fly})`,
    fade,
  );
  style(
    scene,
    `translate3d(${mobile ? 0 : -18 * fly}vw,${-15 * fly}vh,0)`,
    1 - ease(first, 0.65, 0.94),
  );
  hide(scene, 1 - ease(first, 0.65, 0.94));
  hide(intro, fade);
  hero.querySelector(".scroll").style.opacity = 1 - ease(first, 0, 0.16);
  scene.dataset.fly = String(fly);
  style(
    lead,
    "perspective(1400px) rotateX(" +
      (1 - rise) * 46 +
      "deg) scale(" +
      (0.54 + 0.46 * rise) +
      ")",
  );
  const zoom = ease(t, 0.04, 0.8);
  const swap = ease(t, 0.23, 0.72);
  style(
    cover,
    "translateX(" + -18 * zoom + "%) scale(" + (1 + zoom * 1.35) + ")",
    1 - swap,
  );
  style(copy, "translateY(" + -80 * zoom + "px)", 1 - ease(t, 0, 0.34));
  style(
    productShot,
    "perspective(1300px) translateY(" +
      (1 - swap) * 38 +
      "%) rotateX(" +
      (1 - swap) * 63 +
      "deg) scale(" +
      (0.34 + 0.66 * swap) +
      ")",
    swap,
  );
  lead.style.setProperty("--reveal", swap);
  cards.forEach((el, i) => {
    const q = ease(positions[i] / vh, 1, 0.48 - i * 0.12);
    style(
      el,
      "translateY(" + (1 - q) * 70 + "px) scale(" + (0.94 + 0.06 * q) + ")",
      0.22 + 0.78 * q,
    );
  });
  style(
    sheet,
    "translateX(" + -15 * turn + "%) rotate(" + -8 * turn + "deg)",
    turn,
  );
  style(
    journal.querySelector("img"),
    "perspective(900px) translateX(" +
      24 * turn +
      "%) rotateY(" +
      -32 * turn +
      "deg) rotate(" +
      (20 - 16 * turn) +
      "deg) scale(" +
      (1 - 0.23 * turn) +
      ")",
  );
  rows.forEach((r, i) => {
    let q = ease(turn, 0.06 + i * 0.12, 0.65 + i * 0.15);
    style(r, "translateY(" + (1 - q) * 55 + "px)", q);
  });
  photo.style.clipPath =
    "inset(" +
    25 * (1 - frame) +
    "% " +
    39 * (1 - frame) +
    "% round " +
    34 * (1 - frame) +
    "px)";
  style(
    photo.querySelector("img"),
    "scale(" +
      (1.65 - 0.65 * frame + 0.12 * drift) +
      ") translateX(" +
      -3 * drift +
      "%)",
  );
  style(
    photo.querySelector("div"),
    "translateY(" + (1 - frame) * 60 + "px)",
    ease(frame, 0.5, 1),
  );
  style(
    end.querySelector("h2"),
    "translateY(" +
      (1 - finish) * 65 +
      "px) scale(" +
      (0.88 + 0.12 * finish) +
      ")",
    finish,
  );
}
const update = () => {
  if (!raf && !reduce.matches) raf = requestAnimationFrame(draw);
};
reduce.addEventListener("change", () => location.reload());
if (!reduce.matches) {
  document.body.classList.add("cinema");
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}
