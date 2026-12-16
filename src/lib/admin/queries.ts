import "server-only";
import { cleanup, dashboardTimeZone, sql } from "@/lib/track/db";

/** What the dashboard reads. Every query takes a period of whole days ending today (Taha's time zone). */

export type Count = { key: string; count: number };

export type Overview = {
  days: { day: string; recorded: number; anonymous: number }[];
  totals: {
    recorded: number;
    anonymous: number;
    visitors: number;
    returning: number;
    medianSeconds: number;
    chats: number;
    contactClicks: number;
  };
  countries: Count[];
  devices: Count[];
  sources: Count[];
  systems: Count[];
  browsers: Count[];
  projects: Count[];
  contacts: Count[];
  sections: Count[];
};

export type VisitRow = {
  id: string;
  visitor_id: string;
  started_at: Date;
  last_seen_at: Date;
  active_seconds: number;
  max_scroll: number;
  is_returning: boolean;
  ip: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  device_type: string | null;
  device_model: string | null;
  os: string | null;
  os_version: string | null;
  browser: string | null;
  browser_version: string | null;
  screen: string | null;
  viewport: string | null;
  language: string | null;
  time_zone: string | null;
  referrer: string | null;
  source: string | null;
  landing: string | null;
  user_agent: string | null;
  clicks: number;
  chats: number;
  visits_before: number;
};

export type EventRow = {
  id: string;
  at: Date;
  type: "page" | "section" | "scroll" | "click" | "chat";
  name: string | null;
  data: { label?: string; href?: string; section?: string; question?: string; answer?: string; via?: string } | null;
};

const asCounts = (rows: { key: string | null; count: string | number }[]): Count[] =>
  rows.map((row) => ({ key: row.key ?? "Unknown", count: Number(row.count) }));

export async function getOverview(days: number): Promise<Overview> {
  await cleanup().catch((error) => console.error("track: cleanup failed", error));
  const tz = dashboardTimeZone();
  // Visits that started on or after the first day of the period, in Taha's time zone.
  const since = `(date_trunc('day', now() at time zone $1) - make_interval(days => $2 - 1)) at time zone $1`;
  const recorded = `visits where started_at >= ${since}`;
  const anonymous = `anonymous_visits where day >= (now() at time zone $1)::date - ($2::int - 1)`;
  const p = [tz, days];

  const [perDay, anonPerDay, totals, countries, devices, sources, systems, browsers, projects, contacts, sections] =
    await Promise.all([
      sql<{ day: string; count: string }>(
        `select to_char(started_at at time zone $1, 'YYYY-MM-DD') as day, count(*) as count from ${recorded} group by 1`,
        p,
      ),
      sql<{ day: string; count: string }>(
        `select to_char(day, 'YYYY-MM-DD') as day, sum(visits) as count from ${anonymous} group by 1`,
        p,
      ),
      sql<{
        recorded: string;
        visitors: string;
        returning_count: string;
        median: string | null;
        anonymous: string;
        chats: string;
        contacts: string;
      }>(
        `select
           (select count(*) from ${recorded}) as recorded,
           (select count(distinct visitor_id) from ${recorded}) as visitors,
           (select count(*) from ${recorded} and is_returning) as returning_count,
           (select percentile_cont(0.5) within group (order by active_seconds) from ${recorded}) as median,
           (select coalesce(sum(visits), 0) from ${anonymous}) as anonymous,
           (select count(*) from events e join visits v on v.id = e.visit_id
              where v.started_at >= ${since} and e.type = 'chat') as chats,
           (select count(*) from events e join visits v on v.id = e.visit_id
              where v.started_at >= ${since} and e.type = 'click'
                and e.name in ('whatsapp', 'email', 'linkedin', 'github', 'resume')) as contacts`,
        p,
      ),
      // Countries, devices and sources include the anonymous counts.
      sql<{ key: string; count: string }>(
        `select key, sum(count) as count from (
           select coalesce(country, '??') as key, count(*) as count from ${recorded} group by 1
           union all select country, sum(visits) from ${anonymous} group by 1
         ) t group by key order by count desc, key limit 12`,
        p,
      ),
      sql<{ key: string; count: string }>(
        `select key, sum(count) as count from (
           select device_type as key, count(*) as count from ${recorded} group by 1
           union all select device_type, sum(visits) from ${anonymous} group by 1
         ) t group by key order by count desc`,
        p,
      ),
      sql<{ key: string; count: string }>(
        `select key, sum(count) as count from (
           select source as key, count(*) as count from ${recorded} group by 1
           union all select source, sum(visits) from ${anonymous} group by 1
         ) t group by key order by count desc, key limit 10`,
        p,
      ),
      sql<{ key: string; count: string }>(`select os as key, count(*) from ${recorded} group by 1 order by 2 desc limit 8`, p),
      sql<{ key: string; count: string }>(`select browser as key, count(*) from ${recorded} group by 1 order by 2 desc limit 8`, p),
      sql<{ key: string; count: string }>(
        `select e.data->>'label' as key, count(*) as count from events e join visits v on v.id = e.visit_id
         where v.started_at >= ${since} and e.type = 'click' and e.name = 'project' group by 1 order by 2 desc limit 10`,
        p,
      ),
      sql<{ key: string; count: string }>(
        `select e.name as key, count(*) as count from events e join visits v on v.id = e.visit_id
         where v.started_at >= ${since} and e.type = 'click'
           and e.name in ('whatsapp', 'email', 'linkedin', 'github', 'resume') group by 1 order by 2 desc`,
        p,
      ),
      sql<{ key: string; count: string }>(
        `select e.name as key, count(distinct e.visit_id) as count from events e join visits v on v.id = e.visit_id
         where v.started_at >= ${since} and e.type = 'section' group by 1`,
        p,
      ),
    ]);

  // Every day of the period, empty ones included, oldest first.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
  const recordedBy = new Map(perDay.map((row) => [row.day, Number(row.count)]));
  const anonBy = new Map(anonPerDay.map((row) => [row.day, Number(row.count)]));
  const series = Array.from({ length: days }, (_, i) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (days - 1 - i));
    const day = date.toISOString().slice(0, 10);
    return { day, recorded: recordedBy.get(day) ?? 0, anonymous: anonBy.get(day) ?? 0 };
  });

  const t = totals[0];
  return {
    days: series,
    totals: {
      recorded: Number(t.recorded),
      anonymous: Number(t.anonymous),
      visitors: Number(t.visitors),
      returning: Number(t.returning_count),
      medianSeconds: Math.round(Number(t.median ?? 0)),
      chats: Number(t.chats),
      contactClicks: Number(t.contacts),
    },
    countries: asCounts(countries),
    devices: asCounts(devices),
    sources: asCounts(sources),
    systems: asCounts(systems),
    browsers: asCounts(browsers),
    projects: asCounts(projects),
    contacts: asCounts(contacts),
    sections: asCounts(sections),
  };
}

