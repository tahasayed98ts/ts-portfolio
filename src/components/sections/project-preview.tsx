import Image from "next/image";
import { Asset } from "@/components/ui/asset";
import { MockCard, MockDivider, MockInitial, MockWindow } from "@/components/ui/mock";
import type { Project } from "@/content/site";
import { cn } from "@/lib/cn";

/*
 * Decorative app window that previews a project (Figma "Flight UI", 990×762).
 * The grid, spacing and surfaces follow the design; every label comes from the
 * project entry in src/content/site.ts.
 */

const glyphs = {
  briefcase: "M3 6.5h12v8H3zM6.5 6.5v-2h5v2M3 10h12",
  monitor: "M2.5 3.5h13V12h-13zM6.5 15h5M9 12v3",
  calendar: "M3 4.5h12V15H3zM3 7.5h12M6 3v3M12 3v3",
  flag: "M4.5 15.5V3M4.5 3.5h8.5l-1.75 3 1.75 3H4.5",
  user: "M9 8.5a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5zM3.5 15c.8-2.6 2.9-4 5.5-4s4.7 1.4 5.5 4",
  users:
    "M7 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2.5 14.5c.6-2.3 2.3-3.5 4.5-3.5s3.9 1.2 4.5 3.5M11.5 3.6a2.5 2.5 0 0 1 0 4.8M13 11.2c1.2.5 2 1.6 2.5 3.3",
  arrow: "M3 9h12M11 5l4 4-4 4",
  swap: "M4.5 6.5h9l-2.25-2.25M13.5 11.5h-9l2.25 2.25",
} as const;

function Glyph({ name, className }: { name: keyof typeof glyphs; className?: string }) {
  return (
    <svg
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-[18px] shrink-0 text-fg", className)}
    >
      <path d={glyphs[name]} />
    </svg>
  );
}

function Radio({ checked }: { checked?: boolean }) {
  return (
    <span
      className={cn(
        "flex size-3 shrink-0 items-center justify-center rounded-full border-[0.75px]",
        checked ? "border-accent" : "border-white/40",
      )}
    >
      {checked && <span className="size-1.5 rounded-full bg-accent" />}
    </span>
  );
}

function Toggle({ label, active, chevron }: { label: string; active?: boolean; chevron?: boolean }) {
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-[4.5px] text-[10.5px] font-medium leading-[15px] text-fg backdrop-blur-[7.5px]",
        active && "glass-card",
      )}
    >
      {label}
      {chevron && <Asset src="/figma/icon-chevron-down-hdr.svg" width={12} height={12} />}
    </span>
  );
}

function Header({ project }: { project: Project }) {
  return (
    <div className="relative flex h-[69.75px] w-full shrink-0 items-start justify-between border-b-[0.75px] border-line px-[34.5px] py-[22.5px]">
      <div className="flex w-[124.5px] items-center gap-[3px] p-[3px]">
        <Asset src="/figma/icon-plane.svg" width={18} height={18} />
        <span className="text-[13.5px] font-bold tracking-[-0.675px] text-fg">{project.name}</span>
      </div>
      <div className="flex items-start gap-[7.5px]">
        {project.sections.map((section, i) => (
          <Toggle key={section} label={section} active={i === 0} />
        ))}
      </div>
      <div className="flex items-center gap-[7.5px]">
        <Toggle label={project.year} chevron />
        <span className="flex items-center gap-[3px] rounded-[37.5px] border-[0.75px] border-line bg-container">
          <MockInitial size={24} />
          <span className="flex size-6 items-center justify-center rounded-3xl p-[4.5px]">
            <Asset src="/figma/icon-chevron-down-circle.svg" width={12} height={12} />
          </span>
        </span>
      </div>
    </div>
  );
}

