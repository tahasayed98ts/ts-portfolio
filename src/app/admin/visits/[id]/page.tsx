import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { Badge, Card } from "@/components/admin/ui";
import { isAdmin } from "@/lib/admin/auth";
import {
  browserName,
  contactLabel,
  countryName,
  deviceLabel,
  duration,
  flag,
  fullDate,
  plainReply,
  sectionLabel,
  system,
  when,
} from "@/lib/admin/format";
import { getVisit, type EventRow } from "@/lib/admin/queries";
import { hasDatabase } from "@/lib/track/db";

export default function VisitPage({ params }: PageProps<"/admin/visits/[id]">) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-250 text-sm text-fg-tertiary">Loading…</p>}>
      <Visit params={params} />
    </Suspense>
  );
}

async function Visit({ params }: { params: PageProps<"/admin/visits/[id]">["params"] }) {
  if (!(await isAdmin())) return <LoginForm />;
  if (!hasDatabase()) return null;
  const { id } = await params;
  const found = /^[\w-]{8,64}$/.test(id) ? await getVisit(id) : null;
  if (!found) {
    return (
      <div className="mx-auto max-w-250 text-sm text-fg-secondary">
        <a href="/admin?view=visits" className="text-fg-tertiary hover:text-fg">
          ← All visits
        </a>
        <p className="mt-6">This visit doesn’t exist, or it was deleted after the retention period.</p>
      </div>
    );
  }
  const { visit: v, events, others } = found;
  const start = v.started_at.getTime();

  const details: [string, React.ReactNode][] = [
    ["Started", fullDate(v.started_at)],
    ["Last activity", fullDate(v.last_seen_at)],
    ["Time on page", `${duration(v.active_seconds)} visible`],
    ["Scrolled", `${v.max_scroll}% of the page`],
    ["IP address", v.ip ?? "Unknown"],
    [
      "Location",
      `${flag(v.country)} ${[v.city, v.region && v.region.length > 3 && v.region !== v.city ? v.region : null, countryName(v.country)].filter(Boolean).join(", ")}`,
    ],
    ["Device", [deviceLabel[v.device_type ?? ""] ?? "Unknown", v.device_model].filter(Boolean).join(" · ")],
    ["Operating system", system(v)],
    ["Browser", browserName(v)],
    ["Screen", [v.screen, v.viewport && `window ${v.viewport}`].filter(Boolean).join(", ") || "Unknown"],
    ["Language", v.language ?? "Unknown"],
    ["Their time zone", v.time_zone ?? "Unknown"],
    ["Source", v.source ?? "Direct"],
    ["Referrer", v.referrer ?? "None"],
    ["Landing page", v.landing ?? "/"],
  ];

  return (
    <div className="mx-auto flex max-w-250 flex-col gap-6">
      <a href="/admin?view=visits" className="self-start text-sm text-fg-tertiary hover:text-fg">
        ← All visits
      </a>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">
          {flag(v.country)} {when(v.started_at)}
        </h1>
        {v.visits_before > 0 ? <Badge tone="accent">Returning · visit {v.visits_before + 1}</Badge> : <Badge>First visit</Badge>}
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card title="Visitor" className="self-start">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-fg-tertiary">{label}</dt>
                <dd className="break-words text-fg">{value}</dd>
              </div>
            ))}
          </dl>
          {v.user_agent && (
            <details className="text-xs text-fg-tertiary">
              <summary className="cursor-pointer hover:text-fg">User agent</summary>
              <p className="mt-2 break-all font-mono">{v.user_agent}</p>
            </details>
          )}
          {others.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-line pt-4 text-sm">
              <p className="text-xs text-fg-tertiary">Other visits from this browser</p>
              {others.map((o) => (
                <a key={o.id} href={`/admin/visits/${o.id}`} className="text-accent hover:underline">
                  {when(o.started_at)} · {duration(o.active_seconds)}
                </a>
              ))}
            </div>
          )}
        </Card>

        <Card title="Timeline" note={`${events.length} events`}>
          {!events.length && <p className="text-sm text-fg-tertiary">No actions recorded.</p>}
          <ol className="relative flex flex-col gap-3 border-l border-line pl-5">
            {events.map((event) => (
              <li key={event.id} className="relative text-sm">
                <span aria-hidden className="absolute -left-[25px] top-1.5 size-2 rounded-full bg-accent ring-4 ring-[#0b0b10]" />
                <span className="mr-2 inline-block min-w-14 tabular-nums text-fg-tertiary">
                  +{duration((event.at.getTime() - start) / 1000)}
                </span>
                <EventText event={event} />
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

function EventText({ event }: { event: EventRow }) {
  switch (event.type) {
    case "page":
      return <span className="text-fg">Opened {event.name}</span>;
    case "section":
      return (
        <span className="text-fg-secondary">
          Reached <span className="text-fg">{sectionLabel[event.name ?? ""] ?? event.name}</span>
        </span>
      );
    case "scroll":
      return <span className="text-fg-secondary">Scrolled {event.name}% of the page</span>;
    case "click": {
      const kind = contactLabel[event.name ?? ""] ?? event.name;
      const label = event.data?.label;
      return (
        <span className="text-fg-secondary">
          Clicked <span className="font-medium text-fg">{kind}</span>
          {label && label !== kind && <> · {label}</>}
          {event.data?.section && <span className="text-fg-tertiary"> in {sectionLabel[event.data.section] ?? event.data.section}</span>}
        </span>
      );
    }
    case "chat":
      return (
        <div className="mt-1 flex flex-col gap-1.5">
          <span className="text-fg-secondary">
            Asked YuSi <span className="text-fg-tertiary">({event.data?.via === "ai" ? "AI reply" : "quick answer"})</span>
          </span>
          <p dir="auto" className="self-start rounded-2xl bg-[linear-gradient(135deg,#3395ff,#7978de)] px-3.5 py-2 text-white">
            {event.data?.question}
          </p>
          <p dir="auto" className="whitespace-pre-line rounded-2xl bg-white/8 px-3.5 py-2 text-fg">
            {plainReply(event.data?.answer)}
          </p>
        </div>
      );
    default:
      return <span>{event.type}</span>;
  }
}
