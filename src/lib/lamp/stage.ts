/*
 * What the lamp scenes share: the intro's bubbles (lib/bubbles) and the creature under the overview
 * (lib/creature) are both lit by one blue lamp that follows the pointer. This is what the page hands
 * them (the stage), a camera on an orbit, and a governor that trades pixels for frame rate.
 */

export type Vec3 = [number, number, number];

/** The pointer over the canvas: x and y from -1 to 1 (y up), and when it last moved (ms; 0 = never). */
export type Pointer = { x: number; y: number; movedAt: number };

/** What the page tells a scene, kept up to date as it changes (see LampCanvas). */
export type Stage = {
  pointer: Pointer;
  /** Boxes to keep clear, such as the copy over the canvas: x0, y0, x1, y1 from -1 to 1 (y up), four numbers each. */
  avoid: number[];
  /** Whether enough of the canvas has been on screen for an entrance to be seen. */
  seen: boolean;
};

export type SceneOptions = {
  stage: Stage;
  /** Each frame: where the lamp is on the canvas, in CSS px from its top left, and its power (0–1). */
  onLight?: (x: number, y: number, power: number) => void;
};

/** A camera: where it is, and its axes. */
export type View = { eye: Vec3; right: Vec3; up: Vec3; forward: Vec3 };

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A camera looking at `focus` from `distance` away, turned by `yaw` and tilted down by `pitch` (radians). */
export function orbit(focus: Vec3, yaw: number, pitch: number, distance: number): View {
  const cp = Math.cos(pitch);
  const forward: Vec3 = [-Math.sin(yaw) * cp, -Math.sin(pitch), -Math.cos(yaw) * cp];
  const eye: Vec3 = [focus[0] - forward[0] * distance, focus[1] - forward[1] * distance, focus[2] - forward[2] * distance];
  const flat = Math.hypot(forward[0], forward[2]);
  const right: Vec3 = [-forward[2] / flat, 0, forward[0] / flat]; // forward × world up
  const up: Vec3 = [
    right[1] * forward[2] - right[2] * forward[1],
    right[2] * forward[0] - right[0] * forward[2],
    right[0] * forward[1] - right[1] * forward[0],
  ];
  return { eye, right, up, forward };
}

/** Frames the governor looks back over. */
const WINDOW = 31;

/**
 * Lowers `quality` (the share of device pixels drawn) a step at a time while frames keep arriving late,
 * never raising it again. "Late" is judged by the median of the last few frames against the best median
 * seen, so a one-off stall (a garbage collection, an image decoding) doesn't count, only a steady slowdown.
 * Ignores the first two seconds (loading) and long gaps (the tab or the canvas was away).
 */
export function createGovernor(lowest = 0.55) {
  const recent = new Float32Array(WINDOW);
  const sorted = new Float32Array(WINDOW);
  let count = 0;
  let best = Infinity;
  let strain = 0;
  let last = 0;
  return {
    quality: 1,
    /** Once a frame; true when quality just dropped. */
    tick(time: number) {
      const now = performance.now();
      const interval = last ? now - last : 0;
      last = now;
      if (time < 2 || interval <= 0 || interval > 250) return false;
      recent[count++ % WINDOW] = interval;
      if (count < WINDOW) return false;
      sorted.set(recent);
      sorted.sort();
      const median = sorted[WINDOW >> 1];
      best = Math.min(best, median);
      strain = median > best * 1.4 ? strain + interval : Math.max(0, strain - interval);
      if (strain < 1500 || this.quality <= lowest) return false;
      this.quality = Math.max(lowest, this.quality - 0.15);
      strain = 0;
      count = 0; // judge the new quality afresh
      return true;
    },
  };
}
