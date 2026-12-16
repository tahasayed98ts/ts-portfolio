import { cleanup, dashboardTimeZone, hasDatabase, sql } from "@/lib/track/db";
import { isBot, parseUserAgent, visitSource } from "@/lib/track/device";
import { ownerCookie, trackLimits, type AnonPing, type TrackEvent, type VisitBatch, type VisitMeta } from "@/lib/track/types";

/**
 * Receives the visit tracker's batches (see src/lib/track/client.ts) and stores them.
 *
 * The browser sends what it did and what it knows about the screen; this adds the IP address,
 * the location from Vercel's headers and the parsed user agent. Bots and Taha's own browsers
 * (ts_owner cookie) are dropped. Always answers 204, so the page never waits or retries.
 */

const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/* A few requests a second per address is plenty for one person on one page. */
const recent = new Map<string, { start: number; count: number }>();
function allow(key: string) {
  const now = Date.now();
  const entry = recent.get(key);
  if (!entry || now - entry.start > 60_000) {
    if (recent.size > 5_000) recent.clear();
    recent.set(key, { start: now, count: 1 });
    return true;
  }
  return ++entry.count <= 40;
}

export async function POST(request: Request) {
  if (!hasDatabase()) return done();
  const headers = request.headers;
  const ua = headers.get("user-agent") ?? "";
  if (isBot(ua)) return done();
  if (new RegExp(`(?:^|;\\s*)${ownerCookie}=1`).test(headers.get("cookie") ?? "")) return done();

  const ip = clientIp(headers);
  if (!allow(ip ?? "unknown")) return done();

  // sendBeacon posts text/plain, so the body is read as text either way.
  const text = await request.text().catch(() => "");
  if (!text || text.length > 64_000) return done();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return done();
  }

  try {
    const ownHost = new URL(request.url).hostname;
    if (isRecord(body) && body.kind === "anon") await saveAnonymous(body as AnonPing, headers, ua, ownHost);
    else if (isRecord(body) && body.kind === "visit") {
      const batch = parseBatch(body);
      if (batch) await saveVisit(batch, headers, ua, ip, ownHost);
    }
    await cleanup();
  } catch (error) {
    console.error("track: could not save", error);
  }
  return done();
}

async function saveAnonymous(ping: AnonPing, headers: Headers, ua: string, ownHost: string) {
  const device = parseUserAgent(ua);
  const source = visitSource(str(ping.landing, 300), str(ping.referrer, 300), ua, ownHost);
  await sql(
    `insert into anonymous_visits (day, country, device_type, source, visits)
     values ((now() at time zone $1)::date, $2, $3, $4, 1)
     on conflict (day, country, device_type, source) do update set visits = anonymous_visits.visits + 1`,
    [dashboardTimeZone(), headers.get("x-vercel-ip-country") ?? "??", device.type, source],
  );
}

async function saveVisit(batch: VisitBatch, headers: Headers, ua: string, ip: string | null, ownHost: string) {
  const { meta } = batch;
  const device = parseUserAgent(ua, { model: meta.model, platformVersion: meta.platformVersion });
  const geo = (name: string) => {
    const value = headers.get(name);
    if (!value) return null;
    try {
      return decodeURIComponent(value).slice(0, 80);
    } catch {
      return value.slice(0, 80);
    }
  };

  await sql(
    `insert into visits (
       id, visitor_id, is_returning, ip, city, region, country, device_type, device_model, os, os_version,
       browser, browser_version, screen, viewport, language, time_zone, referrer, source, landing, user_agent,
       active_seconds, max_scroll
     ) values (
       $1, $2, exists (select 1 from visits where visitor_id = $2 and id <> $1), $3, $4, $5, $6, $7, $8, $9, $10,
       $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
     )
     on conflict (id) do update set
       last_seen_at = now(),
       active_seconds = greatest(visits.active_seconds, excluded.active_seconds),
       max_scroll = greatest(visits.max_scroll, excluded.max_scroll),
       viewport = excluded.viewport
     where visits.visitor_id = excluded.visitor_id`,
    [
      batch.visit,
      batch.visitor,
      ip,
      geo("x-vercel-ip-city"),
      geo("x-vercel-ip-country-region"),
      geo("x-vercel-ip-country"),
      device.type,
      device.model ?? null,
      device.os,
      device.osVersion ?? null,
      device.browser,
      device.browserVersion ?? null,
      meta.screen,
      meta.viewport,
      meta.language,
      meta.timeZone,
      meta.referrer || null,
      visitSource(meta.landing, meta.referrer, ua, ownHost),
      meta.landing,
      ua.slice(0, 400),
      batch.active,
      batch.scroll,
    ],
  );

  if (!batch.events.length) return;
  const now = Date.now();
  const values: unknown[] = [batch.visit];
  const rows = batch.events.map((event) => {
    const { type, ago, ...rest } = event;
    const name = "name" in rest ? rest.name : null;
    const data = type === "click" || type === "chat" ? JSON.stringify(dataOf(event)) : null;
    values.push(new Date(now - ago).toISOString(), type, name, data);
    const i = values.length;
    return `($1, $${i - 3}::timestamptz, $${i - 2}::text, $${i - 1}::text, $${i}::jsonb)`;
  });
  // Only into a visit that belongs to this visitor (the insert above skips someone else's).
  await sql(
    `insert into events (visit_id, at, type, name, data)
     select v.* from (values ${rows.join(", ")}) as v (visit_id, at, type, name, data)
     where exists (select 1 from visits where id = $1 and visitor_id = $${values.length + 1})`,
    [...values, batch.visitor],
  );
}

