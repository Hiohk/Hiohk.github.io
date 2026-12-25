let releaseNavigation = () => {};
let gridMode = false,
  readingSize = 0;
function mountNavigation(page, route) {
  releaseNavigation();
  const controller = new AbortController();
  const { signal } = controller;
  const tools = $("header .tools"),
    nav = $("#dock"),
    shell = $(".launcher"),
    handle = $(".handle"),
    menu = $("#menu");
  const entries = Array.from(nav.querySelectorAll("a"));
  const active = { read: "writing", case: "work", space: "life" }[page] || page;
  const at = Math.max(0, links.indexOf(active));
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const hover = matchMedia("(hover:hover) and (pointer:fine)");
  const on = (node, event, handler) =>
    node.addEventListener(event, handler, { signal });
  const tool = (text, action, aria = text) => {
    const b = document.createElement("button");
    b.textContent = text;
    b.ariaLabel = aria;
    b.onclick = action;
    tools.append(b);
    return b;
  };
  const back = (text, href) => {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = "← " + text;
    tools.append(a);
  };
  if (page === "work") {
    const button = tool(
      "",
      () => {
        gridMode = !gridMode;
        layout();
      },
      "切换作品布局",
    );
    const grid = document.createElement("div");
    grid.className = "products all";
    grid.innerHTML = projects.map((_, i) => project(i)).join("");
    $(".collection").append(grid);
    function layout() {
      button.textContent = gridMode ? "列表视图" : "网格视图";
      $(".catalog").hidden = gridMode;
      grid.hidden = !gridMode;
    }
    layout();
  }
  if (page === "case") {
    const i = Number(route.at(-1));
    selectedWork = i;
    $(".case main > a").remove();
    back("全部作品", "#work");
    tools.insertAdjacentHTML("beforeend", "<b>" + projects[i] + "</b>");
    tool(
      "‹",
      () =>
        (location.hash =
          "case" + ((i + projects.length - 1) % projects.length)),
      "上一个项目",
    );
    tool(
      "›",
      () => (location.hash = "case" + ((i + 1) % projects.length)),
      "下一个项目",
    );
  }
  if (page === "writing") {
    tools.innerHTML =
      '<input type="search" aria-label="搜索文章" placeholder="搜索文章" />';
    const rows = Array.from(document.querySelectorAll(".book .row"));
    const empty = document.createElement("p");
    empty.textContent = "没有匹配的文章";
    empty.hidden = true;
    rows[0].parentElement.append(empty);
    tools.firstChild.oninput = (e) => {
      const q = e.target.value.trim().toLowerCase();
      rows.forEach(
        (row) => (row.hidden = !row.textContent.toLowerCase().includes(q)),
      );
      empty.hidden = rows.some((r) => !r.hidden);
    };
  }
  if (page === "read") {
    back("文章目录", "#writing");
    $(".reading aside a").remove();
    const bar = document.createElement("progress");
    bar.max = 1;
    bar.ariaLabel = "阅读进度";
    tools.append(bar);
    const measure = () =>
      (bar.value =
        scrollY /
        Math.max(1, document.documentElement.scrollHeight - innerHeight));
    on(window, "scroll", measure);
    on(window, "resize", measure);
    const resize = () => {
      document
        .querySelectorAll(".reading article p")
        .forEach((p) => (p.style.fontSize = 1 + readingSize * 0.12 + "em"));
      measure();
    };
    tool(
      "Aa",
      () => {
        readingSize = (readingSize + 1) % 3;
        resize();
      },
      "循环切换正文字号",
    );
    resize();
  }
  if (page === "life" || page === "space") {
    tools.append($(".modes"));
    tool("⛶", () => $(".full").click(), "放大照片");
  }
  if (page === "mail")
    tool("写明信片", () => {
      $("textarea").focus();
      $("textarea").scrollIntoView({ block: "center" });
    });
  if (page === "about") {
    tools.innerHTML =
      '<a href="https://github.com/Hiohk" target="_blank" rel="noopener">GitHub ↗</a>';
    tool("打印履历", () => window.print());
  }
  if (page === "stats") back("返回首页", "#home");
  let timer,
    press,
    armed = true,
    restore = menu;
  const opened = () => !nav.inert;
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
    if (open) restore = document.activeElement === handle ? handle : menu;
    nav.inert = !open;
    document.body.classList.toggle("open", open);
    for (const b of [menu, handle])
      b.setAttribute("aria-expanded", String(open));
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
      a.style.setProperty("--s", 1 + 0.64 * weight);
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
    if (links[i] === active) a.setAttribute("aria-current", "page");
    a.style.setProperty("--distance", i - 2.5);
    a.style.setProperty("--delay", Math.abs(i - 2.5) * 32 + "ms");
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
          { duration: 265, easing: "ease-out" },
        );
      press = setTimeout(
        () => {
          set(false);
          if (location.hash === a.hash || (!location.hash && i === 0))
            scrollTo({
              top: 0,
              behavior: reduced.matches ? "instant" : "smooth",
            });
          else location.hash = a.hash;
        },
        reduced.matches ? 0 : 225,
      );
    };
  });
  menu.onclick = (e) => {
    set(!opened(), !e.detail);
    if (opened()) later(5000);
  };
  handle.onclick = (e) => {
    set(true, !e.detail);
    later(5000);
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
    later(470);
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
      armed = false;
      set(false, true);
    }
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      const i = entries.indexOf(document.activeElement);
      entries[
        ((i < 0 ? at : i) + (e.key === "ArrowLeft" ? -1 : 1) + entries.length) %
          entries.length
      ].focus({ preventScroll: true });
    }
  });
  releaseNavigation = () => {
    controller.abort();
    clearTimeout(timer);
    clearTimeout(press);
  };
}
