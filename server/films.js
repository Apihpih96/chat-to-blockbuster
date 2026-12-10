// Prebaked OpenUI Lang films for MOCK mode (no API key needed).
// One per bundled sample chat + handwritten recuts. Every program here is checked by the
// lang-core parser in tests/mock.test.js, so the demo never renders a broken film.

const recutBar = (current) => {
  const all = [
    ["Horror", "Recut as Horror", "🩸"],
    ["Bollywood", "Bollywood", "💃"],
    ["K-Drama", "K-Drama", "🌸"],
    ["Nature Documentary", "Nature Documentary", "🦁"],
    ["Anime", "Anime", "⚡"],
    ["Sequel", "Sequel", "2️⃣"],
  ].filter(([g]) => g !== current);
  const ids = all.map((_, i) => `b${i + 1}`);
  return [
    `recuts = RecutBar([${ids.join(", ")}], "Recut this film")`,
    ...all.map(
      ([g, label, emoji], i) =>
        `b${i + 1} = RecutButton(${JSON.stringify(label)}, ${JSON.stringify(emoji)}, @ToAssistant(${JSON.stringify(`Recut this film as ${/^[AEIOU]/.test(g) ? "an" : "a"} ${g}`)}))`,
    ),
  ].join("\n");
};
export { recutBar };

