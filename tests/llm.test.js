import http from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildMessages, providerConfig, stripFence, streamChat, systemPrompt, validateProgram } from "../server/llm.js";
import { PREBAKED } from "../server/films.js";
import { chunkify } from "../server/mock.js";
import { SAMPLES } from "../src/shared/samples.js";

describe("providerConfig", () => {
  it("defaults to mock with no keys", () => {
    expect(providerConfig({}).provider).toBe("mock");
  });
  it("picks the OpenUI Gateway when THESYS_API_KEY is set", () => {
    const c = providerConfig({ THESYS_API_KEY: "sk-th-x" });
    expect(c).toMatchObject({ provider: "gateway", baseURL: "https://api.thesys.dev/v1" });
  });
  it("supports any OpenAI-compatible endpoint (e.g. OpenServ SERV)", () => {
    const c = providerConfig({ PROVIDER: "openai", BASE_URL: "https://inference-api.openserv.ai/v1/", API_KEY: "k", MODEL: "gpt-6-luna" });
    expect(c).toMatchObject({ provider: "openai", baseURL: "https://inference-api.openserv.ai/v1", model: "gpt-6-luna" });
  });
  it("picks Nebius Token Factory when NEBIUS_API_KEY is set", () => {
    const c = providerConfig({ NEBIUS_API_KEY: "nb-x", THESYS_API_KEY: "sk-th-x" });
    expect(c).toMatchObject({ provider: "nebius", baseURL: "https://api.tokenfactory.nebius.com/v1", autofixKey: "sk-th-x" });
    expect(c.model).toBeTruthy();
  });
  it("lets MODEL override the Nebius default", () => {
    expect(providerConfig({ PROVIDER: "nebius", NEBIUS_API_KEY: "nb-x", MODEL: "a/b" }).model).toBe("a/b");
  });
  it("falls back to mock with a reason when a provider is half-configured", () => {
    const c = providerConfig({ PROVIDER: "openai", API_KEY: "k" });
    expect(c.provider).toBe("mock");
    expect(c.reason).toMatch(/BASE_URL/);
  });
});

describe("prompts", () => {
  it("builds the system prompt from the CLI spec (local and Gateway/cloud forms)", () => {
    const local = systemPrompt(false);
    expect(local).toContain("root = Film(");
    expect(local).toContain("MoviePoster(title: string");
    expect(local).toContain("signatureLine MUST be a real message");
    const cloud = systemPrompt(true);
    expect(cloud.length).toBeGreaterThan(50);
    expect(cloud).not.toEqual(local);
  });
  it("sends the chat with a cast sheet, and the previous film on recut", () => {
    const chat = SAMPLES[0].text;
    const first = buildMessages({ chat });
    expect(first).toHaveLength(1);
    expect(first[0].content).toContain("Arvind: 9 messages");
    const recut = buildMessages({ chat, recut: "Recut this film as a Horror", previous: PREBAKED.mamak });
    expect(recut.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(recut[2].content).toMatch(/Horror/);
  });
  it("strips markdown fences a model may add", () => {
    expect(validateProgram("```openui\n" + PREBAKED.office + "\n```").ok).toBe(true);
    expect(stripFence("root = Film()")).toBe("root = Film()");
  });
  it("flags a broken generation as invalid (so Autofix would run)", () => {
    expect(validateProgram('root = Film(poster)\nposter = MoviePoster("X")').ok).toBe(false);
  });
});

describe("streamChat against a fake OpenAI-compatible SSE server", () => {
  let server;
  let url;
  let lastBody;
  beforeAll(async () => {
    server = http.createServer(async (req, res) => {
      let b = "";
      for await (const c of req) b += c;
      lastBody = JSON.parse(b);
      expect(req.headers.authorization).toBe("Bearer test-key");
      res.writeHead(200, { "content-type": "text/event-stream" });
      for (const piece of chunkify(PREBAKED.family, 3)) {
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`);
      }
      res.write("data: [DONE]\n\n");
      res.end();
    });
    await new Promise((r) => server.listen(0, r));
    url = `http://127.0.0.1:${server.address().port}/v1`;
  });
  afterAll(() => server.close());

  it("reassembles the streamed OpenUI Lang and sends the generated system prompt", async () => {
    const cfg = providerConfig({ PROVIDER: "openai", BASE_URL: url, API_KEY: "test-key", MODEL: "m" });
    let out = "";
    for await (const d of streamChat(cfg, buildMessages({ chat: SAMPLES[2].text }))) out += d;
    expect(out).toBe(PREBAKED.family);
    expect(validateProgram(out).ok).toBe(true);
    expect(lastBody.stream).toBe(true);
    expect(lastBody.model).toBe("m");
    expect(lastBody.messages[0].role).toBe("system");
    expect(lastBody.messages[0].content).toContain("Film(");
  });
});
