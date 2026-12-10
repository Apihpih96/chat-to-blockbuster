// MOCK mode: streams OpenUI Lang with no API key, chunk by chunk, like a real model would.
// - bundled sample chats get a handwritten film (server/films.js)
// - any other pasted chat gets a film generated from a genre template filled with the REAL
//   participants, message shares and quotes parsed from the chat
// - every recut button works: handwritten recuts where we have them, template recuts otherwise
import { parseChat } from "../src/shared/chat-parser.js";
import { findSample } from "../src/shared/samples.js";
import { PREBAKED, PREBAKED_RECUTS, recutBar } from "./films.js";

export const GENRES = ["Horror", "Bollywood", "K-Drama", "Nature Documentary", "Anime", "Sequel"];

export function detectGenre(message) {
  const m = String(message || "").toLowerCase();
  if (/horror|scary|seram/.test(m)) return "Horror";
  if (/bollywood/.test(m)) return "Bollywood";
  if (/k-?drama|korean/.test(m)) return "K-Drama";
  if (/nature|documentary|attenborough/.test(m)) return "Nature Documentary";
  if (/anime/.test(m)) return "Anime";
  if (/sequel|part 2|part ii/.test(m)) return "Sequel";
  return null;
}

const q = (s) => JSON.stringify(String(s ?? "").replace(/\s+/g, " ").trim());
const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
const firstName = (n) => String(n).replace(/\(.*?\)/g, "").trim().split(/\s+/)[0] || n;

