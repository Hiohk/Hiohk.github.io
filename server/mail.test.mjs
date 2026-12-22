import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mailHandler, openMail } from "./mail.mjs";
test("postcard moderation and pagination", async (t) => {
  process.env.MAIL_DB = join(
    mkdtempSync(join(tmpdir(), "postcards-")),
    "test.sqlite",
  );
  const server = createServer(mailHandler());
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/api/postcards";
  const send = (message, stamp = 0) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, stamp }),
    });
  const read = async (query = "") => (await fetch(url + query)).json();
  const manage = (action) =>
    execFileSync(process.execPath, ["server/mail.mjs", action, "1"]);
  assert.equal((await send(" ")).status, 422);
  assert.equal((await send("🐦".repeat(201))).status, 422);
  assert.equal((await send("hello", 4)).status, 422);
  const message = "<b>hello</b>🌙";
  assert.equal((await send(message, 2)).status, 201);
  assert.equal((await send(message)).status, 429);
  assert.deepEqual((await read()).cards, []);
  manage("approve");
  const { cards } = await read();
  assert.equal(cards[0].message, message);
  assert.equal(cards[0].name, "匿名");
  assert.equal(cards[0].stamp, 2);
  manage("delete");
  assert.deepEqual((await read()).cards, []);
  const db = openMail();
  for (let n = 0; n < 15; n++)
    db.prepare(
      "INSERT INTO cards(name,message,stamp,created,published) VALUES('a','hi',1,1,1)",
    ).run();
  db.close();
  const first = await read();
  assert.equal(first.cards.length, 12);
  assert.equal(first.more, true);
  const second = await read("?before=" + first.cards.at(-1).id);
  assert.equal(second.cards.length, 3);
  assert.equal(second.more, false);
});