export const PREBAKED = {
  mamak: `root = Film(poster, [c1, c2, c3, c4], trailer, reviews, recuts)
poster = MoviePoster("FAST & FURIOUS: MAMAK DRIFT", "Four friends. One table. Zero decisions.", "Action Comedy", "U18 — Contains Strong Teh Tarik", "inferno", "A Geng Mamak Pictures Release", "IN CINEMAS 9.30PM (CONFIRM OR NOT)", ["Hafiz", "Arvind", "Mei Ling", "Siti"])
c1 = CastCard("Arvind", "Arvind 'Parking' Raj", "The Man Who Is Always 5 Minutes Away", "Parking la!!! I told you!!!", 31, "🚗")
c2 = CastCard("Hafiz", "Captain Hafiz", "The Lonely Commander", "The one with 3 empty chairs and 1 sad man", 28, "🪑")
c3 = CastCard("Mei Ling", "Mei Ling of the Silky Hair", "The Diva With Standards", "the roti man got standards ok", 21, "💇‍♀️")
c4 = CastCard("Siti", "Siti 'Not Hungry'", "The Unreliable Narrator", "That one is called balance 🙏", 20, "🍜")
trailer = TrailerTimeline([s1, s2, s3, s4, s5], "Coming Attractions")
s1 = Scene("00:04", "The Summons", "In a city that never decides… one man asked the question no one could answer. 'Mamak tonight or not.'", "epic")
s2 = Scene("00:22", "The SS2 Schism", "Old wounds. Oily roti. A friendship tested by the slipperiest phone in Petaling Jaya.", "tense")
s3 = Scene("00:49", "The Long Wait", "9:31PM. He secured the table. Under the TV. Alone. 'Hello? Anyone alive?'", "tragic")
s4 = Scene("01:12", "Five Minutes", "Some men measure time in minutes. Arvind measures it in parking spots.", "chaotic")
s5 = Scene("01:41", "The Bill", "This December… the bill arrives. And someone still owes RM7.50 from Merdeka.", "triumphant")
reviews = Reviews([r1, r2, r3, r4], "RM7.50 opening weekend (still pending transfer)")
r1 = Review("Auntie Roziah", "Harian Mamak", "I came for the maggi goreng, I stayed for the betrayal.", 5)
r2 = Review("K. Velu", "The Teh Tarik Times", "Kurang manis. Lebih drama. Masterpiece.", 4.5)
r3 = Review("Jason Tan", "Parking Weekly", "Arvind's performance as a man looking for parking is devastatingly real.", 4)
r4 = Review("Siti's Mother", "Milo Monthly", "Where is my Milo.", 2)
${recutBar(null)}`,

  office: `root = Film(poster, [c1, c2, c3, c4], trailer, reviews, recuts)
poster = MoviePoster("DEPLOY HARD", "It's always the cache.", "Disaster Thriller", "PG-13 — Mild Peril, Strong Synergy", "neon", "Q4 Launch Squad Studios", "LIVE NOW (ACCORDING TO LINKEDIN)", ["Dana", "Tom", "Priya", "Greg"])
c1 = CastCard("Dana", "Dana McClane", "The Last Engineer Standing", "site is back. it was the cache. it's always the cache", 25, "🧯")
c2 = CastCard("Tom", "Tom 'One Small Change'", "The Agent of Chaos", "ok the site is down but in a good way", 33, "🚀")
c3 = CastCard("Priya", "Priya Prime", "The Voice of Reason", "there is no good way", 25, "🧠")
c4 = CastCard("Greg (Manager)", "Gregory Synergy III", "The Man Who Wants To Ideate", "Is this a good time to discuss the offsite agenda?", 17, "📊")
trailer = TrailerTimeline([s1, s2, s3, s4, s5], "Friday. 4:47PM.")
s1 = Scene("00:03", "A Small Change", "Every disaster starts with five words. 'What could go wrong.'", "eerie")
s2 = Scene("00:18", "LIVE NOW", "Marketing had already posted. There was no turning back.", "tense")
s3 = Scene("00:44", "Down In A Good Way", "5:02PM. The site went down. 'I'm just going to restart one thing.' 'TOM.'", "chaotic")
s4 = Scene("01:09", "The Offsite Agenda", "As the servers burned, one man asked the only question that mattered to him.", "comedic")
s5 = Scene("01:38", "It Was The Cache", "This holiday season… it's always the cache. And the printer on level 3 is on fire. Literally.", "epic")
reviews = Reviews([r1, r2, r3], "$0 revenue, 100% uptime (eventually)")
r1 = Review("Karen Stackwell", "Hacker Newsroom", "Dana carries this film like she carries this company.", 5)
r2 = Review("Phil Ops", "Incident Report Quarterly", "A gripping 18 minutes of downtime.", 4)
r3 = Review("Greg (Manager)", "Synergy Today", "Let's circle back on the rating.", 3.5)
${recutBar(null)}`,

  family: `root = Film(poster, [c1, c2, c3, c4, c5], trailer, reviews, recuts)
poster = MoviePoster("THE RM480 CONSPIRACY", "Someone left the aircon on. Someone ate the Kit Kat. Someone has a cat.", "Family Mystery", "PG — Parental Guidance (Dad Is Watching)", "sunset", "Keluarga Bahagia Productions", "PREMIERES AT THE SUNDAY KENDURI", ["Mum", "Dad", "Sarah", "Aiman", "Tok Wan"])
c1 = CastCard("Mum", "The Blessed Matriarch", "The Double-Texting Oracle", "Because I love you twice", 26, "🌸")
c2 = CastCard("Sarah", "Sarah 'Gym Cafe'", "The Prime Suspect", "the aircon was the cat. She sits on the remote", 26, "🐈")
c3 = CastCard("Dad", "Inspector Bill", "The Man Who Reads The Bills", "RM480. I want a confession by dinner", 22, "🧾")
c4 = CastCard("Aiman", "Aiman the Sceptic", "The Plot-Hole Spotter", "why would you hide Kit Kat in the rice", 15, "🕵️")
c5 = CastCard("Tok Wan", "Tok Wan, Keeper of Rendang", "The Untouchable Elder", "Tok Wan pakai angin Tuhan", 11, "🍲")
trailer = TrailerTimeline([s1, s2, s3, s4, s5], "One family. One bill.")
s1 = Scene("00:05", "A Blessed Thursday", "It began like any morning. Flowers. Blessings. Sent twice.", "wholesome")
s2 = Scene("00:24", "RM480", "Then the bill arrived. And Dad wanted answers by dinner.", "tense")
s3 = Scene("00:51", "Everything Is About Water", "When the truth runs dry, Mum asks the real question: have you drank water today?", "comedic")
s4 = Scene("01:15", "The Rice Container", "The Kit Kat was safe. Until today.", "eerie")
s5 = Scene("01:44", "The Cat", "This Sunday, at the kenduri… the family meets the real culprit. Her name is Kit Kat.", "triumphant")
reviews = Reviews([r1, r2, r3, r4], "RM480 at the box office (Dad wants it back)")
r1 = Review("Mak Cik Normah", "Berita Keluarga", "Better than Sunday's drama on TV3. I cried. Then I drank water.", 5)
r2 = Review("TNB", "Bill Review Monthly", "Electrifying. Literally.", 4.5)
r3 = Review("Kit Kat", "Feline Film Quarterly", "Meow. (I did sit on the remote.)", 5)
r4 = Review("Tok Wan", "Angin Tuhan Gazette", "Bawak kucing tu Sunday.", 4)
${recutBar(null)}`,
};