/** Left column (Figma "Filters Card"). */
function BriefCard({ project }: { project: Project }) {
  const { impact } = project;
  return (
    <MockCard className="flex h-[647.25px] w-[270px] shrink-0 flex-col gap-[7.5px] px-[15px] py-[22.5px]">
      <div className="flex items-center justify-between px-[7.5px] pb-[7.5px]">
        <span className="text-[13.5px] font-medium leading-[20.25px] text-fg">Brief</span>
        <span className="text-[10.5px] font-medium leading-[15px] text-fg">{project.year}</span>
      </div>
      <MockDivider />
      <div className="flex items-center justify-between px-[7.5px] py-[3px]">
        <span className="text-xs font-medium leading-[18px] text-fg">{project.role}</span>
        <Asset src="/figma/icon-chevron-down-sm.svg" width={12} height={12} className="size-4" />
      </div>
      <MockDivider />

      <p className="px-[7.5px] pt-[3px] text-xs font-medium leading-[18px] text-fg">Responsibilities</p>
      <ul className="flex flex-col gap-[7.5px] px-[7.5px] pb-[7.5px]">
        {project.responsibilities.map((item, i) => (
          <li key={item} className="flex items-center gap-[9px] px-[7.5px] py-1.5">
            <Radio checked={i === 0} />
            <span className="text-[10.5px] leading-[15px] text-fg-secondary">{item}</span>
          </li>
        ))}
      </ul>
      <MockDivider />

      <div className="flex flex-col gap-[7.5px] px-[7.5px] py-[7.5px]">
        <span className="text-xs font-medium leading-[18px] text-fg">Impact</span>
        <div className="relative flex items-center justify-between">
          <span className="text-[9.75px] font-medium leading-[15px] text-fg">{impact.label}</span>
          <span className="text-[9.75px] font-medium leading-[15px] text-fg">Reset</span>
          <span
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent px-[7.5px] py-[1.5px] text-[9px] font-medium leading-[13.5px] text-white"
            style={{ left: `${impact.amount * 100}%` }}
          >
            {impact.value}
          </span>
        </div>
        <div className="relative mt-[3px] h-[3.75px] w-full rounded-full bg-white/15">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#2670e9,#3395ff)]"
            style={{ width: `${impact.amount * 100}%` }}
          />
          <span
            className="absolute top-1/2 size-[10.5px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent"
            style={{ left: `${impact.amount * 100}%` }}
          />
        </div>
      </div>
      <MockDivider />

      <p className="px-[7.5px] pt-[3px] text-xs font-medium leading-[18px] text-fg">Built with</p>
      <ul className="flex flex-col gap-[7.5px] px-[7.5px] pb-[7.5px]">
        {project.stack.map((item) => (
          <li key={item} className="flex items-center gap-[9px] px-[7.5px] py-1.5">
            <Radio />
            <span className="text-[10.5px] leading-[15px] text-fg-secondary">{item}</span>
          </li>
        ))}
      </ul>
      <MockDivider />

      <div className="flex flex-col gap-[7.5px] px-[7.5px] py-[7.5px]">
        <p className="text-xs font-medium leading-[18px] text-fg">Team</p>
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] leading-[15px] text-fg-secondary">{project.team}</span>
          <span className="flex h-[15px] w-[27px] items-center rounded-full bg-white/15 p-0.5">
            <span className="size-[11px] rounded-full bg-white/60" />
          </span>
        </div>
      </div>
    </MockCard>
  );
}

function Field({ icon, label, value }: { icon: keyof typeof glyphs; label: string; value: string }) {
  return (
    <div className="flex min-w-px flex-1 items-center gap-[9px] rounded-[7.5px] border-[0.75px] border-line bg-container-secondary p-1.5">
      <span className="flex h-[35px] w-9 shrink-0 items-center justify-center">
        <Glyph name={icon} />
      </span>
      <span className="flex min-w-px flex-col gap-[3px]">
        <span className="text-[9px] leading-[11px] text-fg-secondary">{label}</span>
        <span className="truncate text-[10.5px] font-medium leading-[18px] text-fg">{value}</span>
      </span>
    </div>
  );
}

