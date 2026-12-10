import { describe, expect, it } from "vitest";
import { clipChat, parseChat, parseMessages, quoteScore } from "../src/shared/chat-parser.js";
import { SAMPLES } from "../src/shared/samples.js";

describe("parseMessages formats", () => {
  it("parses WhatsApp Android exports and skips system lines", () => {
    const t = `12/11/2026, 21:00 - Messages and calls are end-to-end encrypted. No one outside of this chat can read them.
12/11/2026, 21:01 - Hafiz created group "Geng Mamak"
12/11/2026, 21:02 - Hafiz: Weh geng. Mamak tonight or not
12/11/2026, 21:03 - Mei Ling: <Media omitted>
12/11/2026, 21:04 - Mei Ling: can lah
but not SS2`;
    const r = parseMessages(t);
    expect(r.format).toBe("whatsapp-android");
    expect(r.messages).toEqual([
      { name: "Hafiz", text: "Weh geng. Mamak tonight or not" },
      { name: "Mei Ling", text: "can lah\nbut not SS2" },
    ]);
  });

  it("parses WhatsApp Android 12h times", () => {
    const r = parseMessages("1/2/24, 9:15 pm - Ana: hello\n1/2/24, 9:16 pm - Ben: hi");
    expect(r.messages.map((m) => m.name)).toEqual(["Ana", "Ben"]);
  });

  it("parses WhatsApp iOS exports with brackets and names containing parentheses", () => {
    const t = `[11/12/2026, 4:47:02 PM] Priya: quick one
[11/12/2026, 4:50:12 PM] Greg (Manager): Team, let's circle back: synergies`;
    const r = parseMessages(t);
    expect(r.format).toBe("whatsapp-ios");
    expect(r.messages[1]).toEqual({ name: "Greg (Manager)", text: "Team, let's circle back: synergies" });
  });

  it("parses Telegram desktop copies", () => {
    const r = parseMessages("Alice, [11.12.2026 21:02]\nhello there\nBob, [11.12.2026 21:03]\nhi!!");
    expect(r.format).toBe("telegram");
    expect(r.messages).toEqual([
      { name: "Alice", text: "hello there" },
      { name: "Bob", text: "hi!!" },
    ]);
  });

  it("parses Telegram JSON exports (rich text arrays, service messages skipped)", () => {
    const json = JSON.stringify({
      name: "Group",
      messages: [
        { type: "service", actor: "Alice", action: "create_group" },
        { type: "message", from: "Alice", text: "plain" },
        { type: "message", from: "Bob", text: ["see ", { type: "link", text: "this" }] },
      ],
    });
    const r = parseMessages(json);
    expect(r.format).toBe("telegram-json");
    expect(r.messages).toEqual([
      { name: "Alice", text: "plain" },
      { name: "Bob", text: "see this" },
    ]);
  });

  it("parses plain Name: message lines and joins continuations", () => {
    const r = parseMessages("Mum: Good morning\nDad: Who left the aircon on\nthe bill is RM480");
    expect(r.format).toBe("plain");
    expect(r.messages[1].text).toBe("Who left the aircon on\nthe bill is RM480");
  });

  it("does not treat a time or URL as a name", () => {
    const r = parseMessages("Ana: see https://example.com/x\n10: nope");
    expect(r.messages.map((m) => m.name)).toEqual(["Ana"]);
  });

  it("handles empty input", () => {
    expect(parseMessages("   ").messages).toEqual([]);
    expect(parseChat("").participants).toEqual([]);
  });
});

describe("parseChat stats", () => {
  it("counts participants, shares and picks a real quotable line", () => {
    const r = parseChat("A: ok\nA: THIS IS INSANE la!!\nB: yes\nA: k");
    expect(r.participants[0]).toMatchObject({ name: "A", count: 3, share: 75, bestLine: "THIS IS INSANE la!!" });
    expect(r.participants[1]).toMatchObject({ name: "B", count: 1, share: 25 });
  });

  it("finds every cast member in each bundled sample", () => {
    const expected = {
      mamak: ["Arvind", "Hafiz", "Mei Ling", "Siti"],
      office: ["Tom", "Priya", "Dana", "Greg (Manager)"],
      family: ["Mum", "Sarah", "Dad", "Aiman", "Tok Wan"],
    };
    for (const s of SAMPLES) {
      const r = parseChat(s.text);
      expect(r.participants.map((p) => p.name).sort()).toEqual([...expected[s.id]].sort());
      for (const p of r.participants) expect(s.text).toContain(p.bestLine);
    }
  });

  it("scores filler lines below punchy ones", () => {
    expect(quoteScore("ok")).toBeLessThan(quoteScore("Parking la!!! I told you!!!"));
  });

  it("clips long chats at a line boundary", () => {
    const long = Array.from({ length: 2000 }, (_, i) => `P${i % 3}: line ${i}`).join("\n");
    const c = clipChat(long, 500);
    expect(c.length).toBeLessThanOrEqual(500);
    expect(c.split("\n")[0]).toMatch(/^P\d: line \d+$/);
  });
});