function dataOf(event: TrackEvent) {
  if (event.type === "click") return { label: event.label, href: event.href, section: event.section };
  if (event.type === "chat") return { question: event.question, answer: event.answer, via: event.via };
  return null;
}

/* ── Checking what the browser sent ─────────────────────────────────────────── */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const str = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");
const num = (value: unknown, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : min;
const id = (value: unknown) => (typeof value === "string" && /^[\w-]{8,64}$/.test(value) ? value : null);

const sectionIds = /^[a-z][\w-]{0,40}$/;
const clickKinds = new Set(["project", "whatsapp", "email", "linkedin", "github", "resume", "nav", "link"]);

function parseBatch(body: Record<string, unknown>): VisitBatch | null {
  const visit = id(body.visit);
  const visitor = id(body.visitor);
  if (!visit || !visitor || !isRecord(body.meta)) return null;
  const m = body.meta;
  const meta: VisitMeta = {
    landing: str(m.landing, 300) || "/",
    referrer: str(m.referrer, 300),
    screen: str(m.screen, 20),
    viewport: str(m.viewport, 20),
    language: str(m.language, 35),
    timeZone: str(m.timeZone, 64),
    model: str(m.model, 60) || undefined,
    platformVersion: str(m.platformVersion, 20) || undefined,
  };

  const events: TrackEvent[] = [];
  const list = Array.isArray(body.events) ? body.events.slice(0, trackLimits.eventsPerBatch) : [];
  for (const raw of list) {
    if (!isRecord(raw)) continue;
    const ago = num(raw.ago, 0, 6 * 3600_000);
    const name = str(raw.name, 300);
    switch (raw.type) {
      case "page":
        events.push({ type: "page", name: name || "/", ago });
        break;
      case "section":
        if (sectionIds.test(name)) events.push({ type: "section", name, ago });
        break;
      case "scroll":
        if (["25", "50", "75", "100"].includes(name)) events.push({ type: "scroll", name, ago });
        break;
      case "click":
        if (clickKinds.has(name))
          events.push({
            type: "click",
            name: name as never,
            label: str(raw.label, trackLimits.label),
            href: str(raw.href, trackLimits.href),
            section: str(raw.section, 40) || undefined,
            ago,
          });
        break;
      case "chat": {
        const question = str(raw.question, trackLimits.question);
        if (question)
          events.push({
            type: "chat",
            question,
            answer: str(raw.answer, trackLimits.answer),
            via: raw.via === "ai" ? "ai" : "quick",
            ago,
          });
        break;
      }
    }
  }

  return {
    kind: "visit",
    visit,
    visitor,
    meta,
    active: num(body.active, 0, 24 * 3600),
    scroll: num(body.scroll, 0, 100),
    events,
  };
}

function clientIp(headers: Headers) {
  // Vercel sets x-real-ip to the visitor's address; x-forwarded-for is the fallback elsewhere.
  const ip = headers.get("x-real-ip") || headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return ip ? ip.slice(0, 45) : null;
}
