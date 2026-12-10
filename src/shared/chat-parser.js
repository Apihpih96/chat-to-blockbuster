// Parse a pasted group chat into messages + per-person stats.
// Supports: WhatsApp Android ("12/11/2026, 21:02 - Name: msg"), WhatsApp iOS ("[11/12/2026, 4:47:02 PM] Name: msg"),
// Telegram Desktop copy ("Name, [11.12.2026 21:02]" followed by message lines), Telegram JSON export (result.json),
// and plain "Name: message" lines. Multi-line messages are joined to the previous message.
// Pure function, no I/O: nothing is stored.

const MAX_NAME = 40;

const SYSTEM_NOISE = [
  /messages and calls are end-to-end encrypted/i,
  /^<media omitted>$/i,
  /^(image|video|audio|sticker|gif|document) omitted$/i,
  /^this message was deleted$/i,
  /^you deleted this message$/i,
  /^.{0,60}\b(created group|changed the subject|changed this group's icon|changed the group description)\b/i,
];

// WhatsApp Android: 12/11/2026, 21:02 - Name: msg   (also "12/11/26, 9:02 pm - Name: msg")
const WA_ANDROID = /^\u200e?(\d{1,4}[./-]\d{1,2}[./-]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[apAP]\.?[mM]\.?)?)\s+[-–]\s+(.+?):\s([\s\S]*)$/;
// WhatsApp Android system line (no "Name:" part)
const WA_ANDROID_SYS = /^\u200e?(\d{1,4}[./-]\d{1,2}[./-]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[apAP]\.?[mM]\.?)?)\s+[-–]\s+/;
// WhatsApp iOS: [11/12/2026, 4:47:02 PM] Name: msg
const WA_IOS = /^\u200e?\[(\d{1,4}[./-]\d{1,2}[./-]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[apAP]\.?[mM]\.?)?)\]\s+(.+?):\s([\s\S]*)$/;
// Telegram Desktop copy header: "Name, [11.12.2026 21:02]"
const TG_HEADER = /^(.+?),\s*\[(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})\s+(\d{1,2}:\d{2}(?::\d{2})?)\]\s*$/;
// Plain: "Name: msg"
const PLAIN = /^([^:\n]{1,40}?):\s+([\s\S]+)$/;

const clean = (s) => String(s ?? "").replace(/[\u200e\u200f\u202a-\u202e]/g, "").trim();
const isNoise = (t) => !t || SYSTEM_NOISE.some((re) => re.test(t));
const plausibleName = (n) =>
  n.length > 0 && n.length <= MAX_NAME && !/^https?$/i.test(n) && !/[<>{}[\]]/.test(n) && n.split(/\s+/).length <= 5;

function parseTelegramJson(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const list = Array.isArray(data?.messages) ? data.messages : Array.isArray(data) ? data : null;
  if (!list) return null;
  const msgs = [];
  for (const m of list) {
    if (m?.type && m.type !== "message") continue;
    const name = clean(m?.from ?? m?.name ?? m?.author);
    const body = Array.isArray(m?.text)
      ? m.text.map((p) => (typeof p === "string" ? p : p?.text ?? "")).join("")
      : clean(m?.text ?? m?.message);
    if (name && body && !isNoise(clean(body))) msgs.push({ name, text: clean(body) });
  }
  return msgs.length ? { format: "telegram-json", messages: msgs } : null;
}

export function parseMessages(input) {
  const text = String(input ?? "").replace(/\r\n?/g, "\n");
  if (!text.trim()) return { format: "empty", messages: [] };
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[{")) {
    const tg = parseTelegramJson(trimmed);
    if (tg) return tg;
  }

  const lines = text.split("\n");
  const messages = [];
  const counts = { wa: 0, ios: 0, tg: 0, plain: 0 };
  let pendingTg = null; // name waiting for Telegram body lines
  let last = null;

  const push = (name, body, kind) => {
    const n = clean(name);
    const b = clean(body);
    if (!plausibleName(n) || isNoise(b)) {
      last = null;
      return;
    }
    last = { name: n, text: b };
    messages.push(last);
    counts[kind]++;
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) continue;
    let m;
    if ((m = line.match(WA_IOS))) {
      pendingTg = null;
      push(m[3], m[4], "ios");
    } else if ((m = line.match(WA_ANDROID))) {
      pendingTg = null;
      push(m[3], m[4], "wa");
    } else if (WA_ANDROID_SYS.test(line)) {
      pendingTg = null;
      last = null; // system line (joined, left, encrypted notice)
    } else if ((m = line.match(TG_HEADER))) {
      pendingTg = clean(m[1]);
      last = null;
    } else if (pendingTg) {
      push(pendingTg, line, "tg");
      pendingTg = null;
    } else if ((m = line.match(PLAIN)) && plausibleName(clean(m[1])) && !/^\d+$/.test(clean(m[1]))) {
      push(m[1], m[2], "plain");
    } else if (last) {
      last.text = `${last.text}\n${clean(line)}`; // continuation of a multi-line message
    }
  }

  const format =
    Object.entries({ "whatsapp-ios": counts.ios, "whatsapp-android": counts.wa, telegram: counts.tg, plain: counts.plain }).sort(
      (a, b) => b[1] - a[1],
    )[0]?.[0] ?? "plain";
  return { format: messages.length ? format : "unknown", messages };
}

// How "quotable" a line is: short, punchy, emphatic lines make the best signature lines.
export function quoteScore(t) {
  const s = String(t);
  const len = s.length;
  if (len < 4 || len > 120 || /https?:\/\//.test(s)) return -1;
  let score = 0;
  score += len >= 12 && len <= 70 ? 3 : 1;
  score += (s.match(/[!?]/g) || []).length > 0 ? 1.5 : 0;
  score += /[A-Z]{3,}/.test(s) ? 1.5 : 0;
  score += /(ha){2,}|lol|lmao|😂|🤣/i.test(s) ? 0.5 : 0;
  score += /\b(la|lah|leh|meh|ah|lor|bro|weh)\b/i.test(s) ? 1 : 0;
  score -= /^(ok|okay|yes|no|ya|k)\b\.?$/i.test(s.trim()) ? 3 : 0;
  return score;
}

export function parseChat(input) {
  const { format, messages } = parseMessages(input);
  const byName = new Map();
  for (const m of messages) {
    const p = byName.get(m.name) || { name: m.name, count: 0, lines: [] };
    p.count++;
    p.lines.push(m.text);
    byName.set(m.name, p);
  }
  const total = messages.length || 1;
  const participants = [...byName.values()]
    .sort((a, b) => b.count - a.count)
    .map((p) => {
      const best = [...p.lines].sort((a, b) => quoteScore(b) - quoteScore(a))[0] || p.lines[0] || "";
      return {
        name: p.name,
        count: p.count,
        share: Math.round((p.count / total) * 100),
        bestLine: best.split("\n")[0].slice(0, 90),
      };
    });
  return { format, messages, participants };
}

// Trim very long chats for the model prompt: keep the last N chars, cut at a line boundary.
export function clipChat(text, max = 12000) {
  const s = String(text ?? "");
  if (s.length <= max) return s;
  const tail = s.slice(-max);
  const nl = tail.indexOf("\n");
  return nl >= 0 ? tail.slice(nl + 1) : tail;
}
