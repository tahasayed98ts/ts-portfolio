"use client";

import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ProjectPreview } from "@/components/sections/project-preview";
import { Asset } from "@/components/ui/asset";
import { GlowButton } from "@/components/ui/buttons";
import { ScoreDial } from "@/components/ui/score-dial";
import { Stage } from "@/components/ui/stage";
import { projects, workSection } from "@/content/site";
import { cn } from "@/lib/cn";

/*
 * Selected work (Figma "Steps", 1440×1024).
 * lg and up: the design's fixed composition, zoomed to fit (copy at 70,130;
 * app window at 750,130, overflowing the right edge like the design).
 * Below lg: copy in normal flow, then the window zoomed to the column width.
 */
export function WorkSection() {
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const project = projects[active];
  const perf = Math.round((project.chart[0]?.value ?? 1) * 100);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = projects.length - 1;
    const next =
      event.key === "ArrowDown" || event.key === "ArrowRight"
        ? active === last ? 0 : active + 1
        : event.key === "ArrowUp" || event.key === "ArrowLeft"
          ? active === 0 ? last : active - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <section id="work" aria-labelledby={`${baseId}-title`} className="relative isolate overflow-hidden py-20 lg:py-0">
      <Stage
        width={1440}
        height={1024}
        canvasClassName="[--stage-h:auto] [--stage-w:100cqw] lg:[--stage-h:1024px] lg:[--stage-w:1440px]"
      >
        {/* Glow (Figma "Blur") */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-[calc(50%-300px)] top-[212px] -z-10 size-[600px] opacity-40 lg:left-[420px]"
        >
          <Asset
            src="/figma/work-glow-circle.svg"
            width={1090.5}
            height={1090.5}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          />
          <div className="absolute left-[calc(50%-77.63px)] top-[calc(50%+46.88px)] size-[605.25px] -translate-x-1/2 -translate-y-1/2">
            <Image
              src="/figma/work-glow-blob.png"
              alt=""
              width={1206}
              height={1206}
              sizes="600px"
              className="absolute left-1/2 top-1/2 size-[1205.25px] max-w-none -translate-x-1/2 -translate-y-1/2"
            />
          </div>
        </div>

        {/* Copy + project tabs */}
        <div className="mx-auto flex w-full max-w-[582px] flex-col gap-[60px] px-6 lg:absolute lg:left-[70px] lg:top-[130px] lg:w-[582px] lg:max-w-none lg:px-0">
          <h2
            id={`${baseId}-title`}
            className="text-[clamp(38px,9vw,60px)] font-medium leading-[1.21] tracking-[-0.05em] text-fg lg:text-[60px] lg:tracking-[-3px]"
          >
            {workSection.titleLead} <span className="text-fg-tertiary">{workSection.titleRest}</span>
          </h2>

          <div className="flex flex-col items-start gap-10">
            <div role="tablist" aria-orientation="vertical" aria-label="Projects" onKeyDown={onKeyDown} className="flex w-full flex-col gap-10">
              {projects.map((item, i) => {
                const selected = i === active;
                return (
                  <button
                    key={item.name}
                    ref={(node) => {
                      tabs.current[i] = node;
                    }}
                    id={`${baseId}-tab-${i}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActive(i)}
                    className={cn(
                      "flex w-full cursor-pointer flex-col gap-2 rounded-lg text-left outline-none transition-opacity duration-300 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-8 focus-visible:ring-offset-black",
                      selected ? "opacity-100" : "opacity-30 hover:opacity-60",
                    )}
                  >
                    <span className="text-lg font-medium leading-[27px] text-fg">
                      {item.name}
                      <span className="text-fg-tertiary"> · {item.category}</span>
                    </span>
                    <span className="text-base leading-6 text-fg-secondary">{item.summary}</span>
                  </button>
                );
              })}
            </div>
            <GlowButton href={workSection.cta.href}>{workSection.cta.label}</GlowButton>
          </div>
        </div>

        {/* Preview */}
        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${active}`}
          className="mt-16 w-full px-6 lg:absolute lg:left-[676px] lg:top-[130px] lg:mt-0 lg:w-[1064px] lg:px-0"
        >
          <dl className="sr-only">
            <dt>Role</dt>
            <dd>{project.role}</dd>
            <dt>Client</dt>
            <dd>{project.client}</dd>
            <dt>Year</dt>
            <dd>{project.year}</dd>
            <dt>Stack</dt>
            <dd>{project.stack.join(", ")}</dd>
            <dt>{project.impact.label}</dt>
            <dd>{project.impact.value}</dd>
          </dl>
          <Stage
            width={1064}
            height={762}
            canvasClassName="[--stage-h:762px] [--stage-w:1064px] lg:[--stage-w:100cqw]"
          >
            <div key={project.name} className="absolute left-[74px] top-0 motion-safe:animate-fade-in">
              <ProjectPreview project={project} />
            </div>
            <div className="absolute left-0 top-[328px]">
              <ScoreDial value={perf} label={`${project.name} Lighthouse performance score`} />
            </div>
          </Stage>
        </div>
      </Stage>
    </section>
  );
}
