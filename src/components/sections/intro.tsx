import type { CSSProperties } from "react";
import { LampCanvas } from "@/components/sections/lamp-canvas";
import { PauseOffscreen } from "@/components/ui/pause-offscreen";
import { intro, projectsSection } from "@/content/site";

const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

/**
 * The opening screen: glass bubbles drifting over dark water, lit by a lamp that follows the pointer
 * (LampCanvas), and a headline lit by the same lamp. The copy comes in on its own, in CSS, so it
 * arrives the same with or without the scene; the rest of the page follows below.
 */
export function Intro() {
  return (
    <section
      id="top"
      aria-labelledby="intro-title"
      className="relative isolate flex h-svh min-h-[600px] flex-col overflow-hidden bg-black"
    >
      {/* Shown until the scene fades in over it, and instead of it without WebGL or with reduced motion */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_64%_34%,rgb(120_180_255/0.5)_0,rgb(51_149_255/0.16)_7%,rgb(38_112_233/0.05)_30%,transparent_60%)]"
      />
      <LampCanvas scene="bubbles" />
      {/* The water fades into the page below */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-linear-to-b from-transparent to-black"
      />

      <div className="relative mt-auto flex w-full flex-col gap-8 px-6 pb-[clamp(88px,13vh,136px)] sm:px-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p
            className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-fg-tertiary motion-safe:animate-intro-fade"
            style={delay(0.5)}
          >
            <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_2px_rgb(51_149_255/0.7)]" />
            {intro.eyebrow}
          </p>
          <h1
            id="intro-title"
            className="mt-5 whitespace-nowrap text-[clamp(46px,7vw,112px)] font-medium leading-[0.95] tracking-[-0.055em]"
          >
            {intro.title.map((line, i) => (
              <span
                key={line}
                data-lit
                className="lamp-lit block pb-[0.09em] motion-safe:animate-intro-rise"
                style={delay(0.7 + i * 0.16)}
              >
                {line}
              </span>
            ))}
          </h1>
        </div>
        <div className="max-w-[360px] shrink-0 lg:pb-[0.6em] motion-safe:animate-intro-fade" style={delay(1.25)}>
          <p className="text-[17px] leading-7 text-fg-secondary">{intro.lead}</p>
          <p className="mt-5 text-sm leading-5 text-fg-tertiary">
            {intro.work.label}{" "}
            <a
              href={intro.work.href}
              className="rounded-sm text-fg-secondary underline decoration-white/25 underline-offset-4 outline-none transition-colors hover:text-fg hover:decoration-white/60 focus-visible:ring-2 focus-visible:ring-accent"
            >
              {projectsSection.projects.map((project) => project.name).join(" · ")}
            </a>
          </p>
        </div>
      </div>

      <PauseOffscreen
        className="pointer-events-none absolute inset-x-0 bottom-7 flex justify-center motion-safe:animate-intro-fade"
        style={delay(1.8)}
      >
        <a
          href={intro.scroll.href}
          className="pointer-events-auto flex flex-col items-center gap-3 rounded-sm text-[11px] uppercase leading-none tracking-[0.3em] text-fg-tertiary outline-none transition-colors hover:text-fg-secondary focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span className="pl-[0.3em]">{intro.scroll.label}</span>
          <span aria-hidden className="relative h-10 w-px overflow-hidden bg-white/15">
            <span className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-transparent to-white motion-safe:animate-scroll-cue" />
          </span>
        </a>
      </PauseOffscreen>
    </section>
  );
}
