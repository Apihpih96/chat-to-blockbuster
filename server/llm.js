// Model providers. Secrets stay on the server; the browser only ever sees OpenUI Lang text.
//   PROVIDER=gateway  → OpenUI Gateway (https://api.thesys.dev/v1, THESYS_API_KEY). The system prompt is built
//                       with generateSystemPrompt({ cloud: true }) so the Gateway validates + corrects the stream.
//   PROVIDER=openai   → any OpenAI-compatible endpoint (BASE_URL, API_KEY, MODEL), e.g. OpenServ SERV.
//                       Prompt built locally with generateSystemPrompt; invalid output is repaired with the
//                       OpenUI Autofix API when THESYS_API_KEY is also set.
//   PROVIDER=nebius   → Nebius Token Factory (https://api.tokenfactory.nebius.com/v1, NEBIUS_API_KEY, MODEL).
//                       OpenAI-compatible; same local prompt + optional Autofix as PROVIDER=openai.
//   PROVIDER=mock     → no key needed; streams prebaked / template OpenUI Lang (server/mock.js).
// With PROVIDER unset we pick: nebius if NEBIUS_API_KEY, else gateway if THESYS_API_KEY, else openai if API_KEY, else mock.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createParser, generateSystemPrompt } from "@openuidev/lang-core";
import { promptOptions } from "../src/prompt-options.js";
import { clipChat, parseChat } from "../src/shared/chat-parser.js";

const specPath = fileURLToPath(new URL("../generated/system-prompt.spec.json", import.meta.url));
export const librarySpec = JSON.parse(readFileSync(specPath, "utf8"));

export const GATEWAY_URL = "https://api.thesys.dev/v1";
export const AUTOFIX_URL = "https://api.thesys.dev/v1/autofix";
export const NEBIUS_URL = "https://api.tokenfactory.nebius.com/v1";
export const NEBIUS_DEFAULT_MODEL = "deepseek-ai/DeepSeek-V4.1-Flash-1017-fast";

export function providerConfig(env = process.env) {
  const explicit = (env.PROVIDER || "").toLowerCase();
  const provider = explicit || (env.NEBIUS_API_KEY ? "nebius" : env.THESYS_API_KEY ? "gateway" : env.API_KEY ? "openai" : "mock");
  if (provider === "nebius") {
    if (!env.NEBIUS_API_KEY) return { provider: "mock", model: "mock", reason: "PROVIDER=nebius but NEBIUS_API_KEY is not set" };
    return {
      provider,
      baseURL: (env.BASE_URL || NEBIUS_URL).replace(/\/+$/, ""),
      apiKey: env.NEBIUS_API_KEY,
      model: env.MODEL || NEBIUS_DEFAULT_MODEL,
      autofixKey: env.THESYS_API_KEY || null,
    };
  }
  if (provider === "gateway") {
    if (!env.THESYS_API_KEY) return { provider: "mock", model: "mock", reason: "PROVIDER=gateway but THESYS_API_KEY is not set" };
    return {
      provider,
      baseURL: (env.BASE_URL || GATEWAY_URL).replace(/\/+$/, ""),
      apiKey: env.THESYS_API_KEY,
      model: env.MODEL || "google/gemma-4-31b-it",
    };
  }
  if (provider === "openai") {
    if (!env.API_KEY || !env.BASE_URL) return { provider: "mock", model: "mock", reason: "PROVIDER=openai needs BASE_URL and API_KEY" };
    return {
      provider,
      baseURL: env.BASE_URL.replace(/\/+$/, ""),
      apiKey: env.API_KEY,
      model: env.MODEL || "gpt-6-luna",
      autofixKey: env.THESYS_API_KEY || null,
    };
  }
  return { provider: "mock", model: "mock" };
}

let promptCache = {};
export function systemPrompt(cloud) {
  const key = cloud ? "cloud" : "local";
  promptCache[key] ??= cloud
    ? generateSystemPrompt({ cloud: true, library: librarySpec, promptOptions })
    : generateSystemPrompt({ library: librarySpec, promptOptions });
  return promptCache[key];
}

/** The user turn: the chat plus a parsed cast sheet so the model grounds names, shares and quotes. */
export function userTurn(chat) {
  const clipped = clipChat(chat, 12000);
  const { participants, format } = parseChat(clipped);
  const sheet = participants
    .slice(0, 12)
    .map((p) => `- ${p.name}: ${p.count} messages (${p.share}%)`)
    .join("\n");
  return [
    "Turn this group chat into a blockbuster film page.",
    participants.length ? `Detected format: ${format}. Cast sheet (from the chat):\n${sheet}` : "",
    "GROUP CHAT:\n<<<\n" + clipped + "\n>>>",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function buildMessages({ chat, recut, previous }) {
  const msgs = [{ role: "user", content: userTurn(chat) }];
  if (recut) {
    if (previous) msgs.push({ role: "assistant", content: String(previous).slice(0, 20000) });
    msgs.push({
      role: "user",
      content: `${String(recut).slice(0, 200)}. Regenerate the WHOLE film program in that genre (new title, tagline, poster style, characters, scenes, reviews). Keep the same real cast names and real quotes. Output only OpenUI Lang.`,
    });
  }
  return msgs;
}

/** Strip a ```openui fence if a model wraps its output. */
export function stripFence(text) {
  const m = String(text).match(/```[a-zA-Z-]*\n([\s\S]*?)(```|$)/);
  return m ? m[1] : String(text);
}

export function validateProgram(text) {
  const parser = createParser(librarySpec.schema, librarySpec.root);
  const r = parser.parse(stripFence(text));
  const ok = !r.meta.incomplete && r.meta.errors.length === 0 && r.meta.unresolved.length === 0 && r.meta.orphaned.length === 0 && r.root !== null;
  return { ok, meta: r.meta, root: r.root };
}

/** Stream text deltas from an OpenAI-compatible /chat/completions endpoint (SSE). */
export async function* streamChat(cfg, messages, { signal } = {}) {
  const cloud = cfg.provider === "gateway";
  const body = {
    model: cfg.model,
    stream: true,
    messages: [{ role: "system", content: systemPrompt(cloud) }, ...messages],
  };
  if (cfg.provider === "openai") body.max_completion_tokens = 4000;
  if (cfg.provider === "nebius") body.max_tokens = 4000;
  const res = await fetch(`${cfg.baseURL}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${cfg.apiKey}`, "content-type": "application/json", accept: "text/event-stream" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok || !res.body) {
    const t = await res.text().catch(() => "");
    throw new Error(`Model HTTP ${res.status}: ${t.replace(/\s+/g, " ").slice(0, 200)}`);
  }
  const decoder = new TextDecoder();
  let buf = "";
  for await (const part of res.body) {
    buf += decoder.decode(part, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      try {
        const json = JSON.parse(data);
        const delta = json.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        /* keep-alive or partial line */
      }
    }
  }
}

/** Repair an invalid generation with the OpenUI Autofix API. Returns the fixed program or null. */
export async function autofix(apiKey, messages, generation) {
  const res = await fetch(AUTOFIX_URL, {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      messages: [
        { role: "system", content: generateSystemPrompt({ cloud: true, library: librarySpec }) },
        ...messages.map((m) => ({ ...m, content: String(m.content).slice(0, 2500) })),
        { role: "assistant", content: generation },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Autofix HTTP ${res.status}`);
  const json = await res.json();
  return json?.fix_summary?.status === "fix_failed" ? null : json?.choices?.[0]?.message?.content ?? null;
}
