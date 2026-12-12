import Image from "next/image";
import { CaseStudyCard } from "@/components/sections/case-study-card";
import { WorkspaceMockup } from "@/components/sections/workspace-mockup";
import { Asset } from "@/components/ui/asset";
import { GlassButton, GlassPill } from "@/components/ui/buttons";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Speedometer } from "@/components/ui/score-dial";
import { Stage } from "@/components/ui/stage";
import { hero, workspace } from "@/content/site";

/** Hero (Figma "Hero", 1440×1440), now the overview under the intro. The showcase below the copy is a
 *  fixed 1140×700 composition that zooms down on smaller screens. */
export function Hero() {
  return (
    <section id="overview" className="relative isolate overflow-hidden pb-[clamp(72px,14vw,206px)] pt-[140px]">
      {/* Background: perspective lines + blue/violet glow */}
      <Asset
        src="/figma/hero-lines.svg"
        width={1998}
        height={1419.14}
        className="absolute left-[calc(50%-918px)] top-[-67px] -z-10"
      />
      <div aria-hidden className="pointer-events-none absolute left-[calc(50%-527px)] top-[181px] -z-10 size-[1054px] opacity-40">
        <Asset
          src="/figma/hero-glow-circle.svg"
          width={1454}
          height={1454}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        />
        <div className="absolute left-[calc(50%-103.5px)] top-[calc(50%+62.5px)] size-[807px] -translate-x-1/2 -translate-y-1/2">
          <Image
            src="/figma/hero-glow-blob.png"
            alt=""
            width={1607}
            height={1607}
            sizes="800px"
            loading="eager"
            className="absolute left-[-400px] top-[-400px] max-w-none"
          />
        </div>
      </div>

      {/* Copy */}
      <div className="mx-auto flex max-w-[542px] flex-col items-center gap-5 px-4 text-center">
        <GlassPill href={hero.badge.href} chevron className="text-[13px]">
          {hero.badge.label}
        </GlassPill>
        <h2 className="text-gradient text-gradient-hero text-balance text-[clamp(40px,10vw,60px)] font-medium leading-[1.21] tracking-[-0.05em]">
          {hero.title}
        </h2>
        <p className="text-base leading-6 text-fg-secondary">{hero.intro}</p>
        <GlassButton href={hero.cta.href}>{hero.cta.label}</GlassButton>
      </div>

      {/* Showcase */}
      <Stage width={1140} height={700} className="mt-10 px-4">
        <div
          aria-hidden
          className="absolute left-[83px] top-0 h-[627px] w-[975px] rounded-[22.5px] bg-[linear-gradient(180deg,rgba(0,0,0,0)_0%,rgba(0,0,0,0.6)_100%)]"
        />
        <div data-yusi="workspace" className="absolute left-[83px] top-0">
          <WorkspaceMockup />
        </div>
        <div data-yusi="case-study" className="absolute left-[400px] top-[286px]">
          <CaseStudyCard />
        </div>
        <div className="absolute left-[972px] top-[113px]">
          <Speedometer value={workspace.score.value} label={workspace.score.label} />
        </div>
        {/* Rim light along the top edge of the window (Figma "Lights") */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-[161px] top-0 h-[138px] w-[819px] border-t border-white/40 opacity-80"
          style={{
            background: "radial-gradient(409.5px 69px at 50% 0, rgb(255 255 255 / 0.05), rgb(255 255 255 / 0))",
          }}
        />
        <div className="absolute left-2 top-[526px]">
          <ProgressRing value={workspace.ring.value} label={workspace.ring.label} />
        </div>
      </Stage>
    </section>
  );
}