// Handwritten recuts (the rest of the genres come from the template generator in mock.js).
export const PREBAKED_RECUTS = {
  "mamak:Horror": `root = Film(poster, [c1, c2, c3, c4], trailer, reviews, recuts)
poster = MoviePoster("THE TABLE UNDER THE TV", "Three chairs stayed empty. Something else sat down.", "Supernatural Horror", "18SX — Contains Scenes Of Unpaid Bills", "noir", "Geng Mamak Pictures Presents", "OPEN 24 HOURS. NEVER CLOSES. NEVER.", ["Hafiz", "Arvind", "Mei Ling", "Siti"])
c1 = CastCard("Hafiz", "The One Who Waited", "The Final Survivor", "Hello? Anyone alive?", 28, "🕯️")
c2 = CastCard("Arvind", "The Driver Who Never Arrived", "The Lost Soul", "otw bro 5 min", 31, "🚗")
c3 = CastCard("Mei Ling", "The Woman With Wet Hair", "The Apparition", "I'm outside, which table", 21, "🧟‍♀️")
c4 = CastCard("Siti", "The Girl Who Is Never Hungry", "The Hungry Ghost", "Anywhere also can. I'm not hungry. Just want teh tarik", 20, "👻")
trailer = TrailerTimeline([s1, s2, s3, s4, s5], "Do Not Order The Last Roti")
s1 = Scene("00:06", "The Invitation", "It started with a message. 'Mamak tonight or not.' Nobody should have said yes.", "eerie")
s2 = Scene("00:27", "9:31PM", "He arrived first. The TV was playing football. No one was watching it.", "tense")
s3 = Scene("00:52", "Hello?", "'Hello? Anyone alive?' The two blue ticks appeared. But no one typed.", "eerie")
s4 = Scene("01:14", "She Was Already Outside", "'I'm outside, which table.' But the door… never opened.", "tense")
s5 = Scene("01:46", "The Bill", "This Friday the 13th… somebody has to pay. Last time, it was Hafiz.", "tragic")
reviews = Reviews([r1, r2, r3], "RM7.50 opening night — the debt follows you home")
r1 = Review("Dr. Pontianak", "Seram Weekly", "I have not slept since the maggi goreng double telur.", 5)
r2 = Review("The Roti Man", "Teh Tarik Terror", "I have standards. This film has none. Terrifying.", 4.5)
r3 = Review("Arvind", "Still Parking", "otw to watch, 5 min", 3)
${recutBar("Horror")}`,

  "office:Nature Documentary": `root = Film(poster, [c1, c2, c3, c4], trailer, reviews, recuts)
poster = MoviePoster("PLANET OFFICE", "In the wild, only the cache survives.", "Nature Documentary", "G — General Audiences (And Their Managers)", "jungle", "BBC (Big Bug Corporation) Earth", "NARRATED IN A VERY CALM VOICE", ["Dana", "Tom", "Priya", "Greg"])
c1 = CastCard("Dana", "The Silverback Engineer", "Apex Predator", "rolling back. Tom do not touch anything", 25, "🦍")
c2 = CastCard("Tom", "The Curious Raccoon", "Touches Everything", "I'm just going to restart one thing", 33, "🦝")
c3 = CastCard("Priya", "The Wise Owl", "Sees All", "there is no good way", 25, "🦉")
c4 = CastCard("Greg (Manager)", "The Peacock", "Displays For The Herd", "Perfect, that gives us a whole hour to ideate", 17, "🦚")
trailer = TrailerTimeline([s1, s2, s3, s4], "Friday Afternoon In The Open Plan")
s1 = Scene("00:05", "The Watering Hole", "Here, at 4:47PM, the herd gathers. One young male proposes a small change.", "wholesome")
s2 = Scene("00:31", "The Display", "The peacock spreads his feathers. 'Let's circle back and align on synergies.' The herd does not respond.", "comedic")
s3 = Scene("00:58", "Collapse", "Nature is cruel. The site goes down. The raccoon reaches for the restart button.", "chaotic")
s4 = Scene("01:35", "Balance Restored", "The silverback rolls back. It was the cache. It is always the cache. And on level 3, a printer burns.", "triumphant")
reviews = Reviews([r1, r2, r3], "Seen by 0 users during the outage")
r1 = Review("Sir David A.", "The Wild Standup", "Remarkable footage of a raccoon restarting things.", 5)
r2 = Review("Field Ranger Ops", "Uptime Safari", "Do not feed the Tom.", 4)
r3 = Review("The Printer", "Level 3 Quarterly", "🔥", 4.5)
${recutBar("Nature Documentary")}`,
};
