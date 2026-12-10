// Chat to Blockbuster — the OpenUI component library.
// Every piece of the film page is a Zod-typed OpenUI component. The model never writes HTML or JSON:
// it writes OpenUI Lang lines like `poster = MoviePoster("KOPI WARS", ...)` and the <Renderer> streams them in.
import React from "react";
import {
  action,
  createLibrary,
  defineComponent,
  useIsStreaming,
  useTriggerAction,
} from "@openuidev/react-lang";
import { z } from "zod/v4";
import { promptOptions } from "./prompt-options.js";

export const POSTER_STYLES = ["noir", "neon", "inferno", "sunset", "jungle", "sakura", "ocean", "gold", "toxic", "ice"];
export const MOODS = ["tense", "comedic", "romantic", "epic", "tragic", "chaotic", "eerie", "triumphant", "wholesome"];

const hue = (s = "") => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const initials = (s = "") =>
  String(s)
    .replace(/\(.*?\)/g, " ")
    .split(/\s+/)
    .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "")
    .filter(Boolean)
    .slice(0, 2)
    .join("") || "?";
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(Number(n)) ? Number(n) : lo));

// ─── Poster ────────────────────────────────────────────────────────────────
export const MoviePoster = defineComponent({
  name: "MoviePoster",
  description:
    "The one-sheet movie poster. title: SHORT punchy film title (1-4 words). tagline: one dramatic line. genre: e.g. 'Action Thriller'. rating: an invented joke rating like 'R — Restricted: Too Much Drama' or 'PG-13'. style: colour palette of the art. studio: fake studio ('A Group Chat Pictures Release'). releaseLine: e.g. 'IN CINEMAS NEVER'. billing: the cast names for the credit block.",
  props: z.object({
    title: z.string(),
    tagline: z.string(),
    genre: z.string(),
    rating: z.string(),
    style: z.enum(POSTER_STYLES),
    studio: z.string().optional(),
    releaseLine: z.string().optional(),
    billing: z.array(z.string()).optional(),
  }),
  component: ({ props }) => {
    const streaming = useIsStreaming();
    const words = String(props.title || "").split(/\s+/);
    return (
      <section className={`poster poster--${props.style || "noir"}`} aria-label={`Movie poster: ${props.title}`}>
        <div className="poster__sky" />
        <div className="poster__rays" />
        <div className="poster__orb" />
        <div className="poster__grain" />
        <div className="poster__inner">
          <p className="poster__studio">{props.studio || "A GROUP CHAT PICTURES RELEASE"}</p>
          {props.billing?.length ? (
            <p className="poster__billing-top">{props.billing.slice(0, 6).join("  ·  ")}</p>
          ) : null}
          <h1 className="poster__title" data-text={props.title}>
            {words.map((w, i) => (
              <React.Fragment key={i}>
                <span style={{ animationDelay: `${i * 120}ms` }}>{w}</span>{" "}
              </React.Fragment>
            ))}
          </h1>
          <p className="poster__tagline">{props.tagline}</p>
          <div className="poster__meta">
            <span className="poster__genre">{props.genre}</span>
            <span className="poster__rating">{props.rating}</span>
          </div>
          <p className="poster__release">{props.releaseLine || "COMING SOON TO A GROUP CHAT NEAR YOU"}</p>
          <p className="poster__credits">
            DIRECTED BY THE GROUP CHAT · WRITTEN BY EVERYONE WHO SAID "OK" · MUSIC BY NOTIFICATION SOUNDS ·
            PRODUCED WITH OPENUI
          </p>
        </div>
        {streaming ? <div className="poster__live">● NOW STREAMING</div> : null}
      </section>
    );
  },
});

