"use client";

import { useCallback, useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import type { SceneOptions, Stage } from "@/lib/lamp/stage";
import { useShaderCanvas, type ShaderRenderer } from "@/lib/shader-canvas";

/*
 * The animated backdrop of a section lit by the lamp that follows the pointer: the intro's glass bubbles
 * over dark water (lib/bubbles), or the glass creature under the overview (lib/creature). The canvas
 * fills the section and fades in over its static glow once the first frame is up; without hardware
 * WebGL2, or with reduced motion, it never shows and the glow simply stays.
 *
 * It ties the section to the scene:
 * - The pointer anywhere over the canvas (including under the fixed header) steers the lamp.
 * - [data-lit] elements are lit from wherever the lamp is: the section gets --lx/--ly (the lamp, in px
 *   from its top left) and --lp (its power), and each [data-lit] element --ox/--oy (its own offset),
 *   which the `lamp-lit` gradient uses to centre itself on the lamp. data-light marks that the lamp is up.
 * - [data-avoid] elements are boxes the scene keeps clear.
 * - Once about half of the section has scrolled into view, the scene's stage is `seen` (the creature
 *   hatches) and the section's data-reveal turns from "waiting" to "shown" (the copy comes in, in CSS).
 *   A section already in view when the page loads skips its entrance.
 */

type LoadScene = (canvas: HTMLCanvasElement, options: SceneOptions) => Promise<ShaderRenderer | null>;

// Stable functions (useShaderCanvas needs them to be), each loading its scene only when it's needed.
const scenes = {
  bubbles: async (canvas, options) => (await import("@/lib/bubbles/scene")).createBubbleScene(canvas, options),
  creature: async (canvas, options) => (await import("@/lib/creature/scene")).createCreatureScene(canvas, options),
} satisfies Record<string, LoadScene>;

/** How much of the section has to be on screen for its entrance, as a share of it or of the screen. */
const SEEN = 0.45;

export function LampCanvas({ scene }: { scene: keyof typeof scenes }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage>({ pointer: { x: 0, y: 0, movedAt: 0 }, avoid: [], seen: false });
  const load = scenes[scene];

  const create = useCallback(
    (canvas: HTMLCanvasElement) => {
      const section = canvas.parentElement;
      let lx = NaN;
      let ly = NaN;
      let lp = NaN;
      return load(canvas, {
        stage: stage.current,
        onLight(x, y, power) {
          // Only when it has visibly moved: each change restyles the lit copy.
          if (!section || (Math.abs(x - lx) < 0.5 && Math.abs(y - ly) < 0.5 && Math.abs(power - lp) < 0.005)) return;
          lx = x;
          ly = y;
          lp = power;
          section.style.setProperty("--lx", `${x.toFixed(1)}px`);
          section.style.setProperty("--ly", `${y.toFixed(1)}px`);
          section.style.setProperty("--lp", power.toFixed(3));
        },
      });
    },
    [load],
  );
  const ready = useShaderCanvas(canvasRef, create);

  // The pointer, relative to the canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pointer = stage.current.pointer;
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      pointer.x = x * 2 - 1;
      pointer.y = 1 - y * 2;
      pointer.movedAt = performance.now();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
    };
  }, []);

  // Where the lit copy and the boxes to keep clear sit in the section. Measured through the offset chain,
  // which ignores entrance transforms; again whenever the layout or the fonts change.
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.parentElement;
    if (!canvas || !section) return;
    const offset = (element: HTMLElement) => {
      let x = 0;
      let y = 0;
      for (let node: HTMLElement | null = element; node && node !== section; node = node.offsetParent as HTMLElement | null) {
        x += node.offsetLeft;
        y += node.offsetTop;
      }
      return [x, y] as const;
    };
    const measure = () => {
      for (const element of section.querySelectorAll<HTMLElement>("[data-lit]")) {
        const [x, y] = offset(element);
        element.style.setProperty("--ox", `${x}px`);
        element.style.setProperty("--oy", `${y}px`);
      }
      const width = canvas.clientWidth || 1;
      const height = canvas.clientHeight || 1;
      const avoid: number[] = [];
      for (const element of section.querySelectorAll<HTMLElement>("[data-avoid]")) {
        const [x, y] = offset(element);
        avoid.push(
          (x / width) * 2 - 1,
          1 - ((y + element.offsetHeight) / height) * 2,
          ((x + element.offsetWidth) / width) * 2 - 1,
          1 - (y / height) * 2,
        );
      }
      stage.current.avoid = avoid;
    };
    measure();
    void document.fonts.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // The entrance: once enough of the section is on screen.
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.parentElement;
    if (!canvas || !section) return;
    const enough = (rect: DOMRectReadOnly, visible: number) =>
      visible >= Math.min(rect.height, window.innerHeight) * SEEN || visible >= window.innerHeight * 0.6;

    const rect = canvas.getBoundingClientRect();
    if (enough(rect, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0))) {
      stage.current.seen = true; // already there: no entrance to wait for
      return;
    }
    section.setAttribute("data-reveal", "waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || !enough(entry.boundingClientRect, entry.intersectionRect.height)) return;
        observer.disconnect();
        stage.current.seen = true;
        section.setAttribute("data-reveal", "shown");
      },
      { threshold: [0, 0.1, 0.2, 0.3, SEEN, 0.6, 0.8, 1] },
    );
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      if (section.getAttribute("data-reveal") === "waiting") section.removeAttribute("data-reveal");
    };
  }, []);

  // The lit gradient only applies while there's a lamp to light it.
  useEffect(() => {
    canvasRef.current?.parentElement?.toggleAttribute("data-light", ready);
  }, [ready]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        "absolute inset-0 size-full transition-opacity duration-1000 ease-out",
        ready ? "opacity-100" : "opacity-0",
      )}
    />
  );
}
