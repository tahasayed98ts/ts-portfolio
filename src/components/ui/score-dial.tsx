import { Asset } from "@/components/ui/asset";
import { cn } from "@/lib/cn";

/** Glass dial with a tick ring and a glowing arc (Figma "Score", 142×142). */
export function ScoreDial({
  value,
  label,
  className,
}: {
  value: string | number;
  label: string;
  className?: string;
}) {
  return (
    <div role="img" aria-label={`${label}: ${value}`} className={cn("relative size-[142px]", className)}>
      <Asset src="/figma/score-disc.svg" width={182} height={187} className="absolute -left-5 -top-[5px]" />
      <Asset
        src="/figma/score-ticks.svg"
        width={110}
        height={111}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      />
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
