const worker = import.meta.env.PUBLIC_POSTCARD_WORKER?.trim();
export const turnstileKey = import.meta.env.PUBLIC_TURNSTILE_SITE_KEY?.trim();
if (
  Boolean(worker) !== Boolean(turnstileKey) ||
  (worker &&
    (!worker.startsWith("https://") || new URL(worker).origin !== worker))
) {
  throw Error(
    "Configure both PUBLIC_POSTCARD_WORKER (HTTPS origin without trailing slash) and PUBLIC_TURNSTILE_SITE_KEY.",
  );
}
export const endpoint = (worker || "") + "/api/postcards";
export const staticGuestbook =
  !worker && import.meta.env.PUBLIC_STATIC_GUESTBOOK === "true";
export const samples = [
  {
    name: "L.",
    message: "很喜欢你做的\n前端作品，\n继续加油！",
    stamp: 0,
    date: "24.05.18",
  },
  {
    name: "A.",
    message: "最近也在学 WebGL，\n有机会交流一下吗？",
    stamp: 1,
    date: "24.04.22",
  },
  {
    name: "M.",
    message: "东京的樱花，\n今年也很美。",
    stamp: 2,
    date: "24.04.06",
  },
  {
    name: "南风",
    message: "等电车的时候，\n我也拍过那片海。",
    stamp: 0,
    date: "24.02.20",
  },
];
export type Card = (typeof samples)[number];
export const stampNames = ["雪山", "樱花", "飞鸟"];

export function fill(el: HTMLElement, item: Card) {
  el.querySelector("p")!.textContent = item.message;
  el.querySelector(".signature")!.textContent = "— " + item.name;
  el.querySelector(".mail-date")!.textContent = item.date;
  el.querySelector("img")!.src = "/stamps/" + item.stamp + ".svg";
  el.dataset.stamp = String(item.stamp);
}

export async function readPage(cursor: number | string = 0) {
  if (staticGuestbook) return { cards: [], more: false, cursor: null };
  const res = await fetch(
    endpoint + (cursor ? "?before=" + encodeURIComponent(cursor) : ""),
    { signal: AbortSignal.timeout(6000) },
  );
  if (!res.ok) throw Error();
  const data = (await res.json()) as {
    cards: (Omit<Card, "date"> & { id: number; created: number })[];
    more: boolean;
    cursor?: string | null;
  };
  return {
    more: data.more,
    cursor: data.cursor ?? data.cards.at(-1)?.id ?? null,
    cards: data.cards.map((row) => ({
      ...row,
      date: new Date(row.created)
        .toISOString()
        .slice(2, 10)
        .replaceAll("-", "."),
    })),
  };
}
