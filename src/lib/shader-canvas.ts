import { useEffect, useState, type RefObject } from "react";

/*
 * Animated WebGL canvases laid over a static image of the same thing (the globe in Stack, the orb in
 * Projects). The image is the fallback: without hardware WebGL2, with reduced motion, or if anything
 * fails, the canvas never shows and the image simply stays.
 */

/** Draws a canvas' frames. `time` is seconds of animation, which only advance while it is on screen. */
export type ShaderRenderer = {
  draw: (time: number) => void;
  /** Matches the backing store to the on-screen size; true if it changed. */
  fit: () => boolean;
  dispose: () => void;
};

/**
 * Creates the renderer once the canvas is within a screen of the viewport, and spends frames only while
 * the canvas is on screen. Returns whether the first frame is up, so the canvas can fade in over the image.
 * `create` must be stable (defined outside the component, or memoised).
 */
export function useShaderCanvas(
  ref: RefObject<HTMLCanvasElement | null>,
  create: (canvas: HTMLCanvasElement) => Promise<ShaderRenderer | null>,
) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!canvas || reducedMotion.matches) return;

    let renderer: ShaderRenderer | null = null;
    let disposed = false;
    let onScreen = false;
    let raf = 0;
    let time = 0;
    let last = 0;

    const frame = (now: number) => {
      time += last ? Math.min((now - last) / 1000, 0.05) : 0; // no jump after a stall
      last = now;
      renderer?.draw(time);
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const run = () => {
      if (raf || !renderer || !onScreen || reducedMotion.matches) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    const start = async () => {
      const created = await create(canvas).catch(() => null); // couldn't load: the image stays
      if (disposed) return created?.dispose();
      if (!created) return;
      renderer = created;
      renderer.fit();
      renderer.draw(time);
      setReady(true);
      run();
    };

    const onResize = () => {
      if (renderer?.fit() && !raf) renderer.draw(time);
    };
    const onMotionChange = () => (reducedMotion.matches ? stop() : run());
    const onContextLost = (event: Event) => {
      event.preventDefault(); // allows "restored" to fire
      stop();
      renderer = null;
      setReady(false);
    };
    const onContextRestored = () => void start();

    // Fetch and compile once the canvas is within a screen of the viewport...
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        preload.disconnect();
        void start();
      },
      { rootMargin: "100% 0px" },
    );
    // ...but only spend frames while it is actually on screen.
    const visibility = new IntersectionObserver((entries) => {
      onScreen = !!entries.at(-1)?.isIntersecting; // newest entry wins if it went in and out between callbacks
      if (onScreen) run();
      else stop();
    });
    preload.observe(canvas);
    visibility.observe(canvas);
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);
    window.addEventListener("resize", onResize);
    reducedMotion.addEventListener("change", onMotionChange);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      disposed = true;
      stop();
      preload.disconnect();
      visibility.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      reducedMotion.removeEventListener("change", onMotionChange);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      renderer?.dispose();
    };
  }, [ref, create]);

  return ready;
}

/** One triangle that covers the whole canvas: draw it with `gl.drawArrays(gl.TRIANGLES, 0, 3)`. */
const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * A WebGL2 context on the canvas with `fragment` linked and in use, or null: no WebGL2, software
 * rendering only, or the shader didn't link.
 */
export async function createProgram(canvas: HTMLCanvasElement, fragment: string, name: string) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true, // software rendering would cost more than it's worth
  });
  if (!gl || gl.isContextLost()) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  // Asking for LINK_STATUS blocks until the driver is done; where possible, wait for it frame by frame
  // instead, so compiling never stalls scrolling.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
    await nextFrame();
    if (gl.isContextLost()) return null;
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(`${name}: shader failed to link`, gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  return { gl, program };
}

/** Matches the backing store to the on-screen size (which includes any CSS zoom), up to `max` px a side. */
export function fitCanvas(canvas: HTMLCanvasElement, max: number) {
  const rect = canvas.getBoundingClientRect();
  const width = Math.round(Math.min(max, Math.max(64, rect.width * devicePixelRatio)));
  const height = Math.round(Math.min(max, Math.max(64, rect.height * devicePixelRatio)));
  if (width === canvas.width && height === canvas.height) return false;
  canvas.width = width;
  canvas.height = height;
  return true;
}

export function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}
