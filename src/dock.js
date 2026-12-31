import { onPage } from "./page";
import { navigate } from "astro:transitions/client";

onPage("#dock", (signal) => {
  const $ = (selector) => document.querySelector(selector);
  const nav = $("#dock"),
    shell = $(".launcher"),
    handle = $(".handle"),
    menu = $("#menu");
  const entries = Array.from(nav.querySelectorAll("a"));
  const work = document.body.classList.contains("work-site");
  const at = Math.max(
    0,
    entries.findIndex((a) => a.hasAttribute("aria-current")),
  );
  const on = (node, event, handler) =>
    node.addEventListener(event, handler, { signal, capture: event === "keydown" });
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const hover = matchMedia("(hover:hover) and (pointer:fine)");
  let timer,
    press,
    armed = true,
    restore = menu;
  const opened = () => !nav.inert;
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    clearTimeout(press);
  });
  const modal = () => !!$("dialog[open]");
  function reset() {
    for (const a of entries) {
      a.style.removeProperty("--s");
      a.style.removeProperty("--x");
      a.classList.remove("near");
    }
  }
  function set(open, keyboard = false) {
    if (open && modal()) return;
    clearTimeout(timer);
    if (open === opened()) return;
    if (open) {
      const origin = document.activeElement;
      restore =
        origin === handle ||
        (!work &&
          keyboard &&
          origin instanceof HTMLElement &&
          origin !== document.body)
          ? origin
          : menu;
    } else if (!work) {
      clearTimeout(press);
    }
    nav.inert = !open;
    document.body.classList.toggle("open", open);
    for (const b of [menu, handle]) b.setAttribute("aria-expanded", String(open));
    if (open && keyboard) entries[at].focus({ preventScroll: true });
    if (!open) {
      reset();
      if (keyboard) restore.focus({ preventScroll: true });
    }
  }
  function later(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (
        !nav.querySelector(":focus-visible") &&
        !(hover.matches && nav.matches(":hover"))
      )
        set(false);
    }, ms);
  }
  function amplify(x) {
    if (reduced.matches) return;
    const width = entries[0].offsetWidth;
    const center = entries[0].getBoundingClientRect().left + width / 2;
    entries.forEach((a, i) => {
      const d = (center + i * width - x) / width;
      const weight = Math.exp(-d * d * 1.35);
      a.style.setProperty("--s", 1 + (work ? 0.64 : 0.48) * weight);
      a.style.setProperty(
        "--x",
        Math.sign(d) *
          Math.min(1, Math.abs(d) * 2) *
          18 *
          Math.exp(-Math.abs(d) * 0.39) +
          "px",
      );
      a.classList.toggle("near", Math.abs(d) < 0.5);
    });
  }
  entries.forEach((a, i) => {
    a.style.setProperty("--distance", i - 2.5);
    a.style.setProperty("--delay", Math.abs(i - 2.5) * (work ? 32 : 18) + "ms");
    a.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      clearTimeout(press);
      if (!reduced.matches)
        a.querySelector("i").animate(
          [
            { translate: "0 0" },
            { translate: "0 5px", scale: ".84" },
            { translate: "0 -13px" },
            { translate: "0 0" },
          ],
          { duration: work ? 265 : 170, easing: "ease-out" },
        );
      press = setTimeout(
        () => {
          set(false, !work && !e.detail && location.href === a.href);
          if (location.href === a.href)
            scrollTo({
              top: 0,
              behavior: reduced.matches ? "instant" : "smooth",
            });
          else void navigate(a.href);
        },
        reduced.matches ? 0 : work ? 225 : 145,
      );
    };
  });
  menu.onclick = (e) => {
    set(!opened(), !e.detail);
    if (opened() && work) later(5000);
  };
  handle.onclick = (e) => {
    set(true, !e.detail);
    if (work) later(5000);
  };
  nav.querySelector("button").onclick = (e) => {
    armed = false;
    set(false, !e.detail);
  };
  nav.onpointermove = (e) => {
    if (e.pointerType === "mouse") amplify(e.clientX);
  };
  nav.onpointerleave = () => {
    reset();
    if (work || hover.matches) later(470);
  };
  nav.onfocusout = () => later(470);
  nav.onpointerenter = () => clearTimeout(timer);
  on(document, "pointermove", (e) => {
    if (!hover.matches || e.pointerType !== "mouse" || modal()) return;
    const dy = innerHeight - e.clientY,
      dx = Math.abs(e.clientX - innerWidth / 2);
    if (dy > 55 || dx > 150) armed = true;
    if (!opened()) {
      handle.classList.toggle("sensing", armed && dy < 65 && dx < 155);
      if (armed && dy < 18 && dx < 112) {
        set(true);
        later(1450);
      }
    }
  });
  on(document, "pointerdown", (e) => {
    if (!shell.contains(e.target) && !menu.contains(e.target)) set(false);
  });
  on(window, "scroll", () => {
    armed = false;
    set(false);
  });
  on(window, "keydown", (e) => {
    if (modal() || e.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      set(!opened(), true);
      return;
    }
    if (!opened()) return;
    if (e.key === "Escape") {
      e.stopImmediatePropagation();
      armed = false;
      set(false, true);
      return;
    }
    if (
      !work &&
      e.target instanceof Element &&
      e.target.closest("input, textarea, select, [contenteditable]")
    )
      return;
    if (!work && (e.key === "Home" || e.key === "End")) {
      e.stopImmediatePropagation();
      e.preventDefault();
      entries[e.key === "Home" ? 0 : entries.length - 1].focus({
        preventScroll: true,
      });
    }
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.stopImmediatePropagation();
      e.preventDefault();
      const i = entries.indexOf(document.activeElement);
      entries[
        ((i < 0 ? at : i) + (e.key === "ArrowLeft" ? -1 : 1) + entries.length) %
          entries.length
      ].focus({ preventScroll: true });
    }
  });
});
