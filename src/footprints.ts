import { initialPageView, statsEndpoint } from "./analytics";
import { onPage } from "./page";

onPage("#footprints", () => {
  type Row = { day: string; metric: string; total: number };
  type Report = { today: string; start: string; rows: Row[] };
  const panel = document.querySelector<HTMLDialogElement>("#footprints")!;
  const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    panel.querySelector<T>(selector)!;
  const trigger = document.querySelector<HTMLButtonElement>(".foot-trigger")!;
  const metrics = [...panel.querySelectorAll<HTMLButtonElement>("[data-metric]")];
  const periods = [...panel.querySelectorAll<HTMLButtonElement>("[data-period]")];
  const projects = [...panel.querySelectorAll<HTMLElement>("[data-slug]")];
  const slider = find<HTMLInputElement>(".plot input");
  const formatter = new Intl.NumberFormat("zh-CN");
  const dayMs = 86400000;
  const compact = new Intl.NumberFormat("zh-CN", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  let selected = 0,
    period = "30",
    request = 0;
  let buckets: { label: string; values: number[] }[] = [];
  function point() {
    const i = Number(slider.value);
    const bucket = buckets[i];
    if (!bucket) return;
    const label =
      bucket.label + "　" + formatter.format(bucket.values[selected]) + " 次";
    slider.setAttribute("aria-valuetext", label);
    find("output").textContent = label;
    const tracker = find(".tracker");
    tracker.style.left =
      (buckets.length === 1 ? 50 : (100 * i) / (buckets.length - 1)) + "%";
    tracker.style.setProperty("--y", height(bucket.values[selected]) + "%");
  }
  let ceiling = 1;
  const height = (v: number) => 94 - (86 * v) / ceiling;
  function chart() {
    metrics.forEach((b, i) => (b.ariaPressed = String(selected === i)));
    const vals = buckets.map((bucket) => bucket.values[selected]);
    ceiling = Math.max(...vals, 1);
    const name = metrics[selected].querySelector("span")!.textContent;
    find(".readout strong").textContent =
      name + (vals.some(Boolean) ? "趋势" : " · 暂无记录");
    const points = vals.map((v, i) => [
      vals.length === 1 ? 300 : (600 * i) / (vals.length - 1),
      height(v) * 1.2,
    ]);
    const line = "M" + points.join(" L");
    panel.querySelector(".line")!.setAttribute("d", line);
    panel
      .querySelector(".area")!
      .setAttribute("d", line + " V120 H" + points[0][0] + " Z");
    slider.max = String(vals.length - 1);
    slider.value = slider.max;
    slider.disabled = vals.length === 1;
    find(".axis span:last-child").textContent =
      (buckets[0].label.length === 7 ? "按月" : "按日") +
      " · 峰值 " +
      formatter.format(Math.max(...vals));

    point();
    const plot = find(".plot");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      plot.animate(
        [
          { opacity: 0.25, transform: "translateY(4px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 290, easing: "ease-out" },
      );
  }
  function draw({ start, today, rows }: Report) {
    const count = (Date.parse(today) - Date.parse(start)) / dayMs + 1;
    if (!Number.isInteger(count) || count < 1) throw Error();
    const monthly = count > 90;
    const totals = [0, 0, 0, 0, 0];
    const rank = new Map<string, number>();
    const series = new Map<string, number[]>();
    const key = (d: string) => (monthly ? d.slice(0, 7) : d);
    for (let i = 0; i < count; i++) {
      const date = new Date(Date.parse(start) + i * dayMs)
        .toISOString()
        .slice(0, 10);
      series.set(key(date), [0, 0, 0, 0, 0]);
    }
    for (const { day, metric, total } of rows) {
      const project = metric.startsWith("project:");
      const i = project
        ? 2
        : ["visit", "page", "", "resume", "github"].indexOf(metric);
      if (i === -1) continue;
      totals[i] += total;
      series.get(key(day))![i] += total;
      if (project) {
        const slug = metric.slice(8);
        rank.set(slug, (rank.get(slug) ?? 0) + total);
      }
    }
    buckets = Array.from(series, ([date, values]) => ({
      label: date.replaceAll("-", "."),
      values,
    }));
    find("time").textContent = (start + " — " + today).replaceAll("-", ".");
    find(".axis span").textContent = buckets[0].label;

    metrics.forEach((button, i) => {
      const total = totals[i];
      button.querySelector("b")!.textContent =
        total >= 10000 ? compact.format(total) : formatter.format(total);
      button.title =
        button.querySelector("span")!.textContent +
        " · " +
        formatter.format(total);
      button.setAttribute("aria-label", button.title);
    });
    const score = (el: HTMLElement) => rank.get(el.dataset.slug!) ?? 0;
    projects.sort((a, b) => score(b) - score(a));
    projects.forEach((li, i) => {
      const total = score(li);
      li.hidden = !total;
      if (!total) return;
      li.querySelector("small")!.textContent = String(i + 1).padStart(2, "0");
      li.querySelector("b")!.textContent = formatter.format(total);
      li.querySelector("i")!.style.width =
        (100 * total) / score(projects[0]) + "%";
      find("ol").append(li);
    });
    find(".leaderboard p").hidden = score(projects[0]) > 0;
    chart();
  }
  async function load() {
    const current = ++request;
    const message = find(".foot-message");
    const report = find(".report");
    message.hidden = !report.hidden;
    report.setAttribute("aria-busy", "true");
    find(".foot-message span").textContent = "正在读取足迹…";
    find(".foot-message button").hidden = true;
    find("time").textContent = "读取中…";
    try {
      await initialPageView();
      const res = await fetch(statsEndpoint + "?range=" + period, {
        signal: AbortSignal.timeout(6500),
        referrerPolicy: "no-referrer",
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (current !== request) return;
      draw(data);
      message.hidden = true;
      report.hidden = false;
    } catch {
      if (current !== request) return;
      message.hidden = false;
      report.hidden = true;
      find("time").textContent = "—";
      find(".foot-message span").textContent = "暂时无法读取足迹";
      find(".foot-message button").hidden = false;
    } finally {
      if (current === request) report.removeAttribute("aria-busy");
    }
  }
  trigger.onclick = () => {
    panel.showModal();
    panel.scrollTop = 0;
    load();
  };
  find(".foot-close").onclick = () => panel.close();
  panel.onclick = (e) => {
    if (e.target === panel) panel.close();
  };
  find(".foot-message button").onclick = load;
  periods.forEach(
    (b) =>
      (b.onclick = () => {
        if (period === b.dataset.period) return;
        period = b.dataset.period!;
        periods.forEach((el) => (el.ariaPressed = String(el === b)));
        load();
      }),
  );
  metrics.forEach(
    (b, i) =>
      (b.onclick = () => {
        selected = i;
        chart();
      }),
  );
  slider.oninput = point;
  slider.onpointermove = (e) => {
    if (e.pointerType !== "mouse" || e.buttons) return;
    const rect = slider.getBoundingClientRect();
    slider.value = String(
      Math.round(((e.clientX - rect.left) / rect.width) * Number(slider.max)),
    );
    point();
  };
});