const PRESETS = {
  Original: {
    style: "gold",
    genre: "Action Comedy",
    rating: "PG-13 — Contains Strong Group Chat Energy",
    title: (a) => `THE ${firstName(a).toUpperCase()} PROTOCOL`,
    tagline: "They had one group chat. It was not enough.",
    release: "IN CINEMAS WHEN EVERYONE CONFIRMS",
    chars: ["The Ringleader", "The Wildcard", "The Voice of Reason", "The Lurker", "Comic Relief", "The Mastermind", "The Hype Man", "The Silent Assassin"],
    names: (n) => `${firstName(n)} '${pick(["The Closer", "No Chill", "Read Receipts", "Last Seen", "Typing…", "Mute Button"], n.length)}'`,
    emoji: ["😎", "🔥", "🧠", "👀", "🤡", "🦹", "📣", "🥷"],
    moods: ["epic", "comedic", "tense", "chaotic", "triumphant"],
    vo: ["In a world where everyone is online…", "one message changed everything:", "Alliances were formed. Stickers were sent.", "And somebody said it:", "This summer, nobody leaves the group."],
    critics: [["Rex Reed-Receipts", "The Daily Scroll", "Two thumbs up. Three blue ticks.", 5], ["Ana Lytics", "Notification Weekly", "The most relatable thriller of the year.", 4.5], ["Moe Jee", "Emoji Empire", "😂😂😂🔥", 4]],
    box: "$1.2B opening weekend (in group chat reactions)",
  },
  Horror: {
    style: "noir",
    genre: "Supernatural Horror",
    rating: "R — Restricted: Seen At 3:07 AM",
    title: (a) => `THE LAST SEEN OF ${firstName(a).toUpperCase()}`,
    tagline: "Two blue ticks. No reply. No escape.",
    release: "IN CINEMAS AT 3AM",
    chars: ["The Final Survivor", "The First Victim", "The Skeptic", "The Possessed", "The One Who Knew", "The Ghost Typer", "The Medium", "The Lost Soul"],
    names: (n) => `The ${pick(["Haunted", "Cursed", "Silent", "Hollow", "Forgotten", "Whispering"], n.length)} ${firstName(n)}`,
    emoji: ["🕯️", "👻", "🩸", "🔪", "🕷️", "🧟", "🪦", "🌑"],
    moods: ["eerie", "tense", "eerie", "tragic", "tense"],
    vo: ["It started as a normal group chat…", "then someone typed:", "The messages kept coming. Nobody was sending them.", "The last thing they read was:", "This Friday… don't open the group."],
    critics: [["Dr. Pontianak", "Seram Weekly", "I muted the group and I still hear it.", 5], ["Wednesday Adams-Ong", "Fright Feed", "Terrifying. I left myself on read.", 4.5], ["Ghost of the Admin", "Deleted Messages", "This message was deleted.", 4]],
    box: "$0 opening weekend — the cinema was empty. Or was it?",
  },
  Bollywood: {
    style: "sunset",
    genre: "Bollywood Musical Romance",
    rating: "U/A — Contains 7 Songs And 1 Wedding",
    title: (a) => `${firstName(a).toUpperCase()} DIL SE`,
    tagline: "One group chat. Seven songs. Infinite slow-motion hair flips.",
    release: "INTERVAL AT 2 HOURS 40 MINUTES",
    chars: ["The Hero", "The Heroine", "The Disapproving Uncle", "The Best Friend Who Dances", "The Villain With Sunglasses", "The Comic Cousin", "The Mother Who Cries", "The Item Number"],
    names: (n) => `${firstName(n)} ${pick(["Malhotra", "Khanna", "Kapoor", "Oberoi", "Raichand", "Singhania"], n.length)}`,
    emoji: ["💃", "🕺", "🌹", "🎶", "😎", "🪔", "😭", "✨"],
    moods: ["romantic", "comedic", "epic", "tragic", "triumphant"],
    vo: ["Some stories are written in the stars…", "and some are written in the group chat:", "*dramatic wind machine*", "Then, in the rain, someone sang:", "This Diwali, love has two blue ticks."],
    critics: [["Rajeev Masala", "Filmy Forward", "I danced in the aisles. Security was called.", 5], ["Priyanka Popcorn", "Bollywood Bulletin", "Four songs too many. I want five more.", 4.5], ["Uncle-ji", "Family WhatsApp Forward", "Good morning 🌹 nice movie 🙏", 4]],
    box: "₹500 crore opening weekend",
  },
  "K-Drama": {
    style: "sakura",
    genre: "Romantic K-Drama (16 Episodes)",
    rating: "15+ — Contains Intense Eye Contact",
    title: (a) => `CRASH LANDING ON ${firstName(a).toUpperCase()}`,
    tagline: "Fate sent the message. Pride left it on read.",
    release: "EPISODE 1 STREAMING. EPISODE 16 WILL HURT.",
    chars: ["The Cold CEO", "The Bright Lead", "The Second Lead (Will Not Get The Girl)", "The Evil Mother-In-Law", "The Loyal Best Friend", "The Chaebol Rival", "The Mysterious Childhood Friend", "The Noona"],
    names: (n) => `${pick(["Kang", "Yoon", "Seo", "Han", "Park", "Choi"], n.length)} ${firstName(n)}`,
    emoji: ["🌸", "☔", "💔", "🥢", "🧣", "🏙️", "🥺", "💌"],
    moods: ["romantic", "tense", "tragic", "romantic", "triumphant"],
    vo: ["They met by accident in a group chat…", "Episode 3. The rain. The message:", "A wrist grab. A slow zoom. Piano.", "And in episode 15, the truck came:", "Coming this winter. Bring tissues."],
    critics: [["Ji-woo Noona", "Seoul Searching", "I cried at the read receipt scene.", 5], ["Min-ho Lee", "Hallyu Herald", "The second lead deserved better.", 4.5], ["Grandma", "Netflix Profile 3", "Too much kissing. I watched it twice.", 4]],
    box: "#1 in 94 countries",
  },
  "Nature Documentary": {
    style: "jungle",
    genre: "Nature Documentary",
    rating: "G — General Audiences (And Their Group Chats)",
    title: () => `PLANET GROUP CHAT`,
    tagline: "In the wild, only the fastest replier survives.",
    release: "NARRATED IN A VERY CALM VOICE",
    chars: ["The Alpha", "The Grazer", "The Nocturnal Texter", "The Camouflaged Lurker", "The Migratory Visitor", "The Peacock", "The Herd Elder", "The Juvenile"],
    names: (n) => `The ${pick(["Lesser-Spotted", "Common", "Great Crested", "Northern", "Golden", "Pygmy"], n.length)} ${firstName(n)}`,
    emoji: ["🦁", "🦒", "🦉", "🦎", "🦢", "🦚", "🐘", "🐒"],
    moods: ["wholesome", "comedic", "tense", "chaotic", "triumphant"],
    vo: ["Here, in their natural habitat, the group gathers.", "Listen closely. The call of the alpha:", "Nature is cruel. Not every message gets a reply.", "And then, a rare sound in the wild:", "Life, somehow, finds a way. To reply."],
    critics: [["Sir David A.", "The Wild Standup", "Remarkable. I have never seen a lurker this close.", 5], ["Field Ranger Jo", "Safari Scroll", "Do not feed the group admin.", 4.5], ["A Very Calm Voice", "Earth Weekly", "Extraordinary.", 4]],
    box: "Watched by 8 billion, replied to by 3",
  },
  Anime: {
    style: "neon",
    genre: "Shōnen Anime",
    rating: "TV-14 — Contains Power-Ups And Screaming",
    title: (a) => `${firstName(a).toUpperCase()} NO GROUPCHAT`,
    tagline: "Their power level is OVER 9000 unread messages.",
    release: "SEASON 1 · 24 EPISODES · 11 ARE FLASHBACKS",
    chars: ["The Protagonist (Powers Up When Ignored)", "The Rival", "The Sensei", "The Tsundere", "The Comic Mascot", "The Quiet Genius", "The Final Boss", "The Narrator"],
    names: (n) => `${firstName(n)}-${pick(["kun", "chan", "senpai", "sama", "sensei", "dono"], n.length)}`,
    emoji: ["⚡", "🔥", "🗡️", "😤", "🐉", "🌀", "👊", "🍙"],
    moods: ["epic", "comedic", "chaotic", "tragic", "triumphant"],
    vo: ["In a world ruled by notifications…", "one hero unlocked their ultimate technique:", "*20 minutes of screaming*", "Then, the rival's final form appeared:", "NEXT EPISODE: Somebody Finally Replies!!"],
    critics: [["Otaku Oscar", "Crunchy Roll Call", "The power-up scene made me stand up in my room.", 5], ["Sakura-senpai", "Weekly Shōnen Chat", "Peak fiction. The filler arc is also peak.", 4.5], ["Mom", "Living Room Reviews", "Why is everyone yelling.", 3]],
    box: "#1 on every tier list",
  },
  Sequel: {
    style: "toxic",
    genre: "Sequel Nobody Asked For",
    rating: "PG-13 — Contains Recycled Plot",
    title: (a, prev) => `${prev ? prev : `THE ${firstName(a).toUpperCase()} CHAT`} 2: UNREAD`,
    tagline: "They thought the group chat was over. They forgot to leave.",
    release: "PART 3 ALREADY GREENLIT (NOBODY KNOWS WHY)",
    chars: ["The Returning Hero", "The Recast Character", "The Villain Who Survived Somehow", "The New Kid Nobody Likes", "The Cameo", "The Mentor (Now Bitter)", "The Twist", "The Post-Credits Tease"],
    names: (n) => `${firstName(n)} ${pick(["Returns", "Reloaded", "Rises", "Strikes Back", "Begins Again", "Forever"], n.length)}`,
    emoji: ["2️⃣", "🔁", "💥", "🦾", "🎞️", "😏", "🌪️", "🍿"],
    moods: ["epic", "chaotic", "tense", "comedic", "triumphant"],
    vo: ["Last time on the group chat…", "Now, they're back. And someone still says:", "Bigger. Louder. Exactly the same.", "Remember this line? So do they:", "This summer: the sequel. Next summer: the prequel."],
    critics: [["Rex Rerun", "Franchise Fatigue", "More of the same, and I loved every second.", 4], ["Ana Lytics", "Box Office Brain", "Somehow the plot holes have plot holes.", 3.5], ["Studio Exec", "Money Monthly", "Greenlight part 3.", 5]],
    box: "$2.4B worldwide (part 3 confirmed)",
  },
};

