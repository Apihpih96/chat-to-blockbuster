import React, { useCallback, useEffect, useRef, useState } from "react";
import { Renderer } from "@openuidev/react-lang";
import { library } from "./library.jsx";
import { SAMPLES } from "./shared/samples.js";
import { parseChat } from "./shared/chat-parser.js";

const GENRE_LABEL = (msg) => {
  const m = String(msg || "").replace(/^recut this film as (an? )?/i, "").trim();
  return m || "Recut";
};

// Tiny OpenUI Lang highlighter for the "Show OpenUI Lang" panel.
const TOKENS = /("(?:[^"\\\n]|\\.)*"?)|(@[A-Za-z]+)|(\b[A-Z][A-Za-z]*(?=\())|(^[a-z_]\w*(?=\s*=))|(\b-?\d+(?:\.\d+)?\b)/gm;
function highlight(code = "") {
  const out = [];
  let last = 0;
  let k = 0;
  for (const m of code.matchAll(TOKENS)) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const cls = m[1] ? "tok-str" : m[2] ? "tok-act" : m[3] ? "tok-comp" : m[4] ? "tok-id" : "tok-num";
    out.push(<span key={k++} className={cls}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  out.push(code.slice(last));
  return out;
}

export default function App() {
  const [chat, setChat] = useState("");
  const [cuts, setCuts] = useState([]); // [{ label, program }]
  const [active, setActive] = useState(0);
  const [streaming, setStreaming] = useState(false);
  const [status, setStatus] = useState(null); // done meta
  const [error, setError] = useState(null);
  const [config, setConfig] = useState(null);
  const [showCode, setShowCode] = useState(false);
  const [curtain, setCurtain] = useState("closed"); // closed | opening | open
  const abortRef = useRef(null);
  const cutsRef = useRef([]);
  const codeRef = useRef(null);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then(setConfig)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (showCode && codeRef.current) codeRef.current.scrollTop = codeRef.current.scrollHeight;
  }, [cuts, showCode]);

  const run = useCallback(
    async ({ chatText, recut, previous, label }) => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      setError(null);
      setStatus(null);
      setStreaming(true);
      const base = recut ? cutsRef.current : [];
      const index = base.length;
      const next = [...base, { label, program: "" }];
      cutsRef.current = next;
      setCuts(next);
      setActive(index);
      const update = (fn) =>
        setCuts((prev) => {
          const out = prev.map((c, i) => (i === index ? { ...c, program: fn(c.program) } : c));
          cutsRef.current = out;
          return out;
        });
      try {
        const res = await fetch("/api/film", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ chat: chatText, recut, previous }),
          signal: ac.signal,
        });
        if (!res.ok || !res.body) {
          const j = await res.json().catch(() => ({}));
          throw new Error(j.error || `HTTP ${res.status}`);
        }
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let nl;
          let deltas = "";
          while ((nl = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, nl);
            buf = buf.slice(nl + 1);
            if (!line.trim()) continue;
            const ev = JSON.parse(line);
            if (ev.t === "d") deltas += ev.v;
            else if (ev.t === "replace") {
              deltas = "";
              update(() => ev.v);
            } else if (ev.t === "done") setStatus(ev);
            else if (ev.t === "error") throw new Error(ev.v);
          }
          if (deltas) update((p) => p + deltas);
        }
      } catch (e) {
        if (e.name !== "AbortError") setError(e.message || String(e));
      } finally {
        if (abortRef.current === ac) setStreaming(false);
      }
    },
    [],
  );

  const premiere = (text) => {
    const t = text ?? chat;
    if (!t.trim()) return;
    setChat(t);
    setCurtain("opening");
    setTimeout(() => setCurtain("open"), 1400);
    run({ chatText: t, label: "Original Cut" });
  };

  const onAction = useCallback(
    (event) => {
      if (event.type !== "continue_conversation" || streaming) return;
      const msg = event.humanFriendlyMessage || "Recut this film";
      const previous = cuts[active]?.program;
      run({ chatText: chat, recut: msg, previous, label: GENRE_LABEL(msg) });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [chat, cuts, active, run, streaming],
  );

  const reset = () => {
    abortRef.current?.abort();
    cutsRef.current = [];
    setCuts([]);
    setStatus(null);
    setError(null);
    setCurtain("closed");
    setStreaming(false);
  };

  const current = cuts[active];
  const parsed = chat ? parseChat(chat) : null;
  const inLobby = cuts.length === 0;

  return (
    <div className={`app ${inLobby ? "app--lobby" : "app--screening"}`}>
      <div className="grain" aria-hidden />
      <div className="vignette" aria-hidden />

      <header className="marquee">
        <div className="marquee__bulbs" aria-hidden />
        <button className="marquee__logo" onClick={reset} title="Back to the lobby">
          <span className="marquee__chat">CHAT</span>
          <span className="marquee__to">to</span>
          <span className="marquee__bb">BLOCKBUSTER</span>
        </button>
        <div className="marquee__right">
          {config ? (
            <span className={`badge badge--${config.provider}`} title={config.note || ""}>
              {config.provider === "mock" ? "DEMO REEL (mock)" : `${config.provider} · ${config.model}`}
            </span>
          ) : null}
          {!inLobby ? (
            <button className="ghost" onClick={() => setShowCode((s) => !s)}>
              {showCode ? "Hide" : "Show"} OpenUI Lang
            </button>
          ) : null}
          {!inLobby ? (
            <button className="ghost" onClick={reset}>
              New chat
            </button>
          ) : null}
        </div>
      </header>

      {inLobby ? (
        <main className="lobby">
          <section className="lobby__hero">
            <p className="lobby__kicker">NOW SHOWING · YOUR GROUP CHAT</p>
            <h1>
              Your group chat is now a <em>major motion picture.</em>
            </h1>
            <p className="lobby__sub">
              Paste a WhatsApp or Telegram export (or plain <code>Name: message</code> lines). The AI answers in
              OpenUI Lang and the film streams onto the screen: poster, cast, trailer, critics. Then recut it as horror.
            </p>
          </section>

          <section className="tickets" aria-label="Sample chats">
            {SAMPLES.map((s) => (
              <button key={s.id} className="ticket" onClick={() => premiere(s.text)}>
                <span className="ticket__emoji">{s.emoji}</span>
                <span className="ticket__body">
                  <b>{s.label}</b>
                  <small>{s.blurb}</small>
                </span>
                <span className="ticket__stub">ADMIT ONE</span>
              </button>
            ))}
          </section>

          <section className="paste">
            <textarea
              value={chat}
              onChange={(e) => setChat(e.target.value)}
              placeholder={"Paste your chat here…\n\n12/11/2026, 21:02 - Hafiz: Weh geng. Mamak tonight or not\n12/11/2026, 21:03 - Arvind: Bro the SS2 one is the BEST one"}
              spellCheck={false}
            />
            <div className="paste__bar">
              <span className="paste__stats">
                {parsed?.participants.length
                  ? `🎭 ${parsed.participants.length} cast members · ${parsed.messages.length} lines · ${parsed.format}`
                  : "No cast detected yet"}
              </span>
              <button className="cta" disabled={!chat.trim()} onClick={() => premiere()}>
                🎬 Roll Film
              </button>
            </div>
            <p className="privacy">🔒 Chats are not stored. They're sent to the model for this one request and forgotten.</p>
          </section>
        </main>
      ) : (
        <main className="screening">
          <div className={`curtain curtain--${curtain}`} aria-hidden>
            <div className="curtain__l" />
            <div className="curtain__r" />
          </div>

          {cuts.length > 1 ? (
            <nav className="cuts" aria-label="Cuts">
              {cuts.map((c, i) => (
                <button key={i} className={i === active ? "on" : ""} onClick={() => !streaming && setActive(i)}>
                  🎞 {c.label}
                </button>
              ))}
            </nav>
          ) : null}

          <div className={`stage ${showCode ? "stage--split" : ""}`}>
            <div className="screen">
              {current?.program ? (
                <Renderer
                  key={active}
                  library={library}
                  response={current.program}
                  isStreaming={streaming && active === cuts.length - 1}
                  onAction={onAction}
                />
              ) : (
                <div className="countdown" aria-label="Loading">
                  <div className="countdown__ring" />
                  <span>{streaming ? "3" : "…"}</span>
                </div>
              )}
              {error ? <div className="error">🎞 Projector jammed: {error}</div> : null}
            </div>
            {showCode ? (
              <aside className="code">
                <div className="code__head">
                  <span>OpenUI Lang {streaming ? "· streaming" : ""}</span>
                  <span>{current?.program.length || 0} chars</span>
                </div>
                <pre ref={codeRef}>{highlight(current?.program)}</pre>
              </aside>
            ) : null}
          </div>

          <footer className="credits">
            {status ? (
              <span>
                {status.valid ? "✅ valid OpenUI Lang" : "⚠️ parser flagged issues"}
                {status.autofixed ? " · autofixed" : ""} · {status.provider}
                {status.model && status.model !== "mock" ? ` · ${status.model}` : ""} · {(status.ms / 1000).toFixed(1)}s
              </span>
            ) : streaming ? (
              <span>Rolling…</span>
            ) : null}
            <span>🔒 Chats are not stored.</span>
            <span>
              Built with <a href="https://www.openui.com" target="_blank" rel="noreferrer">OpenUI</a> · #BurnTheChat
            </span>
          </footer>
        </main>
      )}
    </div>
  );
}
