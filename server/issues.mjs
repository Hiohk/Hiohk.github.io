import { validate } from "./postcards.mjs";
import { stats } from "./stats.mjs";

const marker = "<!-- hakliu-postcard:v1 -->\n";
const fence = "```json\n";
const query = `query Cards($owner: String!, $name: String!, $after: String) {
  repository(owner: $owner, name: $name) {
    isPrivate
    issues(first: 12, after: $after, states: [OPEN], labels: ["approved"],
           orderBy: { field: CREATED_AT, direction: DESC }) {
      nodes { number body createdAt state labels(first: 20) { nodes { name } } }
      pageInfo { hasNextPage endCursor }
    }
  }
}`;

// Only the server creates this envelope. The label and state are controlled in GitHub.
function encode([name, message, stamp]) {
  const json = JSON.stringify({ name, message, stamp }, null, 2);
  return marker + fence + json + "\n```";
}
function decode(issue) {
  if (
    issue.state !== "OPEN" ||
    !issue.labels?.nodes.some((label) => label.name === "approved")
  )
    return [];
  const prefix = marker + fence;
  if (!issue.body?.startsWith(prefix) || !issue.body.endsWith("\n```"))
    return [];
  try {
    const fields = validate(JSON.parse(issue.body.slice(prefix.length, -4)));
    if (!fields) return [];
    const [name, message, stamp] = fields;
    return [
      {
        id: issue.number,
        name,
        message,
        stamp,
        created: Date.parse(issue.createdAt),
      },
    ];
  } catch {
    return [];
  }
}

async function github(env, path, body) {
  const response = await fetch("https://api.github.com/" + path, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: "Bearer " + env.GITHUB_TOKEN,
      "User-Agent": "hakliu-postcards",
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok)
    throw Error(`GitHub API request failed with HTTP ${response.status}`);
  return response.json();
}
async function read(env, after) {
  const [owner, name] = env.MAIL_REPO.split("/");
  const result = await github(env, "graphql", {
    query,
    variables: { owner, name, after },
  });
  const repo = result.data?.repository;
  if (result.errors?.length) {
    const type = result.errors[0].type ?? result.errors[0].extensions?.type;
    const safeType =
      typeof type === "string" && /^[A-Z0-9_]{1,40}$/.test(type)
        ? type
        : "UNKNOWN";
    throw Error(`GitHub GraphQL request failed (${safeType})`);
  }
  if (repo?.isPrivate !== true)
    throw Error("Configured mailbox is missing or not private");
  const { nodes, pageInfo } = repo.issues;
  return {
    cards: nodes.flatMap(decode),
    more: pageInfo.hasNextPage,
    cursor: pageInfo.hasNextPage ? pageInfo.endCursor : null,
  };
}
async function parse(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const buffer = new Uint8Array(4096);
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.length > buffer.length) {
      await reader.cancel();
      throw new RangeError();
    }
    buffer.set(value, size);
    size += value.length;
  }
  return JSON.parse(new TextDecoder().decode(buffer.subarray(0, size)));
}
async function verified(env, token, ip) {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: ip,
      }),
      signal: AbortSignal.timeout(4000),
    },
  );
  if (!res.ok) throw Error("Verification unavailable");
  const check = await res.json();
  return (
    check.success === true &&
    check.hostname === new URL(env.SITE_ORIGIN).hostname &&
    check.action === "postcard"
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/stats") return stats(request, env);
    if (url.pathname !== "/api/postcards")
      return new Response(null, { status: 404 });
    const origin = request.headers.get("Origin");
    if (
      !env.SITE_ORIGIN ||
      (origin && origin !== env.SITE_ORIGIN) ||
      (request.method !== "GET" && origin !== env.SITE_ORIGIN)
    )
      return new Response(null, { status: 403 });
    const headers = {
      "Access-Control-Allow-Origin": env.SITE_ORIGIN,
      Vary: "Origin",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
    };
    const reply = (status, data = {}) =>
      Response.json(data, { status, headers });
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (!["GET", "POST"].includes(request.method)) return reply(405);
    const missing = [];
    if (!env.GITHUB_TOKEN) missing.push("GITHUB_TOKEN");
    if (!env.TURNSTILE_SECRET) missing.push("TURNSTILE_SECRET");
    if (!/^[-\w]+\/[\w.-]+$/.test(env.MAIL_REPO)) missing.push("MAIL_REPO");
    if (missing.length) {
      console.error(
        "[hakliu-postcards] missing Worker configuration:",
        missing.join(", "),
      );
      return reply(503);
    }
    const ip = request.headers.get("CF-Connecting-IP") || "local";
    try {
      if (request.method === "GET") {
        const after = url.searchParams.get("before");
        if (after && after.length > 512) return reply(400);
        if (!(await env.READ_LIMIT.limit({ key: ip })).success)
          return reply(429);
        return reply(200, await read(env, after));
      }
      if (
        request.headers.get("Content-Type")?.split(";")[0] !==
        "application/json"
      )
        return reply(415);
      let data;
      try {
        data = await parse(request);
      } catch (e) {
        return reply(e instanceof RangeError ? 413 : 400);
      }
      const fields = validate(data);
      if (!fields) return reply(422);
      if (!(await env.WRITE_LIMIT.limit({ key: ip })).success)
        return reply(429);
      if (!(await verified(env, data.token, ip))) return reply(403);
      const path = "repos/" + env.MAIL_REPO;
      const repo = await github(env, path);
      if (repo.private !== true || repo.has_issues !== true || repo.archived) {
        console.error(
          "[hakliu-postcards] mailbox repository configuration invalid",
        );
        return reply(503);
      }
      const issue = await github(env, path + "/issues", {
        title: "明信片 · " + new Date().toISOString().slice(0, 10),
        body: encode(fields),
      });
      if (!issue.number) {
        console.error("[hakliu-postcards] GitHub did not create an issue");
        return reply(503);
      }
      return reply(201, { status: "pending" });
    } catch (error) {
      console.error(
        "[hakliu-postcards] request failed:",
        error instanceof Error ? error.message : "Unknown error",
      );
      return reply(503);
    }
  },
};
