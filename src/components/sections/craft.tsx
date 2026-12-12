import type { CSSProperties } from "react";
import { LampCanvas } from "@/components/sections/lamp-canvas";
import { craft } from "@/content/site";

const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

/**
 * Motion & interaction, under the hero: a glass creature hatches out of a lamp as the section scrolls
 * into view and swims round it (LampCanvas, lib/creature). The lamp follows the pointer and lights the
 * copy, which comes in, in CSS, as the section does. The creature keeps clear of the copy ([data-avoid]).
 */
export function Craft() {
  return (
    <section
      id="craft"
      aria-labelledby="craft-title"
      className="relative isolate flex h-svh min-h-[600px] flex-col overflow-hidden bg-black"
    >
      {/* Shown until the scene fades in over it, and instead of it without WebGL or with reduced motion */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_68%_46%,rgb(120_180_255/0.42)_0,rgb(51_149_255/0.14)_6%,rgb(38_112_233/0.05)_26%,transparent_56%)]"
      />
      <LampCanvas scene="creature" />
      {/* Soft edges into the sections above and below */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-black to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] bg-linear-to-b from-transparent to-black" />

      <div className="relative flex w-full flex-1 flex-col justify-between gap-10 px-6 py-[clamp(72px,11vh,120px)] sm:px-8">
        <div data-avoid className="self-start">
          <p
            className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-fg-tertiary reveal-waiting:opacity-0 revealed:animate-intro-fade"
            style={delay(0.15)}
          >
            <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_2px_rgb(51_149_255/0.7)]" />
            {craft.eyebrow}
          </p>
          <h2
            id="craft-title"
            className="mt-5 text-[clamp(44px,6.6vw,104px)] font-medium leading-[0.95] tracking-[-0.055em]"
          >
            {craft.title.map((line, i) => (
              <span
                key={line}
                data-lit
                className="lamp-lit block whitespace-nowrap pb-[0.09em] reveal-waiting:opacity-0 revealed:animate-intro-rise"
                style={delay(0.3 + i * 0.16)}
              >
                {line}
              </span>
            ))}
          </h2>
        </div>

        <p
          data-avoid
          data-lit
          className="lamp-lit max-w-[400px] self-start text-[17px] leading-7 reveal-waiting:opacity-0 revealed:animate-intro-fade"
          style={delay(0.85)}
        >
          {craft.lead}
        </p>
      </div>
    </section>
  );
}
