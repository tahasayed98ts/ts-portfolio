import type { ComponentProps, CSSProperties } from "react";
import { Asset } from "@/components/ui/asset";
import { cn } from "@/lib/cn";

type LinkButtonProps = ComponentProps<"a">;

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black";

/** Small frosted pill with a soft blue inner glow (Figma "Button Primary"). */
export function GlassPill({
  className,
  children,
  chevron = false,
  ...props
}: LinkButtonProps & { chevron?: boolean }) {
  return (
    <a
      className={cn(
        "relative isolate inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-1.5 font-medium leading-5 text-fg shadow-glow-white transition-[translate,border-color] duration-200 hover:-translate-y-px hover:border-white/35",
        focusRing,
        className,
      )}
      {...props}
    >
      <span aria-hidden className="absolute inset-0 -z-10 rounded-[inherit] bg-white/[0.02] backdrop-blur-[10px]" />
      {children}
      {chevron && <Asset src="/figma/chevron-right-badge.svg" width={16} height={16} />}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_3px_rgba(199,220,255,0.35),inset_0_0_20px_rgba(198,204,255,0.2)]"
      />
    </a>
  );
}

const glassBorder = {
  "--border-gradient": "linear-gradient(180deg, #646569 0%, #7e9298 55%, #94b5b7 100%)",
} as CSSProperties;

const glowBorder = {
  "--border-gradient": "linear-gradient(180deg, #4662c1 0%, #8296ea 100%)",
} as CSSProperties;

/** Large frosted call-to-action (Figma "Glass Button"). */
export function GlassButton({ className, children, ...props }: LinkButtonProps) {
  return (
    <a
      className={cn(
        "relative isolate inline-flex items-center justify-center gap-3 rounded-[10px] px-[30px] py-3 text-sm font-medium uppercase leading-5 text-fg shadow-[0_4px_4px_rgba(0,0,0,0.05),0_10px_10px_rgba(0,0,0,0.1),0_10px_40px_rgba(255,255,255,0.15)] transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_4px_rgba(0,0,0,0.05),0_10px_10px_rgba(0,0,0,0.1),0_10px_48px_rgba(255,255,255,0.24)]",
        focusRing,
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="absolute inset-0 -z-10 rounded-[inherit] bg-[linear-gradient(180deg,rgba(61,66,68,0)_40.909%,rgba(158,170,176,0.62)_132.96%)] backdrop-blur-[10px]"
      />
      <span aria-hidden className="border-gradient" style={glassBorder} />
      {children}
      <Asset src="/figma/chevron-right-cta.svg" width={16} height={16} />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_8px_10px_rgba(246,249,255,0.2)]"
      />
    </a>
  );
}

/** Indigo call-to-action with a blue glow (Figma "Blue Glow Button"). */
export function GlowButton({ className, children, ...props }: LinkButtonProps) {
  return (
    <a
      className={cn(
        "relative isolate inline-flex items-center justify-center gap-3 rounded-[10px] px-[30px] py-3 text-sm font-medium uppercase leading-5 text-fg shadow-[0_10px_40px_rgba(63,74,175,0.5)] transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_48px_rgba(63,74,175,0.75)]",
        focusRing,
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="absolute inset-0 -z-10 rounded-[inherit] bg-[linear-gradient(180deg,rgba(0,0,0,0)_40.909%,#402788_132.96%)] backdrop-blur-[10px]"
      />
      <span aria-hidden className="border-gradient" style={glowBorder} />
      {children}
      <Asset src="/figma/chevron-right-glow.svg" width={16} height={16} />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_10px_30px_rgba(73,123,255,0.7)]"
      />
    </a>
  );
}

/** Outline button with an arrow (Figma "Button Ghost"). */
export function GhostButton({ className, children, ...props }: LinkButtonProps) {
  return (
    <a
      className={cn(
        "inline-flex items-center gap-3 rounded-lg border border-white/60 px-4 py-2 text-[13px] font-medium leading-5 text-white/60 transition-colors duration-200 hover:border-white hover:text-white",
        focusRing,
        className,
      )}
      {...props}
    >
      {children}
      <Asset src="/figma/arrow-right.svg" width={16} height={16} />
    </a>
  );
}
