import "server-only";
import { Pool, type QueryResultRow } from "pg";

/**
 * The visit database: Neon Postgres, connected from the Vercel project (DATABASE_URL).
 * The tables are created on first use, so a new database needs no setup.
 */

let pool: Pool | undefined;
let ready: Promise<void> | undefined;

export const hasDatabase = () => Boolean(process.env.DATABASE_URL);

/** Records are deleted after this many days (RETENTION_DAYS, 180 by default). */
export const retentionDays = () => {
  const days = Number(process.env.RETENTION_DAYS);
  return Number.isFinite(days) && days >= 1 ? Math.floor(days) : 180;
};

/** Days in the dashboard and in the anonymous counts are Taha's days (DASHBOARD_TZ). */
export const dashboardTimeZone = () => process.env.DASHBOARD_TZ || "Africa/Cairo";

function getPool() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    pool = new Pool({
      connectionString: url,
      // Neon needs TLS; a local test database doesn't have it.
      ssl: local ? undefined : { rejectUnauthorized: true },
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on("error", (error) => console.error("track: database connection error", error));
  }
  return pool;
}

const schema = /* sql */ `
  create table if not exists visits (
    id text primary key,
    visitor_id text not null,
    started_at timestamptz not null default now(),
    last_seen_at timestamptz not null default now(),
    active_seconds integer not null default 0,
    max_scroll integer not null default 0,
    is_returning boolean not null default false,
    ip text,
    city text,
    region text,
    country text,
    device_type text,
    device_model text,
    os text,
    os_version text,
    browser text,
    browser_version text,
    screen text,
    viewport text,
    language text,
    time_zone text,
    referrer text,
    source text,
    landing text,
    user_agent text
  );
  create index if not exists visits_started_idx on visits (started_at desc);
  create index if not exists visits_visitor_idx on visits (visitor_id, started_at);

  create table if not exists events (
    id bigserial primary key,
    visit_id text not null references visits (id) on delete cascade,
    at timestamptz not null,
    type text not null,
    name text,
    data jsonb
  );
  create index if not exists events_visit_idx on events (visit_id, at);
  create index if not exists events_type_idx on events (type, at);

  create table if not exists anonymous_visits (
    day date not null,
    country text not null,
    device_type text not null,
    source text not null,
    visits integer not null default 0,
    primary key (day, country, device_type, source)
  );
`;

async function migrate() {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    // Two cold starts at once would otherwise race to create the same tables.
    await client.query("select pg_advisory_xact_lock(7402913)");
    await client.query(schema);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function ensureSchema() {
  ready ??= migrate().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function sql<T extends QueryResultRow = QueryResultRow>(text: string, values: unknown[] = []) {
  await ensureSchema();
  const result = await getPool().query<T>(text, values);
  return result.rows;
}

let lastCleanup = 0;

/** Deletes records past the retention period; runs at most every 6 hours per server instance. */
export async function cleanup(force = false) {
  const now = Date.now();
  if (!force && now - lastCleanup < 6 * 3600_000) return;
  lastCleanup = now;
  const days = retentionDays();
  await sql("delete from visits where last_seen_at < now() - make_interval(days => $1)", [days]);
  await sql("delete from anonymous_visits where day < (now() at time zone $2)::date - $1::int", [
    days,
    dashboardTimeZone(),
  ]);
}
