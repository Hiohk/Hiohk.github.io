const search = document.querySelector<HTMLInputElement>("#search")!;
const results = document.querySelector<HTMLElement>("#results")!;
const desk = document.querySelector<HTMLElement>(".desk")!;
const clear = document.querySelector<HTMLButtonElement>("#clear-search")!;
const reset = document.querySelector<HTMLButtonElement>("#reset-filters")!;
const tag = document.querySelector<HTMLSelectElement>("#tag")!;
const year = document.querySelector<HTMLSelectElement>("#year")!;
const notebook = document.querySelector<HTMLButtonElement>("#notebook")!;
const list = document.querySelector<HTMLButtonElement>("#list")!;
const bar = document.querySelector<HTMLElement>(".catalog-bar")!;
const feedback = document.querySelector<HTMLElement>("#feed-feedback")!;
const nativeFilters = matchMedia("(max-width: 680px), (pointer: coarse)");
const panels = [
  ...bar.querySelectorAll<HTMLButtonElement>("[data-catalog-trigger]"),
].map((trigger) => ({
  trigger,
  panel: document.getElementById(trigger.getAttribute("aria-controls")!)!,
}));
const filters = panels.flatMap((item) => {
  const select = item.trigger.parentElement?.querySelector("select");
  if (!select) return [];
  return [
    {
      ...item,
      select,
      options: [
        ...item.panel.querySelectorAll<HTMLButtonElement>("[role=option]"),
      ],
    },
  ];
});
let opened: (typeof panels)[number] | undefined;
let listMode = false;
const entries = [...results.querySelectorAll("a")].map((link) => ({
  link,
  title: link.querySelector("strong")!.textContent!,
  meta: link.querySelector("small")!.textContent!.trim(),
  intro: link.querySelector("p")!.textContent!,
  body: link.dataset.content!,
}));

function highlight(node: HTMLElement, text: string, query: string) {
  node.replaceChildren();
  const lower = text.toLowerCase();
  let start = 0;
  while (query) {
    const index = lower.indexOf(query, start);
    if (index < 0) break;
    const mark = document.createElement("mark");
    mark.textContent = text.slice(index, index + query.length);
    node.append(text.slice(start, index), mark);
    start = index + query.length;
  }
  node.append(text.slice(start));
}

function render() {
  const q = search.value.trim().toLowerCase();
  const filtering = !!(q || tag.value || year.value);
  const showList = listMode || filtering;
  notebook.ariaPressed = String(!showList);
  list.ariaPressed = String(showList);
  clear.hidden = !search.value;
  reset.hidden = !filtering;
  desk.hidden = showList;
  results.hidden = !showList;
  for (const { select, trigger, options } of filters) {
    const selected = select.selectedOptions[0];
    const label = selected.dataset.label ?? selected.text;
    trigger.querySelector("span")!.textContent = label;
    trigger.setAttribute(
      "aria-label",
      `${select.getAttribute("aria-label")}：${label}`,
    );
    trigger.toggleAttribute("data-active", !!select.value);
    select.toggleAttribute("data-active", !!select.value);
    for (const option of options) {
      option.setAttribute(
        "aria-selected",
        String(option.dataset.value === select.value),
      );
    }
  }
  if (!showList) return;
  let count = 0;
  for (const { link, title, meta, intro, body } of entries) {
    const index = body.toLowerCase().indexOf(q);
    const inIntro = intro.toLowerCase().includes(q);
    link.hidden =
      (!!year.value && link.dataset.year !== year.value) ||
      (!!tag.value && !link.dataset.tags!.split(" / ").includes(tag.value)) ||
      (index < 0 &&
        !inIntro &&
        !title.toLowerCase().includes(q) &&
        !meta.toLowerCase().includes(q));
    if (link.hidden) continue;
    count++;
    const start = Math.max(0, index - 28);
    const end = index + q.length + 52;
    const excerpt =
      index >= 0 && !inIntro
        ? (start ? "…" : "") +
          body.slice(start, end) +
          (end < body.length ? "…" : "")
        : intro;
    highlight(link.querySelector("strong")!, title, q);
    highlight(link.querySelector("small")!, meta, q);
    highlight(link.querySelector("p")!, excerpt, q);
  }
  results.querySelector("output")!.value = `共 ${count} 篇`;
  results.querySelector(":scope > p")!.toggleAttribute("hidden", count > 0);
}

