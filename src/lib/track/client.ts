/**
 * The visit tracker, in the browser.
 *
 * Nothing is recorded until the visitor answers the consent prompt:
 * - "yes": the visit is recorded in full (sections reached, scroll depth, links clicked, YuSi chats),
 *   in batches to /api/track, which adds the IP address, location and device.
 * - "no", or no answer: the visit is only counted, once, as it ends, with no identifiers.
 * Taha's own browsers (ts_owner cookie, set by the dashboard) and automated browsers send nothing.
 */
import { ownerCookie, trackLimits, type ClickKind, type TrackEvent, type VisitMeta } from "./types";

export type Consent = "yes" | "no" | null;

const consentKey = "ts:consent";
const visitorKey = "ts:visitor";
const visitKey = "ts:visit";
/** A visit ends after 30 minutes without activity; the next action starts a new one. */
const visitTimeout = 30 * 60_000;
const flushEvery = 10_000;

/* ── Consent ──────────────────────────────────────────────────────────────── */

const listeners = new Set<() => void>();

function read(area: "localStorage" | "sessionStorage", key: string) {
  try {
    return window[area].getItem(key);
  } catch {
    return null;
  }
}
function write(area: "localStorage" | "sessionStorage", key: string, value: string | null) {
  try {
    if (value === null) window[area].removeItem(key);
    else window[area].setItem(key, value);
  } catch {
    // Storage blocked: the choice lasts for this page only.
  }
}

let memoryConsent: Consent = null;

export function getConsent(): Consent {
  const saved = read("localStorage", consentKey);
  return saved === "yes" || saved === "no" ? saved : memoryConsent;
}

export function setConsent(value: Consent) {
  memoryConsent = value;
  write("localStorage", consentKey, value);
  if (value !== "yes") {
    // Withdrawn: forget who this browser is.
    write("localStorage", visitorKey, null);
    write("sessionStorage", visitKey, null);
  }
  for (const listener of listeners) listener();
}

export function subscribeConsent(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => event.key === consentKey && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const isOwnerBrowser = () =>
  typeof document !== "undefined" && new RegExp(`(?:^|;\\s*)${ownerCookie}=1`).test(document.cookie);

const isAutomated = () => typeof navigator !== "undefined" && navigator.webdriver === true;

/* ── State ────────────────────────────────────────────────────────────────── */

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type NewEvent = DistributiveOmit<TrackEvent, "ago">;
type QueuedEvent = NewEvent & { at: number };

type VisitState = {
  id: string;
  last: number;
  sections: string[];
  depths: number[];
  active: number;
  scroll: number;
};

let started = false;
let recording = false;
let anonSent = false;
/** Set once part of this page's visit was recorded, so it isn't counted again anonymously. */
let recordedHere = false;
let visitor = "";
let visit: VisitState | null = null;
let meta: VisitMeta | null = null;
let queue: QueuedEvent[] = [];
let sentActive = 0;
let visibleSince = 0;
let timer = 0;
let cleanups: (() => void)[] = [];
let lastStamp = 0;

/** Now, but always after the previous event, so events that happen together keep their order. */
const stamp = () => (lastStamp = Math.max(Date.now(), lastStamp + 1));

const newId = () => {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  }
};

function loadVisit(): VisitState {
  const now = Date.now();
  try {
    const saved = JSON.parse(read("sessionStorage", visitKey) ?? "null") as VisitState | null;
    if (saved && typeof saved.id === "string" && now - saved.last < visitTimeout) return saved;
  } catch {
    // Unreadable: start a new visit.
  }
  return { id: newId(), last: now, sections: [], depths: [], active: 0, scroll: 0 };
}

function saveVisit() {
  if (visit) write("sessionStorage", visitKey, JSON.stringify(visit));
}

/** Seconds visible so far, including the stretch in progress. */
function activeSeconds() {
  if (!visit) return 0;
  const current = visibleSince ? (Date.now() - visibleSince) / 1000 : 0;
  return Math.round(visit.active + current);
}

