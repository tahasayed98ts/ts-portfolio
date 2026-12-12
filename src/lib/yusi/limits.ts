/**
 * Keeps one visitor (or a script) from using up the free Gemini quota for everyone else. Counts live
 * in this server's memory, so they reset on a restart and each server instance keeps its own: a
 * best-effort guard, not a hard limit. Over the limit, YuSi answers from his pre-written replies.
 */

const perVisitor = { max: 15, windowMs: 10 * 60_000 };
const perDay = Number(process.env.YUSI_DAILY_LIMIT) || 400;

const visitors = new Map<string, number[]>();
let day = "";
let usedToday = 0;

export function allowRequest(visitor: string, now = Date.now()) {
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    usedToday = 0;
  }
  if (usedToday >= perDay) return false;

  const recent = (visitors.get(visitor) ?? []).filter((t) => now - t < perVisitor.windowMs);
  if (recent.length >= perVisitor.max) {
    visitors.set(visitor, recent);
    return false;
  }
  recent.push(now);
  visitors.set(visitor, recent);
  usedToday += 1;

  // Forget visitors who have gone quiet so the map can't grow without bound.
  if (visitors.size > 5_000) {
    for (const [key, times] of visitors) {
      if (now - times[times.length - 1] >= perVisitor.windowMs) visitors.delete(key);
    }
  }
  return true;
}

/** The visitor's address as the proxy in front of the app reports it. */
export function visitorKey(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || "unknown";
}
