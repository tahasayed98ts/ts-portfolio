import { cookies } from "next/headers";
import { Suspense } from "react";
import { DayChart } from "@/components/admin/day-chart";
import { LoginForm } from "@/components/admin/login-form";
import { BarList, Card, Stat } from "@/components/admin/ui";
import { VisitsTable } from "@/components/admin/visits-table";
import { isAdmin } from "@/lib/admin/auth";
import { contactLabel, countryName, deviceLabel, duration, flag, place, plainReply, sectionLabel, sectionOrder, when } from "@/lib/admin/format";
import { getChats, getOverview, getVisits } from "@/lib/admin/queries";
import { hasDatabase, retentionDays } from "@/lib/track/db";
import { ownerCookie } from "@/lib/track/types";
import { cn } from "@/lib/cn";
import { logout, setOwnerBrowser } from "./actions";

const ranges = [7, 30, 90, 180];
const views = { overview: "Overview", visits: "Visits", chats: "YuSi chats" } as const;
type View = keyof typeof views;

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-300 text-sm text-fg-tertiary">Loading…</p>}>
      <Admin searchParams={searchParams} />
    </Suspense>
  );
}

async function Admin({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  if (!(await isAdmin())) return <LoginForm />;
  if (!hasDatabase()) {
    return <p className="mx-auto max-w-300 text-sm text-fg-secondary">DATABASE_URL isn’t set, so there is nothing to show yet.</p>;
  }

  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const days = ranges.includes(Number(first(params.days))) ? Number(first(params.days)) : 30;
  const view: View = (first(params.view) ?? "") in views ? (first(params.view) as View) : "overview";
  const page = Math.max(0, Math.floor(Number(first(params.page)) || 0));
  const owner = (await cookies()).get(ownerCookie)?.value === "1";
  const href = (changes: Record<string, string | number>) => {
    const query = new URLSearchParams({ view, days: String(days), ...changes } as Record<string, string>);
    if (query.get("view") === "overview") query.delete("view");
    if (query.get("days") === "30") query.delete("days");
    if (query.get("page") === "0") query.delete("page");
    const text = query.toString();
    return `/admin${text ? `?${text}` : ""}`;
  };

  return (
    <div className="mx-auto flex max-w-300 flex-col gap-6">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <h1 className="text-xl font-semibold">Visits</h1>
        <nav aria-label="Views" className="flex gap-1 rounded-full border border-line p-1 text-sm">
          {(Object.keys(views) as View[]).map((key) => (
            <a
              key={key}
              href={href({ view: key, page: 0 })}
              aria-current={key === view ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-1 transition-colors",
                key === view ? "bg-white/12 text-fg" : "text-fg-secondary hover:text-fg",
              )}
            >
              {views[key]}
            </a>
          ))}
        </nav>
        <nav aria-label="Period" className="flex gap-1 rounded-full border border-line p-1 text-sm">
          {ranges.map((range) => (
            <a
              key={range}
              href={href({ days: range, page: 0 })}
              aria-current={range === days ? "true" : undefined}
              className={cn(
                "rounded-full px-3 py-1 tabular-nums transition-colors",
                range === days ? "bg-white/12 text-fg" : "text-fg-secondary hover:text-fg",
              )}
            >
              {range}d
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4 text-xs text-fg-tertiary">
          <form action={setOwnerBrowser} className="flex items-center gap-2">
            <input type="hidden" name="exclude" value={owner ? "0" : "1"} />
            <input type="hidden" name="back" value={href({})} />
            <span>{owner ? "This browser’s visits are left out." : "This browser’s visits are recorded."}</span>
            <button type="submit" className="underline underline-offset-2 hover:text-fg">
              {owner ? "Record them" : "Leave them out"}
            </button>
          </form>
          <form action={logout}>
            <button type="submit" className="rounded-full border border-line px-3 py-1 text-fg-secondary hover:text-fg">
              Sign out
            </button>
          </form>
        </div>
      </header>

      {view === "overview" && <Overview days={days} href={href} />}
      {view === "visits" && <Visits days={days} page={page} href={href} />}
      {view === "chats" && <Chats days={days} />}

      <p className="text-xs text-fg-tertiary">
        Times are in Cairo time. Records older than {retentionDays()} days are deleted automatically. Your own
        visits and bots are left out.
      </p>
    </div>
  );
}

async function Overview({ days, href }: { days: number; href: (changes: Record<string, string | number>) => string }) {
  const [data, latest] = await Promise.all([getOverview(days), getVisits(days, 0, 8)]);
  const { totals } = data;
  const all = totals.recorded + totals.anonymous;
  const sections = sectionOrder.map((id) => ({
    key: id,
    label: sectionLabel[id] ?? id,
    count: data.sections.find((s) => s.key === id)?.count ?? 0,
  }));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Visits" value={all} note={`${totals.recorded} recorded, ${totals.anonymous} counted only`} />
        <Stat label="Agreed to recording" value={all ? `${Math.round((totals.recorded / all) * 100)}%` : "–"} />
        <Stat label="People (recorded)" value={totals.visitors} note={`${totals.returning} returning visits`} />
        <Stat label="Median time on page" value={totals.recorded ? duration(totals.medianSeconds) : "–"} />
        <Stat label="Contact clicks" value={totals.contactClicks} note="WhatsApp, email, LinkedIn, GitHub, résumé" />
        <Stat label="YuSi questions" value={totals.chats} />
      </div>

      <Card title="Visits per day" note={`Last ${days} days`}>
        <DayChart days={data.days} />
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card title="Countries" note="All visits">
          <BarList
            items={data.countries.map((c) => ({
              key: c.key,
              label: (
                <>
                  <span className="mr-1.5">{flag(c.key)}</span>
                  {countryName(c.key)}
                </>
              ),
              count: c.count,
            }))}
          />
        </Card>
        <Card title="Sources" note="All visits">
          <BarList items={data.sources.map((s) => ({ key: s.key, label: s.key, count: s.count }))} />
        </Card>
        <Card title="Devices" note="All visits">
          <BarList
            items={data.devices.map((d) => ({ key: d.key, label: deviceLabel[d.key] ?? d.key, count: d.count }))}
            total={all}
          />
        </Card>
        <Card title="Projects clicked" note="Recorded visits">
          <BarList items={data.projects.map((p) => ({ key: p.key, label: p.key, count: p.count }))} empty="No project clicks yet." />
        </Card>
        <Card title="Contact buttons" note="Recorded visits">
          <BarList
            items={data.contacts.map((c) => ({ key: c.key, label: contactLabel[c.key] ?? c.key, count: c.count }))}
            empty="No contact clicks yet."
          />
        </Card>
        <Card title="Sections reached" note="Share of recorded visits">
          <BarList items={sections} total={totals.recorded} empty="No recorded visits yet." />
        </Card>
        <Card title="Operating systems" note="Recorded visits">
          <BarList items={data.systems.map((s) => ({ key: s.key, label: s.key, count: s.count }))} />
        </Card>
        <Card title="Browsers" note="Recorded visits">
          <BarList items={data.browsers.map((b) => ({ key: b.key, label: b.key, count: b.count }))} />
        </Card>
      </div>

      <Card title="Latest visits">
        <VisitsTable visits={latest.rows} />
        {latest.more && (
          <a href={href({ view: "visits", page: 0 })} className="self-start text-sm text-accent hover:underline">
            All visits →
          </a>
        )}
      </Card>
    </>
  );
}

async function Visits({ days, page, href }: { days: number; page: number; href: (changes: Record<string, string | number>) => string }) {
  const { rows, more } = await getVisits(days, page);
  return (
    <Card title="Recorded visits" note={`Last ${days} days · newest first`}>
      <VisitsTable visits={rows} />
      <div className="flex gap-4 text-sm">
        {page > 0 && (
          <a href={href({ page: page - 1 })} className="text-accent hover:underline">
            ← Newer
          </a>
        )}
        {more && (
          <a href={href({ page: page + 1 })} className="text-accent hover:underline">
            Older →
          </a>
        )}
      </div>
    </Card>
  );
}

async function Chats({ days }: { days: number }) {
  const chats = await getChats(days);
  return (
    <Card title="What people ask YuSi" note={`Last ${days} days · newest first`}>
      {!chats.length && <p className="text-sm text-fg-tertiary">No chats yet.</p>}
      <ul className="flex flex-col divide-y divide-line">
        {chats.map((chat, i) => (
          <li key={i} className="flex flex-col gap-2 py-4 first:pt-0">
            <p className="text-xs text-fg-tertiary">
              {when(chat.at)} · {flag(chat.country)} {place({ city: chat.city, region: null, country: chat.country })} ·{" "}
              {chat.via === "ai" ? "AI reply" : "Quick answer"} ·{" "}
              <a href={`/admin/visits/${chat.visit_id}`} className="text-accent hover:underline">
                Open visit
              </a>
            </p>
            <p dir="auto" className="self-end rounded-2xl bg-[linear-gradient(135deg,#3395ff,#7978de)] px-3.5 py-2 text-sm text-white">
              {chat.question}
            </p>
            <p dir="auto" className="max-w-[85%] whitespace-pre-line rounded-2xl bg-white/8 px-3.5 py-2 text-sm text-fg">
              {plainReply(chat.answer)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