/* ── Sending ──────────────────────────────────────────────────────────────── */

function post(body: unknown, beacon: boolean) {
  const json = JSON.stringify(body);
  if (beacon && navigator.sendBeacon?.("/api/track", new Blob([json], { type: "text/plain" }))) return;
  void fetch("/api/track", {
    method: "POST",
    body: json,
    headers: { "Content-Type": "text/plain" },
    keepalive: json.length < 60_000,
    credentials: "same-origin",
  }).catch(() => {});
}

function flush(beacon = false) {
  if (!recording || !visit || !meta) return;
  const active = activeSeconds();
  if (!queue.length && active - sentActive < 15 && !beacon) return;
  if (!queue.length && active === sentActive) return;
  const now = Date.now();
  const events = queue.splice(0, trackLimits.eventsPerBatch).map(({ at, ...event }) => ({ ...event, ago: Math.max(0, now - at) }));
  sentActive = active;
  post({ kind: "visit", visit: visit.id, visitor, meta, active, scroll: visit.scroll, events }, beacon);
  if (queue.length) flush(beacon);
}

function sendAnonymous() {
  if (anonSent || recording || recordedHere || isOwnerBrowser()) return;
  anonSent = true;
  post({ kind: "anon", landing: location.pathname + location.search, referrer: document.referrer }, true);
}

/** Records an action in the current visit; does nothing unless the visitor allowed recording. */
export function track(event: NewEvent) {
  if (!recording || !visit) return;
  queue.push({ ...event, at: stamp() });
  touch();
}

function touch() {
  if (!visit) return;
  const now = Date.now();
  if (now - visit.last > visitTimeout) {
    // Back after a long break: that's a new visit.
    flush(true);
    visit = { id: newId(), last: now, sections: [], depths: [], active: 0, scroll: 0 };
    sentActive = 0;
    queue.unshift({ type: "page", name: location.pathname, at: stamp() });
  }
  visit.last = now;
  saveVisit();
}

/* ── Watching the page ────────────────────────────────────────────────────── */

function readMeta(): VisitMeta {
  return {
    landing: location.pathname + location.search,
    referrer: document.referrer,
    screen: `${screen.width}×${screen.height}`,
    viewport: `${innerWidth}×${innerHeight}`,
    language: navigator.language,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "",
  };
}

type UAData = { getHighEntropyValues?: (hints: string[]) => Promise<{ model?: string; platformVersion?: string }> };

async function addClientHints() {
  const data = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;
  if (!data?.getHighEntropyValues || !meta) return;
  try {
    const hints = await data.getHighEntropyValues(["model", "platformVersion"]);
    if (meta) {
      meta.model = hints.model || undefined;
      meta.platformVersion = hints.platformVersion || undefined;
    }
  } catch {
    // Not shared: the server goes by the user agent.
  }
}

function sectionOf(element: Element | null) {
  return element?.closest("section[id]")?.id ?? (element?.closest("footer") ? "footer" : undefined);
}

function classify(link: HTMLAnchorElement): { kind: ClickKind; label: string } {
  const href = link.getAttribute("href") ?? "";
  const raw = (link.getAttribute("aria-label") || link.textContent || "").replace(/\s+/g, " ").replace(" (opens in a new tab)", "").trim();
  // Some links wrap a whole card (the phone's notifications): keep the start.
  const text = raw.length > 48 ? `${raw.slice(0, 45).trim()}…` : raw;
  const project = link.closest('[data-yusi^="project:"]')?.getAttribute("data-yusi")?.slice(8);
  if (project) return { kind: "project", label: project };
  if (/wa\.me|whatsapp/i.test(href)) return { kind: "whatsapp", label: text || "WhatsApp" };
  if (href.startsWith("mailto:")) return { kind: "email", label: text || "Email" };
  if (/linkedin\.com/i.test(href)) return { kind: "linkedin", label: text || "LinkedIn" };
  if (/github\.com/i.test(href)) return { kind: "github", label: text || "GitHub" };
  if (/r[ée]sum[ée]|\bcv\b/i.test(text) || /resume|\bcv\b/i.test(href)) return { kind: "resume", label: text || "Résumé" };
  // The footer's Projects column links the same live sites as the bento.
  if (link.closest('nav[aria-label="Projects"]')) return { kind: "project", label: text };
  if (href.startsWith("#")) return { kind: "nav", label: text || href };
  return { kind: "link", label: text || href };
}

