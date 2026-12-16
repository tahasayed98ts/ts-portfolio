"use client";

import { useState } from "react";

type Day = { day: string; recorded: number; anonymous: number };

const recordedColor = "#3395ff";
const anonymousColor = "#8a8fa3";

const label = (day: string, long = false) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(long && { weekday: "short" }),
    timeZone: "UTC",
  });

/** Visits per day: recorded visits in blue, anonymous counts stacked above in grey. */
export function DayChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.recorded + d.anonymous));
  // A round top for the scale: 1, 2, 5, 10, 20, 50…
  const step = 10 ** Math.floor(Math.log10(max));
  const top = [1, 2, 5, 10].map((m) => m * step).find((v) => v >= max) ?? max;
  const active = hover === null ? null : days[hover];

  return (
    <figure className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-fg-secondary">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: recordedColor }} /> Recorded visits
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: anonymousColor }} /> Counted only (no consent)
        </span>
        <span className="ml-auto min-h-4 tabular-nums text-fg" aria-live="polite">
          {active
            ? `${label(active.day, true)}: ${active.recorded} recorded, ${active.anonymous} counted only`
            : ""}
        </span>
      </div>

      <div className="relative h-44">
        {/* Recessive guides at the top of the scale and its middle */}
        {(top % 2 === 0 ? [1, 0.5] : [1]).map((f) => (
          <div key={f} className="absolute inset-x-0 border-t border-white/8" style={{ bottom: `${f * 100}%` }}>
            <span className="absolute -top-2.5 left-0 bg-[#07070b] pr-1 text-[10px] tabular-nums text-fg-tertiary">
              {Math.round(top * f)}
            </span>
          </div>
        ))}
        <div className="absolute inset-0 left-6 flex items-end gap-[2px] border-b border-white/15" onMouseLeave={() => setHover(null)}>
          {days.map((d, i) => {
            const total = d.recorded + d.anonymous;
            return (
              <button
                key={d.day}
                type="button"
                aria-label={`${label(d.day, true)}: ${d.recorded} recorded, ${d.anonymous} counted only`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="group flex h-full min-w-0 flex-1 flex-col-reverse items-stretch outline-none"
              >
                <span
                  className="block rounded-b-[2px] transition-opacity group-hover:opacity-100"
                  style={{
                    height: `${(d.recorded / top) * 100}%`,
                    background: recordedColor,
                    opacity: hover === null || hover === i ? 1 : 0.45,
                    borderTopLeftRadius: d.anonymous ? 0 : 4,
                    borderTopRightRadius: d.anonymous ? 0 : 4,
                  }}
                />
                {d.anonymous > 0 && (
                  <span
                    className="block rounded-t-[4px] transition-opacity"
                    style={{
                      height: `${(d.anonymous / top) * 100}%`,
                      background: anonymousColor,
                      opacity: hover === null || hover === i ? 1 : 0.45,
                      marginBottom: d.recorded ? 2 : 0,
                    }}
                  />
                )}
                {total === 0 && <span className="block h-px bg-transparent" />}
              </button>
            );
          })}
        </div>
      </div>
      <div className="ml-6 flex justify-between text-[11px] text-fg-tertiary">
        <span>{label(days[0].day)}</span>
        {days.length > 8 && <span>{label(days[Math.floor(days.length / 2)].day)}</span>}
        <span>{label(days.at(-1)!.day)}</span>
      </div>
    </figure>
  );
}
