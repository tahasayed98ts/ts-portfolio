import { GhostButton } from "@/components/ui/buttons";
import { Asset } from "@/components/ui/asset";
import { projects, workspace } from "@/content/site";
import { cn } from "@/lib/cn";

const cardBackground =
  "radial-gradient(496.86px 450px at 170px -58.889px, rgb(255 255 255 / 0.08) 0%, rgb(255 255 255 / 0) 99.587%), linear-gradient(180deg, rgb(46 51 90 / 0) 0%, rgb(28 27 51 / 0.1) 100%)";
const previewBackground =
  "radial-gradient(438.4px 117.24px at 150px -15.342px, rgb(255 255 255 / 0) 0%, rgb(255 255 255 / 0.16) 100%)";
const ticketBack =
  "radial-gradient(220.06px 78.158px at 75.294px -10.228px, rgb(255 255 255 / 0.16), rgb(255 255 255 / 0)), linear-gradient(180deg, rgb(46 51 90 / 0.1), rgb(28 27 51 / 0.02))";
const ticketFront =
  "radial-gradient(248.43px 82.895px at 85px -10.848px, rgb(255 255 255 / 0.16), rgb(255 255 255 / 0)), linear-gradient(180deg, rgb(46 51 90 / 0.1), rgb(28 27 51 / 0.02))";

/** Large frosted card floating over the hero mockup (Figma "Main Card", 340×380). */
export function CaseStudyCard({ className }: { className?: string }) {
  const { caseStudy } = workspace;
  const project = projects[0];

  return (
    <article
      className={cn(
        "relative flex h-[380px] w-[340px] flex-col gap-2.5 overflow-clip rounded-[40px] border border-white/15 p-5 shadow-card",
        className,
      )}
    >
      {/* Frosted glass: full-strength blur, then the faint tint and grain on top. */}
      <div aria-hidden className="absolute inset-0 rounded-[40px] backdrop-blur-[20px]" />
      <div aria-hidden className="absolute inset-0 rounded-[40px]" style={{ backgroundImage: cardBackground }} />
      <div
        aria-hidden
        className="absolute inset-0 rounded-[40px] opacity-20"
        style={{ backgroundImage: "url(/figma/texture-card.png)", backgroundSize: "71px 61px" }}
      />

      {/* Mini project ticket */}
      <div
        aria-hidden
        className="relative min-h-px flex-1 overflow-clip rounded-[20px] border border-white/20"
        style={{ backgroundImage: previewBackground }}
      >
        <div className="absolute inset-0 backdrop-blur-[15px]" />
        <div
          className="absolute inset-0 opacity-20"
          style={{ backgroundImage: "url(/figma/texture-video.png)", backgroundSize: "116px 76px" }}
        />
        <div
          className="absolute left-1/2 top-[23px] h-[66px] w-[150.588px] -translate-x-1/2 rounded-[9.412px] border-[0.471px] border-white/20 backdrop-blur-[9.412px]"
          style={{ backgroundImage: ticketBack }}
        />
        <div
          className="absolute left-1/2 top-[11px] flex h-[70px] w-[170px] -translate-x-1/2 items-start gap-[5px] overflow-clip rounded-[10px] border-[0.5px] border-white/20 p-[5px] backdrop-blur-[10px]"
          style={{ backgroundImage: ticketFront }}
        >
          <div className="flex h-full w-[75px] shrink-0 flex-col justify-between p-2.5 text-[7px] leading-[10px]">
            <p className="font-medium text-fg">{project.name}</p>
            <p className="text-fg-secondary">{project.category}</p>
            <p className="flex items-center gap-1 text-[6.5px] text-fg">
              <span className="size-3 rounded-full bg-[linear-gradient(135deg,#7978de,#af52de)]" />
              {project.year}
            </p>
          </div>
          <div className="relative flex h-full w-0 shrink-0 items-center justify-center [container-type:size]">
            <div className="w-[100cqh] flex-none rotate-90">
              <Asset src="/figma/icon-separator.svg" width={90} height={0.75} style={{ width: "100%" }} />
            </div>
          </div>
          <div className="flex h-full w-[75px] shrink-0 flex-col justify-between p-2.5 text-[7px] leading-[10px]">
            <p className="font-medium text-fg">{project.role}</p>
            <p className="text-fg-secondary">{project.stack.slice(0, 2).join(" · ")}</p>
            <p className="text-[6.5px] text-fg-secondary">{project.duration}</p>
          </div>
        </div>
      </div>

      <div className="relative flex flex-col gap-5 py-4">
        <h3 className="text-gradient text-gradient-card truncate text-lg font-medium leading-[27px]">{caseStudy.title}</h3>
        <p className="text-base leading-6 text-white/60">{caseStudy.body}</p>
        <GhostButton href={caseStudy.cta.href} className="self-start">
          {caseStudy.cta.label}
        </GhostButton>
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_100px_rgba(204,215,255,0.25)]"
      />
    </article>
  );
}
