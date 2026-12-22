import { stats } from "./stats.mjs";
import { publicPage, validate } from "./postcards.mjs";

function reply(status, data = {}) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/stats") return stats(request, env);
    if (url.pathname !== "/api/postcards") return env.ASSETS.fetch(request);
    const db = env.DB;
    try {
      if (request.method === "GET") {
        const before = Number(
          url.searchParams.get("before") || Number.MAX_SAFE_INTEGER,
        );
        if (!Number.isSafeInteger(before)) return reply(400);
        const { results } = await db.prepare(publicPage).bind(before).all();
        return reply(200, {
          cards: results.slice(0, 12),
          more: results.length > 12,
        });
      }
      if (request.method !== "POST") return reply(405);
      const headers = request.headers;
      if (
        headers.get("content-type")?.split(";")[0] !== "application/json" ||
        headers.get("sec-fetch-site") === "cross-site" ||
        (headers.has("origin") && headers.get("origin") !== url.origin)
      )
        return reply(403);
      if (Number(headers.get("content-length")) > 4096) return reply(413);
      let body = "";
      if (request.body) {
        const reader = request.body
          .pipeThrough(new TextDecoderStream())
          .getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          body += value;
          if (body.length > 4096) {
            await reader.cancel();
            return reply(413);
          }
        }
      }
      let fields;
      try {
        fields = validate(JSON.parse(body));
      } catch {
        return reply(400);
      }
      if (!fields) return reply(422);
      const now = Date.now();
      const host = headers.get("cf-connecting-ip") || "local";
      // The rate limit and insert share one transaction. Only the request
      // which acquired the slot can insert a pending postcard.
      const [, , inserted] = await db.batch([
        db.prepare("DELETE FROM throttle WHERE until<=?").bind(now),
        db
          .prepare("INSERT OR IGNORE INTO throttle VALUES(?,?)")
          .bind(host, now + 30000),
        db
          .prepare(
            "INSERT INTO cards(name,message,stamp,created) SELECT ?,?,?,? WHERE changes()=1",
          )
          .bind(...fields, now),
      ]);
      return inserted.meta.changes === 1
        ? reply(201, { status: "pending" })
        : reply(429);
    } catch {
      return reply(503);
    }
  },
};