export function templateFilm(chatText, genre = null, prevTitle = null) {
  const { participants } = parseChat(chatText);
  const cast = participants.slice(0, 8);
  if (!cast.length) {
    cast.push({ name: "You", count: 1, share: 100, bestLine: String(chatText || "…").trim().split("\n")[0].slice(0, 90) || "…" });
  }
  const p = PRESETS[genre] || PRESETS.Original;
  const lead = cast[0].name;
  const title = p.title(lead, prevTitle);
  const lines = [];
  const castIds = cast.map((_, i) => `c${i + 1}`);
  lines.push(`root = Film(poster, [${castIds.join(", ")}], trailer, reviews, recuts)`);
  lines.push(
    `poster = MoviePoster(${q(title)}, ${q(p.tagline)}, ${q(p.genre)}, ${q(p.rating)}, ${q(p.style)}, ${q("A Group Chat Pictures Release")}, ${q(p.release)}, [${cast.map((c) => q(c.name)).join(", ")}])`,
  );
  cast.forEach((c, i) => {
    lines.push(
      `c${i + 1} = CastCard(${q(c.name)}, ${q(p.names(c.name))}, ${q(pick(p.chars, i))}, ${q(c.bestLine)}, ${Math.max(1, c.share)}, ${q(pick(p.emoji, i))})`,
    );
  });
  const quotes = cast.map((c) => c.bestLine);
  const sceneCount = 5;
  lines.push(`trailer = TrailerTimeline([${Array.from({ length: sceneCount }, (_, i) => `s${i + 1}`).join(", ")}])`);
  const times = ["00:04", "00:23", "00:49", "01:14", "01:42"];
  const titles = ["Cold Open", "The Inciting Message", "Things Escalate", "The Point Of No Return", "The Final Reply"];
  for (let i = 0; i < sceneCount; i++) {
    const quoteIdx = i === 1 ? 0 : i === 3 ? 1 : -1;
    const vo = quoteIdx >= 0 && quotes[quoteIdx % quotes.length] ? `${p.vo[i]} '${quotes[quoteIdx % quotes.length]}'` : p.vo[i];
    lines.push(`s${i + 1} = Scene(${q(times[i])}, ${q(titles[i])}, ${q(vo)}, ${q(p.moods[i])})`);
  }
  lines.push(`reviews = Reviews([r1, r2, r3], ${q(p.box)})`);
  p.critics.forEach(([critic, outlet, quote, stars], i) => {
    lines.push(`r${i + 1} = Review(${q(critic)}, ${q(outlet)}, ${q(quote)}, ${stars})`);
  });
  lines.push(recutBar(genre));
  return lines.join("\n");
}

