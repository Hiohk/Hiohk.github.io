import { onPage } from "../page";

onPage(".reader", (signal, from) => {
  const source = from && new URL(from);
  if (source && source.origin === location.origin && source.pathname === "/writing/" && source.search) {
    for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-catalog-return]"))
      link.search = source.search;
  }
  const progress =
    document.querySelector<HTMLProgressElement>(".reading-progress")!;
  const toc = document.querySelector<HTMLDetailsElement>(".reader details")!;
  const links = [...toc.querySelectorAll("a")];
  const headings = [...document.querySelectorAll<HTMLElement>(".prose h2")];
  const narrow = matchMedia("(max-width: 780px), (max-aspect-ratio: 1/1)");
  const resize = () => (toc.open = !narrow.matches);
  resize();
  narrow.addEventListener("change", resize, { signal });
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.value = max > 0 ? scrollY / max : 1;
    const idx =
      scrollY >= max - 1
        ? links.length - 1
        : Math.max(
            0,
            headings.filter(
              (h) => h.getBoundingClientRect().top < innerHeight * 0.25,
            ).length - 1,
          );
    links.forEach((a, i) => {
      if (i === idx) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  };
  links.forEach(
    (link) =>
      (link.onclick = () => {
        if (narrow.matches) toc.open = false;
      }),
  );
  window.addEventListener("scroll", update, { signal, passive: true });
  window.addEventListener("resize", update, { signal });
  const sizeKey = "hakliu.readerSize";
  const sizes = ["100%", "112%", "124%"];
  const prose = document.querySelector<HTMLElement>(".prose")!;
  const resume = document.querySelector<HTMLButtonElement>("#resume-reading")!;
  const progressKey = `hakliu.reading:${location.pathname}`;
  let saved = 0;
  try {
    saved = Number(localStorage.getItem(progressKey));
  } catch (error) {
    console.warn("无法读取阅读进度", error);
  }
  if (!location.hash && saved > 0 && saved < 1) {
    resume.textContent = `继续阅读 · ${Math.round(saved * 100)}%`;
    resume.hidden = false;
    resume.onclick = () => {
      resume.hidden = true;
      scrollTo({
        top: saved * (document.documentElement.scrollHeight - innerHeight),
        behavior: "instant",
      });
    };
  }
  function saveProgress() {
    if (progress.value < 0.03) return;
    try {
      if (progress.value >= 0.98) localStorage.removeItem(progressKey);
      else localStorage.setItem(progressKey, String(progress.value));
    } catch (error) {
      console.warn("无法保存阅读进度", error);
    }
  }
  window.addEventListener("pagehide", saveProgress, { signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveProgress();
  }, { signal });
  const copyLink = document.querySelector<HTMLButtonElement>("#copy-link")!;
  copyLink.onclick = async () => {
    const status = copyLink.nextElementSibling!;
    const url = new URL(location.pathname, location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "链接已复制";
    } catch {
      status.textContent = url;
      window.getSelection()?.selectAllChildren(status);
    }
  };
  const sizeButton = document.querySelector<HTMLButtonElement>("#size")!;
  let size = 0;
  function applySize() {
    prose.style.fontSize = sizes[size];
    sizeButton.ariaLabel = `循环切换正文字号，当前 ${sizes[size]}`;
    update();
  }
  function restoreSize() {
    try {
      const saved = localStorage.getItem(sizeKey);
      size = Math.max(0, sizes.indexOf(saved ?? ""));
    } catch (error) {
      console.warn("无法读取正文字号", error);
    }
    applySize();
  }
  sizeButton.onclick = () => {
    size = (size + 1) % sizes.length;
    applySize();
    try {
      localStorage.setItem(sizeKey, sizes[size]);
    } catch (error) {
      console.warn("无法保存正文字号", error);
    }
  };
  window.addEventListener("pageshow", restoreSize, { signal });
  restoreSize();
  prose.querySelectorAll("pre").forEach((pre) => {
    const button = document.createElement("button");
    button.className = "paper-action";
    const frame = document.createElement("div");
    frame.className = "code-frame";
    pre.before(frame);
    const language = document.createElement("span");
    language.textContent = pre.dataset.language?.toUpperCase() ?? "代码";
    frame.append(language, pre, button);
    const lines = pre.querySelectorAll(".line").length;
    if (lines > 6) {
      const toggle = document.createElement("button");
      toggle.className = "fold-code paper-action";
      const expand = (open: boolean) => {
        toggle.ariaExpanded = String(open);
        toggle.textContent = open ? "收起代码" : `展开全部 ${lines} 行`;
        pre.classList.toggle("collapsed", !open);
        update();
      };
      frame.append(toggle);
      expand(false);
      toggle.onclick = () => expand(toggle.ariaExpanded !== "true");
    }
    button.textContent = "复制代码";
    button.onclick = async () => {
      const code = pre.querySelector("code") ?? pre;
      try {
        await navigator.clipboard.writeText(code.textContent ?? "");
        button.textContent = "已复制";
      } catch {
        window.getSelection()?.selectAllChildren(code);
        button.textContent = "已选中，请手动复制";
      }
      setTimeout(() => (button.textContent = "复制代码"), 2000);
    };
  });
  const dialog = document.querySelector<HTMLDialogElement>(".zoom")!;
  function enlarge(image: Element) {
    dialog.querySelector(".zoom-media")?.remove();
    const clone = image.cloneNode(true) as Element;
    clone.classList.add("zoom-media");
    dialog.append(clone);
    dialog.setAttribute("aria-label", image.getAttribute("alt") || "技术插图");
    dialog.showModal();
  }
  const drawing = document.querySelector<HTMLButtonElement>(".drawing");
  if (drawing) drawing.onclick = () => enlarge(drawing.firstElementChild!);
  prose.querySelectorAll("img").forEach((image) => {
    if (image.closest("a, button")) return;
    const button = document.createElement("button");
    button.className = "zoom-image";
    button.ariaLabel = `放大图片：${image.alt}`;
    const media = image.closest("picture") ?? image;
    media.before(button);
    button.append(media);
    button.onclick = () => enlarge(image);
  });
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  const observer = new ResizeObserver(update);
  observer.observe(document.querySelector(".reader")!);
  signal.addEventListener("abort", () => {
    observer.disconnect();
    saveProgress();
  });
});
