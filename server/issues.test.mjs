import test from "node:test";
import assert from "node:assert/strict";
import worker from "./issues.mjs";

const origin = "https://hiohk.github.io";
const ok = { limit: async () => ({ success: true }) };
const env = {
  SITE_ORIGIN: origin,
  MAIL_REPO: "Hiohk/hakliu-postcards",
  GITHUB_TOKEN: "test-only",
  TURNSTILE_SECRET: "private",
  READ_LIMIT: ok,
  WRITE_LIMIT: ok,
};
const card = { message: "你好！\n第二行", stamp: 1, token: "good" };
function request(method = "GET", body, options = {}) {
  return worker.fetch(
    new Request(
      "https://example.invalid/api/postcards" + (options.query || ""),
      {
        method,
        headers: {
          Origin: options.origin || origin,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      },
    ),
    { ...env, ...options.env },
  );
}

test("private Issues round trip, moderation, projection and pagination", async (t) => {
  let issue,
    privateRepo = true;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url.includes("siteverify"))
      return Response.json({
        success: true,
        hostname: "hiohk.github.io",
        action: "postcard",
      });
    assert.equal(init.headers.Authorization, "Bearer test-only");
    if (url.endsWith("/graphql")) {
      const { variables, query } = JSON.parse(init.body);
      assert.match(query, /labels: \["approved"\]/);
      assert.equal(variables.after, "opaque+/=");
      return Response.json({
        data: {
          repository: {
            isPrivate: privateRepo,
            issues: {
              nodes: [issue, { ...issue, body: "unrelated private notes" }],
              pageInfo: { hasNextPage: true, endCursor: "xyz" },
            },
          },
        },
      });
    }
    if (url.endsWith("/issues")) {
      const data = JSON.parse(init.body);
      assert.deepEqual(Object.keys(data).sort(), ["body", "title"]);
      assert(!data.body.includes("good"));
      issue = {
        ...data,
        number: 5,
        state: "OPEN",
        labels: { nodes: [] },
        createdAt: "2026-01-01T00:00:00Z",
      };
      return Response.json(issue, { status: 201 });
    }
    assert.equal(url, "https://api.github.com/repos/" + env.MAIL_REPO);
    return Response.json({ private: privateRepo, has_issues: true });
  });
  const read = () => request("GET", null, { query: "?before=opaque%2B%2F%3D" });
  const send = () =>
    request("POST", { ...card, labels: ["approved"], state: "OPEN" });
  const res = await send();
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { status: "pending" });
  assert.deepEqual((await (await read()).json()).cards, []);
  issue.labels.nodes.push({ name: "approved" });
  assert.deepEqual(await (await read()).json(), {
    cards: [
      {
        id: 5,
        created: Date.parse(issue.createdAt),
        stamp: 1,
        name: "匿名",
        message: card.message,
      },
    ],
    more: true,
    cursor: "xyz",
  });
  issue.state = "CLOSED";
  assert.deepEqual((await (await read()).json()).cards, []);
  issue.state = "OPEN";
  issue.labels.nodes = [];
  assert.deepEqual((await (await read()).json()).cards, []);
  privateRepo = false;
  assert.equal((await read()).status, 503);
  assert.equal((await send()).status, 503);
});
test("CORS, validation, submission limits and verification fail closed", async (t) => {
  const verify = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      success: true,
      hostname: "wrong.example",
      action: "postcard",
    }),
  );
  const pre = await request("OPTIONS");
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("Access-Control-Allow-Origin"), origin);
  assert.equal(
    (await request("POST", card, { origin: "https://other.example" })).status,
    403,
  );
  assert.equal((await request("POST", { ...card, message: " " })).status, 422);
  assert.equal(
    (await request("POST", { ...card, message: "猫".repeat(201) })).status,
    422,
  );
  assert.equal((await request("POST", { ...card, stamp: 3 })).status, 422);
  assert.equal(
    (await request("POST", { ...card, pad: "a".repeat(4100) })).status,
    413,
  );
  assert.equal(
    (
      await request("POST", card, {
        env: { WRITE_LIMIT: { limit: async () => ({ success: false }) } },
      })
    ).status,
    429,
  );
  assert.equal((await request("POST", { ...card, token: "" })).status, 403);
  assert.equal(verify.mock.callCount(), 0);
  assert.equal((await request("POST", card)).status, 403);
  assert.equal(verify.mock.callCount(), 1);
  verify.mock.mockImplementation(async () =>
    Response.json({ success: false, "error-codes": ["timeout-or-duplicate"] }),
  );
  assert.equal((await request("POST", card)).status, 403);
  assert.equal(verify.mock.callCount(), 2);
  verify.mock.mockImplementation(async () =>
    Response.json({ errors: [{ message: "secret" }] }),
  );
  const res = await request();
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), {});
});

test("the public stats endpoint allows the configured site origin", async () => {
  const DB = {
    prepare: () => ({
      bind: () => ({ all: async () => ({ results: [] }) }),
    }),
  };
  const response = await worker.fetch(
    new Request("https://example.invalid/api/stats?range=all", {
      headers: { Origin: origin },
    }),
    { ...env, DB },
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
  assert.deepEqual((await response.json()).rows, []);
});

test("GitHub read errors are logged without exposing credentials", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      errors: [{ type: "FORBIDDEN", message: "do not log this detail" }],
    }),
  );
  const log = t.mock.method(console, "error", () => {});

  const response = await request();

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {});
  assert.match(log.mock.calls[0].arguments[1], /FORBIDDEN/);
  assert.doesNotMatch(
    JSON.stringify(log.mock.calls),
    /test-only|private|do not log this detail/,
  );
});
