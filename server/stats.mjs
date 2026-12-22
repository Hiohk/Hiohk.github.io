import { projects } from "../src/data/site.ts";

const known = new Set([
  "visit",
  "page",
  "resume",
  "github",
  ...projects.map((p) => "project:" + p.slug),
]);
const dateKey = (time) =>
  new Date(time + 8 * 3600000).toISOString().slice(0, 10);
const response = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function stats(request, env, now = Date.now()) {
  const url = new URL(request.url);
  const today = dateKey(now);
  const db = env.DB;
  try {
    if (request.method === "GET") {
      const range = url.searchParams.get("range") ?? "30";
      if (!["7", "30", "all"].includes(range)) return response({}, 400);
      const start =
        range === "all"
          ? "0000-01-01"
          : dateKey(now - (Number(range) - 1) * 86400000);
      const { results } = await db
        .prepare(
          "SELECT day,metric,total FROM footprints WHERE day BETWEEN ? AND ? ORDER BY day",
        )
        .bind(start, today)
        .all();
      return response({
        today,
        start: range === "all" ? (results[0]?.day ?? today) : start,
        rows: results,
      });
    }
    if (request.method !== "POST") return response({}, 405);
    const headers = request.headers;
    if (
      headers.get("origin") !== url.origin ||
      headers.get("content-type")?.split(";")[0] !== "application/json" ||
      headers.get("sec-fetch-site") === "cross-site"
    )
      return response({}, 403);
    if (headers.get("dnt") === "1" || headers.get("sec-gpc") === "1")
      return new Response(null, { status: 204 });
    if (!request.body || Number(headers.get("content-length")) > 256)
      return response({}, 413);
    const reader = request.body.getReader();
    let raw = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (raw.length + value.length > 256) {
        await reader.cancel();
        return response({}, 413);
      }
      raw += new TextDecoder().decode(value);
    }
    let keys;
    try {
      keys = JSON.parse(raw);
    } catch {
      return response({}, 400);
    }
    if (
      !Array.isArray(keys) ||
      !keys.length ||
      keys.length > 3 ||
      keys.some((k) => !known.has(k)) ||
      new Set(keys).size !== keys.length ||
      keys.filter((k) => k.startsWith("project:")).length > 1
    )
      return response({}, 422);
    if (env.METRICS_LIMIT) {
      const { success } = await env.METRICS_LIMIT.limit({
        key: headers.get("cf-connecting-ip") || "local",
      });
      if (!success) return response({}, 429);
    }
    // Single atomic upsert, no raw event records or visitor IDs.
    const values = keys.map(() => "(?,?,1)").join(",");
    await db
      .prepare(
        "INSERT INTO footprints(day,metric,total) VALUES " +
          values +
          " ON CONFLICT(day,metric) DO UPDATE SET total=total+1",
      )
      .bind(...keys.flatMap((k) => [today, k]))
      .run();
    return new Response(null, { status: 204 });
  } catch {
    return response({}, 503);
  }
}
