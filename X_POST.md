# X post drafts (not posted)

## Main post (attach the demo video, or 03-streaming-poster.png + 07-horror-film-full.png)

My group chat is now a major motion picture 🎬

Paste a WhatsApp/Telegram chat → the AI answers in OpenUI Lang, not text. Poster, cast (real quotes 💀), trailer and critics stream in live.

Then hit "Recut as Horror" 🩸

Built with @openuidev #BurnTheChat

[video]
[repo link]

## Reply / thread (optional)

1/ How it works: 9 custom Zod components (MoviePoster, CastCard, Scene, RecutButton…) in one OpenUI library, root = Film. The CLI generates the spec, the server turns it into the system prompt, and the React <Renderer> streams the film in as the model writes it.

2/ The recut buttons are written by the model too: RecutButton("Recut as Horror", "🩸", @ToAssistant("Recut this film as a Horror")). One click, the whole UI regenerates in a new genre.

3/ Tried it on our mamak group chat. Arvind is now "The Man Who Is Always 5 Minutes Away". Chats are never stored. Wildcard track 🇲🇾

## Short alt (under 200 chars)

Paste your group chat → get a blockbuster. Poster, cast, trailer, critics, all streamed as generative UI with @openuidev. Then recut it as a K-Drama. #BurnTheChat
