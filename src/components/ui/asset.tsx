/* eslint-disable @next/next/no-img-element -- decorative SVG/PNG pieces exported from the
   Figma design. They are tiny and next/image serves SVG unoptimized anyway, so a plain <img>
   keeps their exact (sometimes fractional) design size. */
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

type AssetProps = {
  /** Path under /public, e.g. "/figma/arrow-right.svg". */
  src: string;
  /** Rendered size in px — use the asset's own size from the design. */
  width: number;
  height: number;
  className?: string;
  style?: CSSProperties;
};

/** A purely decorative image from the design (hidden from assistive tech). */
export function Asset({ src, width, height, className, style }: AssetProps) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      draggable={false}
      decoding="async"
      width={Math.round(width)}
      height={Math.round(height)}
      style={{ width, height, ...style }}
      className={cn("pointer-events-none block max-w-none select-none", className)}
    />
  );
}
