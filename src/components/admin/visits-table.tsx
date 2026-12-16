import type { VisitRow } from "@/lib/admin/queries";
import { browserName, deviceLabel, duration, flag, place, system, when } from "@/lib/admin/format";
import { Badge } from "./ui";

export function VisitsTable({ visits }: { visits: VisitRow[] }) {
  if (!visits.length) return <p className="text-sm text-fg-tertiary">No recorded visits in this period yet.</p>;
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-200 border-collapse text-left text-sm">
        <thead className="text-xs text-fg-tertiary">
          <tr className="border-b border-line">
            {["When", "Where", "Device", "Source", "Time", "Scroll", "Clicks", "Chats", ""].map((h, i) => (
              <th key={i} scope="col" className="px-5 py-2 font-medium first:pl-5">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visits.map((v) => (
            <tr key={v.id} className="group relative border-b border-line/60 last:border-0 hover:bg-white/[0.03]">
              <td className="whitespace-nowrap px-5 py-2.5 tabular-nums text-fg">
                <a href={`/admin/visits/${v.id}`} className="outline-none after:absolute after:inset-0 focus-visible:underline">
                  {when(v.started_at)}
                </a>
              </td>
              <td className="max-w-56 truncate px-5 py-2.5 text-fg-secondary">
                <span className="mr-1.5">{flag(v.country)}</span>
                {place(v)}
                {v.ip && <span className="block truncate text-xs text-fg-tertiary">{v.ip}</span>}
              </td>
              <td className="px-5 py-2.5 text-fg-secondary">
                <span className="text-fg">{[deviceLabel[v.device_type ?? ""] ?? "Unknown", v.device_model].filter(Boolean).join(" · ")}</span>
                <span className="block text-xs text-fg-tertiary">
                  {system(v)} · {browserName(v)}
                </span>
              </td>
              <td className="px-5 py-2.5 text-fg-secondary">
                {v.source ?? "Direct"}
                {v.visits_before > 0 && (
                  <span className="ml-2">
                    <Badge tone="accent">Visit {v.visits_before + 1}</Badge>
                  </span>
                )}
              </td>
              <td className="whitespace-nowrap px-5 py-2.5 tabular-nums text-fg-secondary">{duration(v.active_seconds)}</td>
              <td className="px-5 py-2.5 tabular-nums text-fg-secondary">{v.max_scroll}%</td>
              <td className="px-5 py-2.5 tabular-nums text-fg-secondary">{v.clicks || "–"}</td>
              <td className="px-5 py-2.5 tabular-nums text-fg-secondary">{v.chats || "–"}</td>
              <td className="px-5 py-2.5 text-right text-fg-tertiary group-hover:text-fg">→</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