// ─── Cast ──────────────────────────────────────────────────────────────────
export const CastCard = defineComponent({
  name: "CastCard",
  description:
    "One cast member = one chat participant. actor: their EXACT name from the chat. character: their dramatic movie character name. archetype: role type ('The Reluctant Hero', 'Comic Relief'). signatureLine: a REAL line they sent, quoted verbatim from the chat. screenTime: 0-100, roughly their share of messages. emoji: one emoji for them.",
  props: z.object({
    actor: z.string(),
    character: z.string(),
    archetype: z.string(),
    signatureLine: z.string(),
    screenTime: z.number(),
    emoji: z.string().optional(),
  }),
  component: ({ props }) => {
    const h = hue(props.actor);
    const st = clamp(props.screenTime, 0, 100);
    return (
      <article className="cast" style={{ "--h": h }}>
        <div className="cast__avatar">
          <span>{initials(props.actor)}</span>
          {props.emoji ? <i className="cast__emoji">{props.emoji}</i> : null}
        </div>
        <p className="cast__actor">{props.actor}</p>
        <p className="cast__as">as</p>
        <h3 className="cast__character">{props.character}</h3>
        <p className="cast__archetype">{props.archetype}</p>
        <blockquote className="cast__line">“{props.signatureLine}”</blockquote>
        <div className="cast__screentime">
          <span>SCREEN TIME</span>
          <div className="cast__bar">
            <div style={{ width: `${st}%` }} />
          </div>
          <b>{Math.round(st)}%</b>
        </div>
      </article>
    );
  },
});

// ─── Trailer ───────────────────────────────────────────────────────────────
export const Scene = defineComponent({
  name: "Scene",
  description:
    "One trailer beat. timecode: 'mm:ss' within a 2-minute trailer, increasing. title: scene title. voiceover: the trailer narrator line ('In a world where...'), may weave in real chat lines. mood: the beat's mood.",
  props: z.object({
    timecode: z.string(),
    title: z.string(),
    voiceover: z.string(),
    mood: z.enum(MOODS),
  }),
  component: ({ props }) => (
    <li className={`scene scene--${props.mood}`}>
      <div className="scene__time">{props.timecode}</div>
      <div className="scene__frame">
        <div className="scene__head">
          <h4>{props.title}</h4>
          <span className="scene__mood">{props.mood}</span>
        </div>
        <p className="scene__vo">
          <span className="scene__vo-label">V.O.</span> {props.voiceover}
        </p>
      </div>
    </li>
  ),
});

export const TrailerTimeline = defineComponent({
  name: "TrailerTimeline",
  description: "The trailer: 4 to 6 Scene beats in order, building to a climax. heading optional.",
  props: z.object({
    scenes: z.array(Scene.ref),
    heading: z.string().optional(),
  }),
  component: ({ props, renderNode }) => (
    <section className="trailer">
      <h2 className="section-title">
        <span className="section-title__kicker">OFFICIAL TRAILER</span>
        {props.heading || "Coming Attractions"}
      </h2>
      <ol className="trailer__track">{renderNode(props.scenes)}</ol>
    </section>
  ),
});

// ─── Reviews ───────────────────────────────────────────────────────────────
export const Review = defineComponent({
  name: "Review",
  description:
    "A fake critic pull-quote. critic: invented critic name. outlet: invented outlet (puns welcome). quote: short, hype, funny. stars: 0-5 (halves ok).",
  props: z.object({
    critic: z.string(),
    outlet: z.string(),
    quote: z.string(),
    stars: z.number(),
  }),
  component: ({ props }) => {
    const s = clamp(props.stars, 0, 5);
    return (
      <figure className="review">
        <div className="review__stars" aria-label={`${s} out of 5 stars`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={s >= i + 1 ? "on" : s >= i + 0.5 ? "half" : ""}>★</span>
          ))}
        </div>
        <blockquote>“{props.quote}”</blockquote>
        <figcaption>
          — {props.critic}, <em>{props.outlet}</em>
        </figcaption>
      </figure>
    );
  },
});

export const Reviews = defineComponent({
  name: "Reviews",
  description: "Critics strip: 3 or 4 Review quotes. boxOffice: optional fake box office line ('$4.2B opening weekend').",
  props: z.object({
    reviews: z.array(Review.ref),
    boxOffice: z.string().optional(),
  }),
  component: ({ props, renderNode }) => (
    <section className="reviews">
      <h2 className="section-title">
        <span className="section-title__kicker">THE CRITICS ARE TYPING…</span>
        What People Are Saying
      </h2>
      <div className="reviews__strip">{renderNode(props.reviews)}</div>
      {props.boxOffice ? <p className="reviews__box">🎟 {props.boxOffice}</p> : null}
    </section>
  ),
});