/** Middle column, top card (Figma "Search Flight"). */
function DetailsCard({ project }: { project: Project }) {
  const first = project.milestones[0];
  const last = project.milestones[project.milestones.length - 1];
  return (
    <MockCard className="flex h-[292.5px] w-[340.5px] flex-col gap-[15px] p-[15px]">
      <div className="flex items-center gap-[14.25px]">
        {["Case study", "Live site", "Source"].map((label, i) => (
          <span key={label} className="flex items-center gap-[5.25px] text-[10.5px] font-medium leading-[18px] text-fg">
            <Radio checked={i === 0} />
            {label}
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-[15px]">
        <div className="relative flex gap-3">
          <Field icon="briefcase" label="Client" value={project.client} />
          <Field icon="monitor" label="Platform" value={project.platform} />
          <span className="glass-card absolute left-1/2 top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full">
            <Glyph name="swap" className="size-[15px]" />
          </span>
        </div>
        <div className="flex gap-3">
          <Field icon="calendar" label="Started" value={`${first.from} ${project.year}`} />
          <Field icon="flag" label="Launched" value={`${last.to} ${project.year}`} />
        </div>
        <div className="flex gap-3">
          <Field icon="user" label="Role" value={project.role} />
          <Field icon="users" label="Team" value={project.team} />
        </div>
      </div>
      <span className="mt-auto self-center rounded-[6px] bg-accent px-3 py-[4.5px] text-[9.75px] font-medium leading-[15px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
        View project
      </span>
    </MockCard>
  );
}

/** Middle column, bottom card (Figma "Flight List"). */
function MilestonesCard({ project }: { project: Project }) {
  return (
    <MockCard className="flex h-[339.75px] w-[350.5px] flex-col gap-2.5 p-5">
      <p className="text-sm font-medium leading-[21px] text-fg">Milestones</p>
      {project.milestones.map((step, i) => (
        <div
          key={step.label}
          className={cn(
            "flex h-[137.25px] w-full shrink-0 flex-col justify-between rounded-[7.5px] border-[0.75px] border-line bg-container-secondary p-[15px]",
            i > 0 && "opacity-50",
          )}
        >
          <div className="flex items-start justify-between">
            <span className="flex flex-col gap-[3px]">
              <span className="text-[13.5px] font-medium leading-5 text-fg">{step.from}</span>
              <span className="text-[9.75px] leading-[15px] text-fg-secondary">Start</span>
            </span>
            <span className="flex flex-col items-center gap-[3px]">
              <Glyph name="arrow" className="size-4" />
              <span className="text-[9.75px] leading-[15px] text-fg-secondary">{step.detail}</span>
            </span>
            <span className="flex flex-col items-end gap-[3px]">
              <span className="text-[13.5px] font-medium leading-5 text-fg">{step.to}</span>
              <span className="text-[9.75px] leading-[15px] text-fg-secondary">{step.result}</span>
            </span>
          </div>
          <div className="h-0 w-full border-t-[0.75px] border-dashed border-white/20" />
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <MockInitial size={18} letter={project.name.charAt(0)} />
              <span className="text-[9px] font-semibold uppercase leading-[13.5px] tracking-[0.12em] text-fg">
                {step.label}
              </span>
            </span>
            <span className="text-[12px] font-medium leading-[18px] text-fg">{`Phase ${i + 1}`}</span>
          </div>
        </div>
      ))}
    </MockCard>
  );
}

/** Right column, top card (Figma "Date Picker" slot) — the project cover. */
function CoverCard({ project }: { project: Project }) {
  return (
    <MockCard className="h-[292.5px] w-[285.75px] p-[7.5px]">
      <div className="relative size-full overflow-clip rounded-md">
        <Image
          src="/figma/cover-blob.jpg"
          alt=""
          fill
          sizes="286px"
          className="object-cover"
          style={{ filter: `hue-rotate(${project.hue}deg)` }}
        />
        <span className="absolute left-[11.25px] top-[11.25px] rounded-[7.5px] bg-accent p-[7.5px] text-[9px] font-medium uppercase leading-[13.5px] text-white">
          {project.platform}
        </span>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-[linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,0.55))] p-[15px]">
          <span className="flex flex-col">
            <span className="text-[13.5px] font-medium leading-5 text-fg">{project.name}</span>
            <span className="text-[10.5px] leading-[15px] text-fg-secondary">{project.category}</span>
          </span>
          <span className="text-[10.5px] font-medium leading-[15px] text-fg">{project.year}</span>
        </div>
      </div>
    </MockCard>
  );
}

/** Right column, bottom block (Figma "Flight Price Statistics"). */
function AuditCard({ project }: { project: Project }) {
  const gridLines = [0, 27, 54, 81, 108, 135];
  return (
    <div className="flex w-[285px] flex-col gap-2.5">
      <p className="text-sm font-medium leading-[21px] text-fg">Lighthouse audit</p>
      <MockCard className="h-[221.75px] w-full">
        <div className="absolute left-1/2 top-[15px] flex w-[171px] -translate-x-1/2 items-center gap-[3px] rounded-full border-[0.75px] border-line bg-container p-[3px]">
          {["Desktop", "Mobile"].map((label, i) => (
            <span
              key={label}
              className={cn(
                "flex flex-1 items-center justify-center rounded-full px-[9px] py-[3px] text-[9.75px] font-medium leading-[15px] text-fg",
                i === 0 ? "glass-card" : "backdrop-blur-[7.5px]",
              )}
            >
              {label}
            </span>
          ))}
        </div>
        {gridLines.map((y) => (
          <div key={y} className="absolute left-[15px] h-[0.75px] w-[255px] bg-line" style={{ top: 49.5 + y }} />
        ))}
        {["100%", "60%", "20%"].map((label, i) => (
          <span
            key={label}
            className="absolute left-[15px] text-[9px] leading-[13.5px] text-fg-secondary"
            style={{ top: 61.5 + i * 54.5 }}
          >
            {label}
          </span>
        ))}
        <div className="absolute bottom-[15px] left-[60px] flex w-[210px] items-end justify-between">
          {project.chart.map((bar) => (
            <div key={bar.label} className="flex w-9 flex-col items-center gap-[9px]">
              <div
                className="w-9 rounded-t-[6px] bg-[linear-gradient(180deg,#3395ff,rgba(51,149,255,0.15))]"
                style={{ height: Math.round(bar.value * 135) }}
              />
              <span className="text-[9px] leading-[13.5px] text-fg-secondary">{bar.label}</span>
            </div>
          ))}
        </div>
      </MockCard>
      <MockCard className="flex h-[75px] w-full items-center justify-between gap-3 p-[15px]">
        <span className="flex flex-col">
          <span className="text-[10.5px] font-medium leading-[15px] text-fg">{project.scores[0].label}</span>
          <span className="text-[9.75px] leading-[15px] text-fg-secondary">{project.scores[1].label}</span>
        </span>
        <span className="flex gap-[7.5px] text-[13.5px] font-semibold leading-5 text-fg">
          <span>{project.scores[0].value}</span>
          <span className="text-fg-secondary">{project.scores[1].value}</span>
        </span>
      </MockCard>
    </div>
  );
}

export function ProjectPreview({ project, className }: { project: Project; className?: string }) {
  return (
    <MockWindow
      className={cn(
        // Fade the bottom 268px out (Figma "Mask"); a mask rather than a black
        // overlay so the border fades too and the glow behind shows through.
        "flex h-[762px] w-[990px] flex-col [mask-image:linear-gradient(180deg,#000_calc(100%-268px),transparent)]",
        className,
      )}
    >
      <Header project={project} />
      <div className="relative flex w-full items-start px-[22.5px] pt-[22.5px]">
        <BriefCard project={project} />
        <div className="ml-[19.375px] flex w-[350.5px] shrink-0 flex-col gap-[15px]">
          <DetailsCard project={project} />
          <MilestonesCard project={project} />
        </div>
        <div className="ml-[19.375px] flex w-[285.75px] shrink-0 flex-col gap-[15px]">
          <CoverCard project={project} />
          <AuditCard project={project} />
        </div>
      </div>
    </MockWindow>
  );
}