const sampleIdFor = (chatText) => {
  const t = String(chatText || "").trim();
  for (const id of Object.keys(PREBAKED)) {
    const s = findSample(id);
    if (s && s.text.trim() === t) return id;
  }
  return null;
};

/** Pick the OpenUI Lang program for a request in MOCK mode. */
export function mockProgram({ chat, recut }) {
  const genre = recut ? detectGenre(recut) : null;
  const sampleId = sampleIdFor(chat);
  if (sampleId && !recut) return PREBAKED[sampleId];
  if (sampleId && genre && PREBAKED_RECUTS[`${sampleId}:${genre}`]) return PREBAKED_RECUTS[`${sampleId}:${genre}`];
  const prevTitle = sampleId ? (PREBAKED[sampleId].match(/MoviePoster\("([^"]+)"/) || [])[1] : null;
  return templateFilm(chat, genre, prevTitle);
}

/** Split a program into small, irregular chunks (a few tokens each), like a model stream. */
export function chunkify(text, seed = 1) {
  const out = [];
  let i = 0;
  let s = seed;
  while (i < text.length) {
    s = (s * 9301 + 49297) % 233280;
    const n = 3 + Math.floor((s / 233280) * 14); // 3..16 chars
    out.push(text.slice(i, i + n));
    i += n;
  }
  return out;
}

/** Async iterator of text deltas for MOCK mode. */
export async function* mockStream({ chat, recut, delayMs = 18 }) {
  const program = mockProgram({ chat, recut });
  for (const chunk of chunkify(program, program.length)) {
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    yield chunk;
  }
}