function change() {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries({
    view: listMode ? "list" : "",
    year: year.value,
    tag: tag.value,
    q: search.value.trim(),
  })) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  history.replaceState(history.state, "", url);
  render();
}
function restore() {
  const params = new URLSearchParams(location.search);
  listMode = params.get("view") === "list";
  search.value = params.get("q") ?? "";
  for (const select of [year, tag]) {
    select.value = params.get(select.id) ?? "";
    if (select.selectedIndex < 0) select.selectedIndex = 0;
  }
  render();
}
function clearFilters() {
  year.value = tag.value = search.value = "";
  change();
}
notebook.onclick = () => {
  listMode = false;
  clearFilters();
};
list.onclick = () => {
  listMode = true;
  change();
};
reset.onclick = () => {
  clearFilters();
  search.focus();
};
clear.onclick = () => {
  search.value = "";
  change();
  search.focus();
};
function closePanel(restoreFocus = false) {
  if (!opened) return;
  const { trigger, panel } = opened;
  opened = undefined;
  trigger.setAttribute("aria-expanded", "false");
  panel.hidden = true;
  if (restoreFocus) trigger.focus();
}

function openPanel(item: (typeof panels)[number], last = false) {
  closePanel();
  if (item.panel.contains(feedback)) feedback.textContent = "";
  opened = item;
  item.trigger.setAttribute("aria-expanded", "true");
  item.panel.hidden = false;
  const target = last
    ? item.panel.querySelector<HTMLElement>("[role=option]:last-child")
    : item.panel.querySelector<HTMLElement>('[aria-selected="true"], h2');
  target?.focus();
}

for (const item of panels) {
  item.trigger.onclick = () => {
    if (opened === item) closePanel(true);
    else openPanel(item);
  };
}

for (const { trigger, panel, select, options } of filters) {
  const item = panels.find((entry) => entry.trigger === trigger)!;
  trigger.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    openPanel(item, event.key === "ArrowUp");
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      closePanel(true);
      return;
    }
    const index = options.findIndex(
      (option) => option === document.activeElement,
    );
    const positions: Record<string, number | undefined> = {
      Home: 0,
      End: options.length - 1,
      ArrowDown: Math.min(index + 1, options.length - 1),
      ArrowUp: Math.max(index - 1, 0),
    };
    const next = positions[event.key];
    if (next === undefined) return;
    event.preventDefault();
    options[next]?.focus();
  });
  for (const option of options) {
    option.onclick = () => {
      select.value = option.dataset.value ?? "";
      change();
      closePanel(true);
    };
  }
}

nativeFilters.addEventListener("change", () => {
  if (!nativeFilters.matches) return;
  const filter = filters.find(({ trigger }) => trigger === opened?.trigger);
  if (!filter) return;
  const hadFocus =
    filter.panel.contains(document.activeElement) ||
    filter.trigger === document.activeElement;
  closePanel();
  if (hadFocus) filter.select.focus();
});

function outsidePanel(event: Event) {
  const target = event.target;
  if (!opened || !(target instanceof Node)) return;
  if (![opened.panel, opened.trigger].some((node) => node.contains(target)))
    closePanel();
}
document.addEventListener("pointerdown", outsidePanel);
document.addEventListener("focusin", outsidePanel);
document.addEventListener(
  "keydown",
  (event) => {
    if (event.key !== "Escape" || !opened) return;
    event.preventDefault();
    event.stopPropagation();
    closePanel(true);
  },
  { capture: true },
);

const address = document.querySelector<HTMLInputElement>("#catalog-rss input")!;
document.querySelector<HTMLButtonElement>("[data-catalog-close]")!.onclick =
  () => closePanel(true);
document.querySelector<HTMLButtonElement>("#copy-feed")!.onclick = async () => {
  try {
    await navigator.clipboard.writeText(address.value);
    feedback.textContent = "已复制";
  } catch {
    address.focus();
    address.select();
    feedback.textContent = "复制失败，请手动复制";
  }
};

search.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !search.value || event.isComposing) return;
  event.preventDefault();
  event.stopPropagation();
  clear.click();
});
search.oninput = tag.onchange = year.onchange = change;
window.addEventListener("pageshow", restore);
restore();
bar.hidden = false;
export {};