function watch() {
  // Sections reached: the first time one crosses the middle of the screen.
  const sections = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = (entry.target as HTMLElement).id;
        if (!entry.isIntersecting || !visit || visit.sections.includes(id)) continue;
        visit.sections.push(id);
        track({ type: "section", name: id });
      }
    },
    { rootMargin: "-45% 0px -45% 0px" },
  );
  for (const section of document.querySelectorAll("section[id]")) sections.observe(section);
  cleanups.push(() => sections.disconnect());

  let frame = 0;
  const onScroll = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!visit) return;
      const height = document.documentElement.scrollHeight;
      const depth = Math.min(100, Math.round(((scrollY + innerHeight) / Math.max(height, 1)) * 100));
      if (depth <= visit.scroll) return;
      visit.scroll = depth;
      for (const mark of [25, 50, 75, 100]) {
        if (depth >= mark && !visit.depths.includes(mark)) {
          visit.depths.push(mark);
          track({ type: "scroll", name: String(mark) });
        }
      }
      saveVisit();
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  cleanups.push(() => removeEventListener("scroll", onScroll));

  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link) return;
    const { kind, label } = classify(link);
    track({
      type: "click",
      name: kind,
      label: label.slice(0, trackLimits.label),
      href: (link.getAttribute("href") ?? "").slice(0, trackLimits.href),
      section: sectionOf(link),
    });
    // A link that leaves the site may end the page: send now rather than wait.
    if (kind !== "nav") flush(true);
  };
  document.addEventListener("click", onClick, { capture: true });
  // Middle-click opens links in a new tab without a click event.
  const onAux = (event: MouseEvent) => event.button === 1 && onClick(event);
  document.addEventListener("auxclick", onAux, { capture: true });
  cleanups.push(() => {
    document.removeEventListener("click", onClick, { capture: true });
    document.removeEventListener("auxclick", onAux, { capture: true });
  });

  timer = window.setInterval(() => flush(), flushEvery);
  cleanups.push(() => window.clearInterval(timer));
}

function beginRecording() {
  if (recording) return;
  recording = true;
  recordedHere = true;
  visitor = read("localStorage", visitorKey) ?? "";
  if (!visitor) {
    visitor = newId();
    write("localStorage", visitorKey, visitor);
  }
  const isNew = (() => {
    const saved = read("sessionStorage", visitKey);
    visit = loadVisit();
    return !saved || JSON.parse(saved)?.id !== visit.id;
  })();
  meta = readMeta();
  sentActive = 0;
  visibleSince = document.visibilityState === "visible" ? Date.now() : 0;
  queue = [];
  if (isNew) queue.push({ type: "page", name: location.pathname, at: stamp() });
  saveVisit();
  watch();
  // The first batch waits a moment for the client hints, then goes.
  void addClientHints().finally(() => flush());
}

function stopRecording() {
  if (!recording) return;
  recording = false;
  queue = [];
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
  visit = null;
}

/** Starts the tracker once per page load. */
export function startTracking() {
  if (started || isAutomated() || isOwnerBrowser()) return;
  started = true;

  const onVisibility = () => {
    if (document.visibilityState === "hidden") {
      if (visit && visibleSince) {
        visit.active += (Date.now() - visibleSince) / 1000;
        visibleSince = 0;
        saveVisit();
      }
      if (recording) flush(true);
      else sendAnonymous();
    } else if (recording && visit) {
      visibleSince = Date.now();
      touch();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("pagehide", () => (recording ? flush(true) : sendAnonymous()));

  const apply = () => {
    if (getConsent() === "yes") beginRecording();
    else stopRecording();
  };
  listeners.add(apply);
  apply();
}
