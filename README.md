# 🎬 Chat to Blockbuster

**Your group chat is now a major motion picture.**

Paste a WhatsApp or Telegram group chat. The AI answers in **OpenUI Lang**, and OpenUI's React `<Renderer>` streams a full blockbuster onto the screen as it's written: a one-sheet **movie poster**, a **cast card for every person in the chat** (with a real line they actually sent), an **official trailer** of scene beats with voice-over, and a **critics strip**. Then hit **Recut as Horror / Bollywood / K-Drama / Nature Documentary / Anime / Sequel** and the whole film regenerates live in the new genre.

> Entry for the OpenUI **Burn The Chat** buildathon. **Track: Wildcard.** #BurnTheChat @openuidev

![screenshot placeholder: poster](screenshots/03-streaming-poster.png)
![screenshot placeholder: full film](screenshots/04-mamak-film-full.png)
![screenshot placeholder: recut as horror](screenshots/07-horror-film-full.png)
![screenshot placeholder: OpenUI Lang side panel](screenshots/05-openui-lang-split.png)

<!-- Demo video: (add YouTube/Loom link here) -->

## The pitch

Chat apps give you a wall of grey bubbles. This app burns the chat and gives the answer a *surface*: the reply **is** a movie page. No markdown, no JSON blobs, no HTML from the model. The model writes ~30 lines of OpenUI Lang, every line a typed component, and they appear on screen one by one while it streams: the poster slams in first, then the cast walks on, then the trailer cuts in.

It's funny with your own friends. It's useful as a demo of what generative UI can do that a text box can't: the buttons on the page are themselves generated, and pressing one sends the model a new instruction that re-renders the whole UI.

## How it uses OpenUI (OpenUI does the real work)

| Piece | Where |
|---|---|
| **Custom component library**: 9 Zod-typed components (`Film` root, `MoviePoster`, `CastCard`, `TrailerTimeline`, `Scene`, `Reviews`, `Review`, `RecutBar`, `RecutButton`) built with `defineComponent` + `createLibrary` (root: `Film`), grouped with notes | [`src/library.jsx`](src/library.jsx) |
| **Prompt options** (preamble, rules, a full worked example) exported next to the library | [`src/prompt-options.js`](src/prompt-options.js) |
| **CLI-generated spec**: `openui generate src/library.jsx --out generated/system-prompt.txt` writes `system-prompt.spec.json` | `npm run spec` (runs on `npm run build`) |
| **`generateSystemPrompt` on the server**: the spec + prompt options become the system prompt; `cloud: true` form for the Gateway so it validates/corrects against *this* library | [`server/llm.js`](server/llm.js) |
| **Streaming `<Renderer>`**: OpenUI Lang deltas stream from the server and render progressively with `isStreaming` (poster, then cast, then trailer…) | [`src/App.jsx`](src/App.jsx) |
| **Interactivity**: `RecutButton` has an `action()` prop. The model writes `@ToAssistant("Recut this film as a Horror")`, `useTriggerAction` fires it, `onAction` gets `continue_conversation`, and the app sends the chat + previous film + recut instruction back to the model. Every cut is kept as a tab | `library.jsx`, `App.jsx` |
| **Hooks**: `useIsStreaming` drives the "● NOW STREAMING" badge, placeholder reels and disables recuts mid-stream | `library.jsx` |
| **Validation**: after each stream the server parses the program with `@openuidev/lang-core` `createParser` against the spec (errors, unresolved, orphaned, incomplete). With an OpenAI-compatible provider + `THESYS_API_KEY`, an invalid program is repaired by the **Autofix API** and swapped in | `server/llm.js`, `server/index.js` |
| **"Show OpenUI Lang"** button: a side panel shows the raw OpenUI Lang streaming in, with highlighting, next to the rendered film | `App.jsx` |

## Run it

Needs Node 20+ (tested on Node 22).

```bash
npm install
npm run dev          # http://localhost:5173 (Vite + API in one process)
```

