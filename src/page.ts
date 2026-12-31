let referrer = document.referrer;
document.addEventListener("astro:before-swap", (event) => {
  // Filters update the current URL with replaceState after Astro records `from`.
  referrer =
    event.navigationType === "traverse" ? event.from.href : location.href;
});

// Bundled modules run once, but their page controls are replaced on every swap.
export function onPage(
  selector: string,
  mount: (signal: AbortSignal, from: string) => void,
) {
  let active = false;
  function start() {
    if (active || !document.querySelector(selector)) return;
    active = true;
    const controller = new AbortController();
    document.addEventListener(
      "astro:before-swap",
      () => {
        active = false;
        controller.abort();
      },
      { once: true },
    );
    mount(controller.signal, referrer);
  }
  document.addEventListener("astro:page-load", start);
  start();
}
