import { stats } from "./stats.mjs";
import { Readable } from "node:stream";
import { publicPage, validate, insertCard } from "./postcards.mjs";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

export function openMail(
  file = process.env.MAIL_DB || ".guestbook/mail.sqlite",
) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(file);
  db.exec("PRAGMA busy_timeout=3000;");
  db.exec(
    readFileSync(
      new URL("../migrations/0001_postcards.sql", import.meta.url),
      "utf8",
    ),
  );
  db.exec(
    readFileSync(
      new URL("../migrations/0002_footprints.sql", import.meta.url),
      "utf8",
    ),
  );
  return db;
}
export function mailHandler() {
  let db;
  return async (req, res, next) => {
    if (req.url.split("?")[0] === "/api/stats") {
      try {
        db ??= openMail();
        const reqUrl =
          (req.socket.encrypted ? "https" : "http") +
          "://" +
          req.headers.host +
          req.url;
        const request = new Request(reqUrl, {
          method: req.method,
          headers: req.headers,
          ...(req.method === "POST"
            ? { body: Readable.toWeb(req), duplex: "half" }
            : {}),
        });
        const result = await stats(request, {
          DB: {
            prepare(sql) {
              const statement = db.prepare(sql);
              return {
                bind: (...args) => ({
                  all: () => ({ results: statement.all(...args) }),
                  run: () => statement.run(...args),
                }),
              };
            },
          },
        });
        res.writeHead(result.status, Object.fromEntries(result.headers));
        return res.end(await result.text());
      } catch {
        return res.writeHead(503).end();
      }
    }
    if (req.url.split("?")[0] !== "/api/postcards")
      return next ? next() : res.writeHead(404).end();
    const url = new URL(req.url, "http://localhost");

    function reply(status, data) {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    }
    try {
      db ??= openMail();
      if (req.method === "GET") {
        const before = Number(
          url.searchParams.get("before") || Number.MAX_SAFE_INTEGER,
        );
        if (!Number.isSafeInteger(before)) return reply(400, {});
        const rows = db.prepare(publicPage).all(before);
        return reply(200, { cards: rows.slice(0, 12), more: rows.length > 12 });
      }
      if (req.method !== "POST") return reply(405, {});
      if (
        req.headers["content-type"]?.split(";")[0] !== "application/json" ||
        req.headers["sec-fetch-site"] === "cross-site"
      )
        return reply(403, {});
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 4096) return reply(413, {});
      }
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return reply(400, {});
      }
      const fields = validate(data);
      if (!fields) return reply(422, {});
      const now = Date.now();
      const host = req.socket.remoteAddress;
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare("DELETE FROM throttle WHERE until<=?").run(now);
        if (
          !db
            .prepare("INSERT OR IGNORE INTO throttle VALUES(?,?)")
            .run(host, now + 30000).changes
        ) {
          db.exec("ROLLBACK");
          return reply(429, {});
        }
        db.prepare(insertCard).run(...fields, now);
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
      reply(201, { status: "pending" });
    } catch (err) {
      console.error(err.message);
      reply(503, {});
    }
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const [action, id] = process.argv.slice(2);
  if (action === "serve")
    createServer(mailHandler()).listen(
      Number(process.env.PORT || 8787),
      "127.0.0.1",
    );
  else {
    const db = openMail();
    if (action === "list")
      console.log(
        JSON.stringify(
          db.prepare("SELECT * FROM cards ORDER BY id DESC").all(),
          null,
          2,
        ),
      );
    else if (
      ["approve", "delete"].includes(action) &&
      Number.isSafeInteger(Number(id))
    ) {
      const result =
        action === "approve"
          ? db
              .prepare(
                "UPDATE cards SET published=? WHERE id=? AND published IS NULL",
              )
              .run(Date.now(), Number(id))
          : db.prepare("DELETE FROM cards WHERE id=?").run(Number(id));
      console.log(result.changes + " 条记录已更新");
    } else
      console.log("node server/mail.mjs list | approve ID | delete ID | serve");
    db.close();
  }
}
