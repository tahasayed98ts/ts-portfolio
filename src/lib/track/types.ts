/**
 * What the visit tracker sends to /api/track. Shared by the browser and the server.
 *
 * Visitors who allow recording send "visit" batches: their actions, with details of the device that
 * the browser knows (the server adds the IP address, location and the parsed user agent). Visitors
 * who don't are counted once, anonymously: an "anon" ping with no identifiers at all.
 */

export type ClickKind = "project" | "whatsapp" | "email" | "linkedin" | "github" | "resume" | "nav" | "link";

export type TrackEvent =
  /** The page the visit started on. */
  | { type: "page"; name: string; ago: number }
  /** A section reached for the first time in this visit (its id, such as "projects"). */
  | { type: "section"; name: string; ago: number }
  /** A scroll depth reached for the first time: 25, 50, 75 or 100 (%). */
  | { type: "scroll"; name: string; ago: number }
  /** A link clicked. */
  | { type: "click"; name: ClickKind; label: string; href: string; section?: string; ago: number }
  /** A question asked to YuSi and his answer. */
  | { type: "chat"; question: string; answer: string; via: "ai" | "quick"; ago: number };

export type VisitMeta = {
  /** The address the visit started at, path and query. */
  landing: string;
  referrer: string;
  screen: string;
  viewport: string;
  language: string;
  timeZone: string;
  /** From client hints, where the browser shares them (Chromium). */
  model?: string;
  platformVersion?: string;
};

export type VisitBatch = {
  kind: "visit";
  visit: string;
  visitor: string;
  meta: VisitMeta;
  /** Seconds the page has been visible during this visit, so far. */
  active: number;
  /** The furthest the visitor has scrolled, in %. */
  scroll: number;
  events: TrackEvent[];
};

export type AnonPing = {
  kind: "anon";
  landing: string;
  referrer: string;
};

export type TrackPayload = VisitBatch | AnonPing;

/** The cookie set on Taha's own browsers: nothing is recorded or counted for them. */
export const ownerCookie = "ts_owner";

export const trackLimits = {
  eventsPerBatch: 60,
  question: 600,
  answer: 2_000,
  label: 120,
  href: 300,
} as const;
