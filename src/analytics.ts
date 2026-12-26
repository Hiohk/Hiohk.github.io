const worker = import.meta.env.PUBLIC_POSTCARD_WORKER?.trim();
export const statsEndpoint =
  import.meta.env.PUBLIC_STATIC_GUESTBOOK === "true" && worker
    ? worker + "/api/stats"
    : "/api/stats";
const token = import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN;
const disabled =
  (import.meta.env.PUBLIC_STATIC_GUESTBOOK === "true" && !worker) ||
  import.meta.env.PUBLIC_DISABLE_STATS === "true" ||
  navigator.doNotTrack === "1" ||
  (navigator as Navigator & { globalPrivacyControl?: boolean })
    .globalPrivacyControl;
let firstRequest: Promise<void> | undefined;
function report(metrics: string[]) {
  return fetch(statsEndpoint, {
    method: "POST",
    body: JSON.stringify(metrics),
    headers: { "Content-Type": "application/json" },
    keepalive: true,
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(4000),
  }).then(
    () => {},
    () => {},
  );
}
// A visit is local to one tab. Never send storage values, URL, or identities.
function once(key: string, windowMs: number) {
  try {
    const previous = Number(sessionStorage.getItem("hl." + key));
    sessionStorage.setItem("hl." + key, String(Date.now()));
    return Date.now() - previous >= windowMs;
  } catch {
    return true;
  }
}
function start() {
  if (document.visibilityState !== "visible") return;
  document.removeEventListener("visibilitychange", start);
  if (
    import.meta.env.PROD &&
    token &&
    !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) &&
    !document.querySelector("script[data-cf-beacon]")
  ) {
    const script = document.createElement("script");
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.dataset.cfBeacon = JSON.stringify({ token });
    script.defer = true;
    document.head.append(script);
  }
  const events = ["page"];
  if (once("visit", 1800000)) events.push("visit");
  const slug =
    document.querySelector<HTMLElement>("[data-project]")?.dataset.project;
  if (slug && once("work." + slug, 30000)) events.push("project:" + slug);
  firstRequest = report(events);
  const resume = document.getElementById("resume");
  if (resume) {
    let visible = false,
      timer = 0;
    const check = () => {
      clearTimeout(timer);
      if (visible && document.visibilityState === "visible") {
        timer = window.setTimeout(() => {
          observer.disconnect();
          document.removeEventListener("visibilitychange", check);
          if (once("resume", 30000)) void report(["resume"]);
        }, 800);
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.5;
        check();
      },
      { threshold: 0.5 },
    );
    observer.observe(resume);
    document.addEventListener("visibilitychange", check);
  }
  const github = document.querySelector("[data-github]");
  function outgoing(e: Event) {
    if (e.isTrusted && once("github", 1500)) void report(["github"]);
  }
  github?.addEventListener("click", outgoing);
  github?.addEventListener("auxclick", (e) => {
    if ((e as MouseEvent).button === 1) outgoing(e);
  });
}
if (!disabled) {
  document.addEventListener("visibilitychange", start);
  start();
}
const pageviews = document.querySelector<HTMLElement>("[data-pageviews]");
if (pageviews) {
  void (async () => {
    await firstRequest;
    const res = await fetch(statsEndpoint + "?range=all", {
      signal: AbortSignal.timeout(6500),
      referrerPolicy: "no-referrer",
    });
    if (!res.ok) throw Error();
    const data = (await res.json()) as {
      rows: { metric: string; total: number }[];
    };
    const total = data.rows.reduce(
      (sum, row) => sum + (row.metric === "page" ? row.total : 0),
      0,
    );
    pageviews.textContent = new Intl.NumberFormat("zh-CN").format(total);
  })().catch(() => {
    pageviews.textContent = "—";
    pageviews.setAttribute("aria-label", "累计页面浏览暂不可用");
  });
}
export function initialPageView() {
  return firstRequest;
}