// ─── Recut ─────────────────────────────────────────────────────────────────
export const RecutButton = defineComponent({
  name: "RecutButton",
  description:
    "A button that asks you to regenerate the WHOLE film in another genre. label: e.g. 'Recut as Horror'. emoji: one emoji. action: ALWAYS @ToAssistant(\"Recut this film as a <genre> ...\").",
  props: z.object({
    label: z.string(),
    emoji: z.string().optional(),
    action: action().optional(),
  }),
  component: ({ props }) => {
    const trigger = useTriggerAction();
    const streaming = useIsStreaming();
    return (
      <button
        type="button"
        className="recut"
        disabled={streaming}
        onClick={() => trigger(props.label, undefined, props.action)}
      >
        <span className="recut__emoji">{props.emoji || "🎬"}</span>
        <span>{props.label}</span>
      </button>
    );
  },
});

export const RecutBar = defineComponent({
  name: "RecutBar",
  description: "The director's-cut panel holding 5-7 RecutButton genre swaps. heading optional.",
  props: z.object({
    buttons: z.array(RecutButton.ref),
    heading: z.string().optional(),
  }),
  component: ({ props, renderNode }) => (
    <section className="recutbar">
      <h2 className="section-title">
        <span className="section-title__kicker">DIRECTOR'S CUT</span>
        {props.heading || "Recut this film"}
      </h2>
      <div className="recutbar__buttons">{renderNode(props.buttons)}</div>
    </section>
  ),
});

// ─── Root ──────────────────────────────────────────────────────────────────
const Pending = ({ label }) => (
  <div className="pending">
    <span className="pending__reel" />
    {label}
  </div>
);

export const Film = defineComponent({
  name: "Film",
  description:
    "ROOT. The whole blockbuster page made from a group chat, in this order: poster, cast (one CastCard per participant), trailer, reviews, recuts.",
  props: z.object({
    poster: MoviePoster.ref.optional(),
    cast: z.array(CastCard.ref).optional(),
    trailer: TrailerTimeline.ref.optional(),
    reviews: Reviews.ref.optional(),
    recuts: RecutBar.ref.optional(),
  }),
  component: ({ props, renderNode }) => {
    const streaming = useIsStreaming();
    const castList = props.cast?.filter(Boolean) ?? [];
    return (
      <div className="film">
        {props.poster ? renderNode(props.poster) : <Pending label="Developing the poster…" />}
        {castList.length ? (
          <section className="castlist">
            <h2 className="section-title">
              <span className="section-title__kicker">STARRING</span>
              The Cast
            </h2>
            <div className="castlist__grid">{renderNode(castList)}</div>
          </section>
        ) : streaming ? (
          <Pending label="Casting call in progress…" />
        ) : null}
        {props.trailer ? renderNode(props.trailer) : streaming ? <Pending label="Cutting the trailer…" /> : null}
        {props.reviews ? renderNode(props.reviews) : streaming ? <Pending label="Critics are typing…" /> : null}
        {props.recuts ? renderNode(props.recuts) : null}
      </div>
    );
  },
});

export { promptOptions };

export const library = createLibrary({
  root: "Film",
  components: [Film, MoviePoster, CastCard, TrailerTimeline, Scene, Reviews, Review, RecutBar, RecutButton],
  componentGroups: [
    { name: "Film", components: ["Film", "MoviePoster"] },
    { name: "Cast", components: ["CastCard"] },
    { name: "Trailer", components: ["TrailerTimeline", "Scene"] },
    { name: "Critics", components: ["Reviews", "Review"] },
    { name: "Director's cut", components: ["RecutBar", "RecutButton"], notes: ["- Every RecutButton must carry an @ToAssistant(...) action."] },
  ],
});

export default library;
