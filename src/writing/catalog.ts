import { syncPaperSelect } from "../paper-select";
import { onPage } from "../page";

onPage("#search", (signal) => {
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
  const rssTrigger = bar.querySelector<HTMLButtonElement>("[data-catalog-trigger]")!;
  const rssPanel = document.getElementById(
    rssTrigger.getAttribute("aria-controls")!,
  )!;
  let rssOpen = false;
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
    syncPaperSelect(tag);
    syncPaperSelect(year);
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
  function closeRss(restoreFocus = false) {
    if (!rssOpen) return;
    rssOpen = false;
    rssTrigger.setAttribute("aria-expanded", "false");
    rssPanel.hidden = true;
    if (restoreFocus) rssTrigger.focus();
  }

  function openRss() {
    if (rssPanel.contains(feedback)) feedback.textContent = "";
    rssOpen = true;
    rssTrigger.setAttribute("aria-expanded", "true");
    rssPanel.hidden = false;
    rssPanel.querySelector<HTMLElement>("h2")?.focus();
  }

  rssTrigger.onclick = () => {
    if (rssOpen) closeRss(true);
    else openRss();
  };
  rssTrigger.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!rssOpen) openRss();
  });
  rssPanel.addEventListener("keydown", (event) => {
    if (event.key === "Tab") closeRss(true);
  });

  function outsideRss(event: Event) {
    const target = event.target;
    if (!rssOpen || !(target instanceof Node)) return;
    if (![rssPanel, rssTrigger].some((node) => node.contains(target)))
      closeRss();
  }
  document.addEventListener("pointerdown", outsideRss, { signal });
  document.addEventListener("focusin", outsideRss, { signal });
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !rssOpen) return;
      event.preventDefault();
      event.stopPropagation();
      closeRss(true);
    },
    { signal, capture: true },
  );

  const address = document.querySelector<HTMLInputElement>("#catalog-rss input")!;
  document.querySelector<HTMLButtonElement>("[data-catalog-close]")!.onclick =
    () => closeRss(true);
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
  window.addEventListener("pageshow", restore, { signal });
  restore();
  bar.hidden = false;
});
