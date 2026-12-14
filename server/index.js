// Chat to Blockbuster server: one Node process.
//   dev  (npm run dev):   Vite in middleware mode + the API
//   prod (npm start):     serves dist/ + the API
// POST /api/film  { chat, recut?, previous? }  → NDJSON stream: {t:"d",v:delta} … {t:"replace",v:program}? {t:"done",…}
// Privacy: chats are processed in memory for the request and never written to disk or logged.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { autofix, buildMessages, providerConfig, streamChat, validateProgram } from "./llm.js";
import { mockStream } from "./mock.js";

const root = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const PORT = Number(process.env.PORT) || 5173;
const isProd = process.env.NODE_ENV === "production";
const MAX_BODY = 200_000;

// Load .env if present (no dependency).
try {
  const env = await readFile(path.join(root, ".env"), "utf8");
  for (const line of env.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

const cfg = providerConfig();

async function readBody(req) {
  let size = 0;
  const parts = [];
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BODY) throw Object.assign(new Error("Chat too long (max ~200 KB)"), { status: 413 });
    parts.push(c);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8") || "{}");
}

async function handleFilm(req, res) {
  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    res.writeHead(e.status || 400, { "content-type": "application/json" });
    return res.end(JSON.stringify({ error: e.message || "Bad request" }));
  }
  const chat = String(body.chat || "");
  if (!chat.trim()) {
    res.writeHead(400, { "content-type": "application/json" });
    return res.end(JSON.stringify({ error: "Paste a chat first." }));
  }
  const recut = body.recut ? String(body.recut) : null;
  res.writeHead(200, {
    "content-type": "application/x-ndjson; charset=utf-8",
    "cache-control": "no-store",
    "x-accel-buffering": "no",
  });
  const send = (o) => res.write(JSON.stringify(o) + "\n");
  const ac = new AbortController();
  res.on("close", () => ac.abort());
  const t0 = Date.now();
  let full = "";
  try {
    const stream =
      cfg.provider === "mock"
        ? mockStream({ chat, recut, delayMs: Number(process.env.MOCK_DELAY_MS ?? 18) })
        : streamChat(cfg, buildMessages({ chat, recut, previous: body.previous }), { signal: ac.signal });
    for await (const delta of stream) {
      if (ac.signal.aborted) return;
      full += delta;
      send({ t: "d", v: delta });
    }
    let check = validateProgram(full);
    let fixed = false;
    if (!check.ok && (cfg.provider === "openai" || cfg.provider === "nebius") && cfg.autofixKey) {
      try {
        const repaired = await autofix(cfg.autofixKey, buildMessages({ chat, recut, previous: body.previous }), full);
        if (repaired) {
          send({ t: "replace", v: repaired });
          check = validateProgram(repaired);
          fixed = true;
        }
      } catch (e) {
        send({ t: "warn", v: `Autofix unavailable: ${e.message}` });
      }
    }
    send({
      t: "done",
      provider: cfg.provider,
      model: cfg.model,
      ms: Date.now() - t0,
      valid: check.ok,
      autofixed: fixed,
      errors: check.meta.errors.slice(0, 5).map((e) => e.message || e.code),
    });
  } catch (e) {
    if (!ac.signal.aborted) send({ t: "error", v: e.message || String(e) });
  } finally {
    res.end();
  }
}

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".ico": "image/x-icon" };

let vite = null;
if (!isProd) {
  const { createServer } = await import("vite");
  vite = await createServer({ root, server: { middlewareMode: true }, appType: "spa" });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/film" && req.method === "POST") return handleFilm(req, res);
  if (url.pathname === "/api/config") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ provider: cfg.provider, model: cfg.model, note: cfg.reason || null }));
  }
  if (vite) return vite.middlewares(req, res, () => { res.statusCode = 404; res.end("Not found"); });
  // production static
  const dist = path.join(root, "dist");
  let file = path.join(dist, decodeURIComponent(url.pathname));
  if (!file.startsWith(dist)) { res.statusCode = 403; return res.end(); }
  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
  } catch {
    file = path.join(dist, "index.html");
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.statusCode = 404;
    res.end("Not found — run `npm run build` first");
  }
});

server.listen(PORT, () => {
  console.log(`🎬 Chat to Blockbuster on http://localhost:${PORT}  [provider: ${cfg.provider}${cfg.model ? `, model: ${cfg.model}` : ""}]`);
  if (cfg.reason) console.log(`   (mock because: ${cfg.reason})`);
});
