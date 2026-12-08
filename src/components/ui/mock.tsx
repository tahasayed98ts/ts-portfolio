import type { ReactNode } from "react";
import { profile } from "@/content/site";
import { cn } from "@/lib/cn";

/*
 * Building blocks shared by the decorative "app window" mockups
 * (the hero workspace and the project previews). Sizes follow the
 * design's 0.75 scale.
 */

/** Round avatar showing the first letter of your name. */
export function MockInitial({
  size = 24,
  letter = profile.name.charAt(0),
  className,
}: {
  size?: number;
  letter?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#7978de,#af52de)] font-semibold text-white",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {letter}
    </span>
  );
}

export function MockDivider({ className }: { className?: string }) {
  return <div className={cn("h-[0.75px] w-full shrink-0 rounded-[7.5px] bg-line", className)} />;
}

export function MockCard({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("glass-card relative overflow-clip rounded-[7.5px]", className)}>{children}</div>;
}

/** Window chrome: dark frosted surface, hairline border and a soft top glow. */
export function MockWindow({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      aria-hidden
      className={cn(
        "relative overflow-clip rounded-[22.5px] border-[0.75px] border-line shadow-panel mix-blend-screen",
        className,
      )}
    >
      <div className="absolute inset-0 rounded-[inherit] bg-surface backdrop-blur-[7.5px]" />
      {children}
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_37.5px_75px_rgba(255,255,255,0.15)]" />
    </div>
  );
}