const visitColumns = `
  v.*,
  (select count(*) from events e where e.visit_id = v.id and e.type = 'click' and e.name <> 'nav')::int as clicks,
  (select count(*) from events e where e.visit_id = v.id and e.type = 'chat')::int as chats,
  (select count(*) from visits p where p.visitor_id = v.visitor_id and p.started_at < v.started_at)::int as visits_before`;

export async function getVisits(days: number, page: number, pageSize = 40) {
  const tz = dashboardTimeZone();
  const rows = await sql<VisitRow>(
    `select ${visitColumns} from visits v
     where v.started_at >= (date_trunc('day', now() at time zone $1) - make_interval(days => $2 - 1)) at time zone $1
     order by v.started_at desc limit $3 offset $4`,
    [tz, days, pageSize + 1, page * pageSize],
  );
  return { rows: rows.slice(0, pageSize), more: rows.length > pageSize };
}

export async function getVisit(id: string) {
  const [visit] = await sql<VisitRow>(`select ${visitColumns} from visits v where v.id = $1`, [id]);
  if (!visit) return null;
  const [events, others] = await Promise.all([
    sql<EventRow>(`select id::text, at, type, name, data from events where visit_id = $1 order by at, type <> 'page', id`, [id]),
    sql<{ id: string; started_at: Date; active_seconds: number }>(
      `select id, started_at, active_seconds from visits where visitor_id = $1 and id <> $2 order by started_at desc limit 20`,
      [visit.visitor_id, id],
    ),
  ]);
  return { visit, events, others };
}

/** Chats across all visits, newest first, for reading what people ask YuSi. */
export async function getChats(days: number, limit = 60) {
  const tz = dashboardTimeZone();
  return sql<{ visit_id: string; at: Date; question: string; answer: string; via: string; country: string | null; city: string | null }>(
    `select e.visit_id, e.at, e.data->>'question' as question, e.data->>'answer' as answer, e.data->>'via' as via,
            v.country, v.city
     from events e join visits v on v.id = e.visit_id
     where e.type = 'chat'
       and v.started_at >= (date_trunc('day', now() at time zone $1) - make_interval(days => $2 - 1)) at time zone $1
     order by e.at desc limit $3`,
    [tz, days, limit],
  );
}
