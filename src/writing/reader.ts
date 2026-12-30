const progress =
  document.querySelector<HTMLProgressElement>(".reading-progress")!;
const toc = document.querySelector<HTMLDetailsElement>(".reader details")!;
const links = [...toc.querySelectorAll("a")];
const headings = [...document.querySelectorAll<HTMLElement>(".prose h2")];
const narrow = matchMedia("(max-width: 780px), (max-aspect-ratio: 1/1)");
const resize = () => (toc.open = !narrow.matches);
resize();
narrow.onchange = resize;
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
window.addEventListener("scroll", update, { passive: true });
window.addEventListener("resize", update);
const sizeKey = "hakliu.readerSize";
const sizes = ["100%", "112%", "124%"];
const prose = document.querySelector<HTMLElement>(".prose")!;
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
window.addEventListener("pageshow", restoreSize);
restoreSize();
document.querySelectorAll("pre").forEach((pre) => {
  const button = document.createElement("button");
  const frame = document.createElement("div");
  frame.className = "code-frame";
  pre.before(frame);
  frame.append(pre, button);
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
const drawing = document.querySelector<HTMLButtonElement>(".drawing");
const dialog = document.querySelector<HTMLDialogElement>(".zoom")!;
if (drawing) {
  dialog.append(drawing.firstElementChild!.cloneNode(true));
  drawing.onclick = () => dialog.showModal();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
}
export {};
