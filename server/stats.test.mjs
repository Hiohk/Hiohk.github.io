import { getPlatformProxy } from "wrangler";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stats } from "./stats.mjs";

test("daily counters use server dates, atomic increments and a closed metric list", async (t) => {
  const proxy = await getPlatformProxy({ persist: false });
  t.after(() => proxy.dispose());
  const { DB } = proxy.env;
  await DB.prepare(
    readFileSync("migrations/0002_footprints.sql", "utf8"),
  ).run();
  const origin = "https://example.org";
  const endpoint = origin + "/api/stats";
  const now = Date.parse("2026-04-30T16:00:00Z");
  const send = (keys, headers = {}, when = now, env = { DB }) =>
    stats(
      new Request(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: origin,
          ...headers,
        },
        body: JSON.stringify(keys),
      }),
      env,
      when,
    );
  const read = async (range) =>
    (
      await stats(new Request(endpoint + "?range=" + range), { DB }, now)
    ).json();
  assert.equal((await send(["unknown"])).status, 422);
  assert.equal((await send(["github", "github"])).status, 422);
  assert.equal((await send(["project:unlisted"])).status, 422);
  assert.equal(
    (await send(["page"], { Origin: "https://other.test" })).status,
    403,
  );
  assert.deepEqual((await read("all")).rows, []);
  const publicEnv = { DB, SITE_ORIGIN: "https://hiohk.github.io" };
  const publicPost = await send(
    ["page"],
    { Origin: publicEnv.SITE_ORIGIN },
    now,
    publicEnv,
  );
  assert.equal(publicPost.status, 204);
  assert.equal(
    publicPost.headers.get("Access-Control-Allow-Origin"),
    publicEnv.SITE_ORIGIN,
  );
  const preflight = await stats(
    new Request(endpoint, {
      method: "OPTIONS",
      headers: { Origin: publicEnv.SITE_ORIGIN },
    }),
    publicEnv,
    now,
  );
  assert.equal(preflight.status, 204);
  assert.equal(
    preflight.headers.get("Access-Control-Allow-Headers"),
    "Content-Type",
  );
  assert.equal((await send(["page"], { DNT: "1" })).status, 204);
  assert.equal((await send(["page"], { "sec-gpc": "1" })).status, 204);
  assert.equal(
    (
      await send(["page"], {}, now, {
        DB,
        METRICS_LIMIT: { limit: async () => ({ success: false }) },
      })
    ).status,
    429,
  );
  assert.equal((await send(["a".repeat(270)])).status, 413);
  await send(["page"], {}, now - 7 * 86400000);
  await send(["resume"], {}, now - 1);
  await send(["visit", "page", "project:love-letter"]);
  await Promise.all(Array.from({ length: 5 }, () => send(["github"])));
  const week = await read("7");
  assert.equal(week.today, "2026-05-01");
  assert.equal(week.start, "2026-04-25");
  assert.equal(week.rows.length, 5);
  assert.deepEqual(
    week.rows.find((r) => r.metric === "github"),
    { metric: "github", day: "2026-05-01", total: 5 },
  );
  assert.equal(week.rows.find((r) => r.metric === "resume").day, "2026-04-30");
  assert.equal((await read("30")).rows.length, 6);
  assert.equal((await read("all")).start, "2026-04-24");
});
