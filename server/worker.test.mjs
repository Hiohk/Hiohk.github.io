import { getPlatformProxy } from "wrangler";
import worker from "./worker.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

test("D1 keeps pending cards private and rate limits concurrent submissions", async (t) => {
  const mf = await getPlatformProxy({ persist: false });
  const dispatch = (url, init) => worker.fetch(new Request(url, init), mf.env);
  t.after(() => mf.dispose());
  const db = mf.env.DB;
  for (const statement of readFileSync(
    "migrations/0001_postcards.sql",
    "utf8",
  ).split(";")) {
    if (statement.trim()) await db.prepare(statement).run();
  }
  const url = "http://localhost/api/postcards";
  const read = async () => (await dispatch(url)).json();
  const post = (message) =>
    dispatch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ stamp: 1, message }),
    });
  assert.equal((await post("   ")).status, 422);
  const response = await Promise.all([post("明信片"), post("明信片")]);
  assert.deepEqual(response.map((r) => r.status).sort(), [201, 429]);
  assert.deepEqual((await read()).cards, []);
  await db.prepare("UPDATE cards SET published=123").run();
  const { cards } = await read();
  assert.equal(cards.length, 1);
  assert.equal(cards[0].message, "明信片");
  await db.prepare("DELETE FROM cards").run();
  assert.deepEqual((await read()).cards, []);
});
