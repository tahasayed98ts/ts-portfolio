import type { CSSProperties } from "react";
import { Asset } from "@/components/ui/asset";
import { PauseOffscreen } from "@/components/ui/pause-offscreen";
import { cn } from "@/lib/cn";

type DialProps = {
  value: number;
  label: string;
  className?: string;
};

/** The glass disc and its ring of ticks (Figma "Score", 142×142), under both dials. */
function DialFace({ ticksStyle }: { ticksStyle?: CSSProperties }) {
  return (
    <>
      <Asset src="/figma/score-disc.svg" width={182} height={187} className="absolute -left-5 -top-[5px]" />
      <Asset
        src="/figma/score-ticks.svg"
        width={110}
        height={111}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={ticksStyle}
      />
    </>
  );
}

/** Glass dial with a tick ring and a glowing arc around the score (Figma "Score", 142×142). */
export function ScoreDial({ value, label, className }: Omit<DialProps, "value"> & { value: string | number }) {
  return (
    <div role="img" aria-label={`${label}: ${value}`} className={cn("relative size-[142px]", className)}>
      <DialFace />
      {/* Arc + glow + highlight, rotated as one group. */}
      <div className="absolute left-1/2 top-1/2 size-[115.906px] -translate-x-1/2 -translate-y-1/2 rotate-75">
        <Asset src="/figma/score-arc.svg" width={115.906} height={115.906} className="absolute inset-0" />
        <Asset
          src="/figma/score-arc-glow.png"
          width={135.906}
          height={135.906}
          className="absolute -left-[10px] -top-[10px] mix-blend-plus-lighter"
        />
        <Asset
          src="/figma/score-arc-highlight.svg"
          width={110.186}
          height={44.124}
          className="absolute left-[1.61px] -top-[0.5px]"
        />
      </div>
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center text-[60px] font-semibold tracking-[-3px] text-white"
      >
        {value}
      </span>
    </div>
  );
}

/*
 * The speedometer's scale runs 270° clockwise, from 7:30 (0) over the top to 4:30 (100), like a car's.
 * --rev (animated in globals.css, 1 = the score) sets --sweep, the angle from 0 to the needle; the
 * needle turns to it and the track is lit up to it.
 */
const scaleGap: CSSProperties = {
  // No ticks or track across the 90° at the bottom, under the hub.
  maskImage: "conic-gradient(from 135deg, transparent 0deg 90deg, #000 93deg 357deg, transparent 360deg)",
};

const ring = "radial-gradient(closest-side, transparent calc(100% - 3.3px), #000 calc(100% - 2.8px), #000 calc(100% - 0.4px), transparent)";

const litTrack: CSSProperties = {
  background:
    "conic-gradient(from 225deg, rgb(40 82 153 / 0) 0deg, rgb(72 124 224 / 0.75) calc(var(--sweep) * 0.6), #e3ecff calc(var(--sweep) * 0.95), #fff var(--sweep), transparent var(--sweep))",
  maskImage: ring,
};

/** The score dial as a car speedometer: a needle that keeps revving up to the score and easing off. */
export function Speedometer({ value, label, className }: DialProps) {
  return (
    <PauseOffscreen
      role="img"
      aria-label={`${label}: ${value}`}
      className={cn("relative size-[142px] motion-safe:animate-rev", className)}
      style={{ "--score": value / 100, "--sweep": "calc(var(--rev) * var(--score) * 270deg)" } as CSSProperties}
    >
      <DialFace ticksStyle={scaleGap} />
      <Asset
        src="/figma/score-arc.svg"
        width={115.906}
        height={115.906}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={scaleGap}
      />
      {/* The track, lit from 0 to the needle, and its glow (a blur outside the ring mask, so it spills). */}
      <div aria-hidden className="absolute inset-0 opacity-80 mix-blend-plus-lighter blur-[3px]">
        <div className="absolute inset-[13.05px] rounded-full" style={litTrack} />
      </div>
      <div aria-hidden className="absolute inset-[13.05px] rounded-full" style={litTrack} />
      {/* Needle, turning about the middle of the dial */}
      <div
        aria-hidden
        className="absolute inset-0 will-change-transform"
        style={{ rotate: "calc(-135deg + var(--sweep))" }}
      >
        <span className="absolute left-1/2 top-[14.5px] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,#fff,rgb(180_205_255/0.45)_45%,transparent)]" />
        <span className="absolute left-[68.5px] top-[70px] h-[15px] w-[5px] rounded-b-full bg-[#2a2f3b]" />
        <div className="absolute inset-0 drop-shadow-[0_0_3px_rgb(255_84_56/0.75)]">
          <span className="absolute left-[69px] top-[21px] h-[50px] w-1 bg-[linear-gradient(to_top,#d92f20,#ff5b3d_65%,#ffc4ad)] [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
        </div>
      </div>
      {/* Hub */}
      <span
        aria-hidden
        className="absolute left-1/2 top-1/2 size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20 bg-[radial-gradient(circle_at_35%_30%,#4a5164,#0d1017_72%)] shadow-[0_3px_8px_rgb(0_0_0/0.55)]"
      />
    </PauseOffscreen>
  );
}
