import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({ title, note, children, className }: { title: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-2xl border border-line bg-white/[0.025] p-5", className)}>
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
        {note && <p className="text-xs text-fg-tertiary">{note}</p>}
      </header>
      {children}
    </section>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-line bg-white/[0.025] p-4">
      <p className="text-xs text-fg-tertiary">{label}</p>
      <p className="text-2xl font-semibold tabular-nums text-fg">{value}</p>
      {note && <p className="text-xs text-fg-tertiary">{note}</p>}
    </div>
  );
}

/** A ranked list with a bar behind each count, in one hue. */
export function BarList({
  items,
  empty = "Nothing yet.",
  total,
}: {
  items: { label: ReactNode; count: number; key: string }[];
  empty?: string;
  /** When given, bars are a share of this (e.g. visits) and the percentage is shown. */
  total?: number;
}) {
  if (!items.length) return <p className="text-sm text-fg-tertiary">{empty}</p>;
  const max = total ?? Math.max(...items.map((item) => item.count));
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item) => (
        <li key={item.key} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2.5 py-1.5 text-sm">
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 rounded-r-[4px] bg-accent/22"
            style={{ width: `${Math.max(2, (item.count / Math.max(max, 1)) * 100)}%` }}
          />
          <span className="relative min-w-0 truncate text-fg">{item.label}</span>
          <span className="relative shrink-0 tabular-nums text-fg-secondary">
            {item.count}
            {total ? <span className="ml-1.5 text-fg-tertiary">{Math.round((item.count / Math.max(total, 1)) * 100)}%</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
        tone === "accent" ? "bg-accent/18 text-[#9ccaff]" : "bg-white/8 text-fg-secondary",
      )}
    >
      {children}
    </span>
  );
}
