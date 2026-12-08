import { Asset } from "@/components/ui/asset";
import { cn } from "@/lib/cn";

const mirrored = "-scale-x-100";
const centered = "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2";

/** Half-filled glass ring with a pointer (Figma "Progress Ring", 150×150). */
export function ProgressRing({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  return (
    <div role="img" aria-label={`${label}: ${value}`} className={cn("relative size-[150px]", className)}>
      {/* Outer tick strokes */}
      <div className={cn(centered, "size-[140px]", mirrored)}>
        <Asset src="/figma/ring-stroke.svg" width={147.999} height={147.999} className="absolute -left-1 -top-1" />
      </div>
      <div className={cn(centered, "size-[140px]", mirrored)}>
        <Asset src="/figma/ring-stroke-half.svg" width={74} height={148} className="absolute -left-1 -top-1" />
      </div>
      {/* Disc */}
      <Asset src="/figma/ring-disc.svg" width={166} height={171} className="absolute left-[-8px] top-[7px]" />
      {/* Rings */}
      <div className={cn(centered, "size-[114px]", mirrored)}>
        <Asset src="/figma/ring-circle.svg" width={154} height={159} className="absolute -left-5 -top-[5px]" />
      </div>
      <div className={cn(centered, "size-[122px]", mirrored)}>
        <Asset
          src="/figma/ring-circle-half.svg"
          width={62.0003}
          height={122.947}
          className="absolute -left-[0.5px] -top-[0.476px]"
        />
      </div>
      <div className={cn(centered, "size-[90px]", mirrored)}>
        <Asset src="/figma/ring-circle-inner.svg" width={90} height={90} />
      </div>
      {/* Pointer */}
      <div className="absolute left-[calc(50%-0.69px)] top-[calc(50%+59.31px)] flex size-[47.628px] -translate-x-1/2 -translate-y-1/2 items-center justify-center">
        <div className="relative size-[35.144px] shrink-0 rotate-[118.39deg]">
          <Asset src="/figma/ring-arrow.svg" width={25.1327} height={23.3577} className="absolute left-[5.005px] top-1" />
        </div>
      </div>
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center text-[30px] font-semibold tracking-[-1.2px] text-fg"
      >
        {value}
      </span>
    </div>
  );
}