With no keys it runs in **mock mode** (badge says *DEMO REEL (mock)*): click a sample ticket and a prebaked film streams in chunk by chunk through the same `<Renderer>`; every recut button works too. Paste your own chat in mock mode and you get a template film cast with your chat's real people, message shares and real quotes.

```bash
npm test             # 58 tests: chat parsing, mock films valid under the lang-core parser, streaming, provider plumbing
npm run build        # regenerates the spec with the OpenUI CLI, then vite build
npm start            # production: serves dist/ + the API
```

### Pick a model provider (server-side env only; keys never reach the browser)

Copy `.env.example` to `.env` (or export the variables):

**(n) Nebius Token Factory** (fastest: about 4 s per film, valid OpenUI Lang on the first try in our runs)
```bash
NEBIUS_API_KEY=...                # tokenfactory.nebius.com → API keys
MODEL=deepseek-ai/DeepSeek-V4.1-Flash-1017-fast   # default; moonshotai/Kimi-K3 and zai-org/GLM-5.3-Flash also work
THESYS_API_KEY=sk-th-...          # optional: Autofix repairs invalid output
```
Setting `NEBIUS_API_KEY` picks Nebius automatically (or set `PROVIDER=nebius`).

**(a) OpenUI Gateway** (validates and corrects OpenUI Lang while it streams)
```bash
THESYS_API_KEY=sk-th-...          # npx @openuidev/cli generate-api-key
MODEL=google/gemma-4-31b-it       # any Gateway model id ("author/model"); pick a free one from the Gateway models page
```

**(b) Any OpenAI-compatible endpoint**, e.g. OpenServ SERV
```bash
PROVIDER=openai
BASE_URL=https://inference-api.openserv.ai/v1
API_KEY=...
MODEL=gpt-6-luna
THESYS_API_KEY=sk-th-...          # optional: Autofix repairs invalid output
```

**(c) Mock**: set nothing, or `PROVIDER=mock`. `MOCK_DELAY_MS` changes the stream speed.

`GET /api/config` shows which provider is active.

## Supported chat formats

Parsed in [`src/shared/chat-parser.js`](src/shared/chat-parser.js) (pure, tested):
- WhatsApp Android export: `12/11/2026, 21:02 - Name: message` (24h and am/pm)
- WhatsApp iOS export: `[11/12/2026, 4:47:02 PM] Name: message`
- Telegram Desktop copy: `Name, [11.12.2026 21:02]` + message line(s)
- Telegram JSON export (`result.json`)
- Plain `Name: message` lines

Multi-line messages are joined; system lines ("end-to-end encrypted", "<Media omitted>", "deleted") are skipped. The parser also computes each person's share of messages and a "most quotable" line, which goes to the model as a cast sheet so names, screen time and quotes stay grounded in the real chat. Long chats are clipped to the last ~12k characters.

## Privacy

**Chats are not stored.** The server keeps the chat in memory for one request, sends it to the configured model and drops it. No database, no logs of chat content, no analytics. In mock mode nothing leaves your machine.

## Project layout

```
src/library.jsx         OpenUI component library (createLibrary, root Film)
src/prompt-options.js   preamble, rules, example for the system prompt
src/App.jsx             lobby, streaming client, <Renderer>, recut tabs, OpenUI Lang panel
src/styles.css          cinema look: curtain, film grain, marquee bulbs, poster palettes
src/shared/             chat parser + bundled sample chats (Manglish mamak, office, family)
server/index.js         Node http server (Vite middleware in dev), POST /api/film NDJSON stream
server/llm.js           providers, generateSystemPrompt, SSE streaming, validation, Autofix
server/mock.js          mock streaming + genre templates; server/films.js prebaked films
generated/              CLI output: system-prompt.txt + system-prompt.spec.json
tests/                  vitest
scripts/screenshots.mjs headless screenshots (npm i -D playwright && npx playwright install chromium)
```

## Track

**Wildcard**: a weird, fun surface for generative UI. The reply *is* a movie, and the model writes its own buttons.

Built solo in Malaysia 🇲🇾 for #BurnTheChat with [OpenUI](https://www.openui.com).
