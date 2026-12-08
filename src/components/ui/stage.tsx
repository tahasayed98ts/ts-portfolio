import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Lays its children out on a fixed design-size canvas and zooms the canvas
 * down to fit narrower containers (see `.stage` in globals.css).
 * Pass `canvasClassName` to change the canvas size per breakpoint via
 * the `--stage-w` / `--stage-h` custom properties.
 */
export function Stage({
  width,
  height,
  className,
  canvasClassName,
  children,
}: {
  width: number;
  height: number;
  className?: string;
  canvasClassName?: string;
  children: ReactNode;
}) {
  const size = { "--stage-w": `${width}px`, "--stage-h": `${height}px` } as CSSProperties;
  return (
    <div className={cn("stage", className)}>
      <div className={cn("stage-canvas", canvasClassName)} style={canvasClassName ? undefined : size}>
        {children}
      </div>
    </div>
  );
}
