"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/*
 * Sparks shed by the wand cursor (the wand itself is plain CSS: see "Cursor" in globals.css).
 *
 * Moving the mouse throws off white-hot sparks from the wand's tip, like a struck match: they burst out,
 * streak, arc down, crackle and cool as they fade, more of them the faster the wand moves. They are drawn
 * on a canvas over the page that ignores the pointer, and only while some are alive; it is hidden
 * otherwise. Mouse and trackpad only, and not with reduced motion.
 */

const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const PER_PX = 0.28; // sparks per pixel the wand travels
const MAX_SPARKS = 400;
const GRAVITY = 700; // px/s²
const DRAG = 2.6; // per second: how quickly the air slows them down
const STREAK = 0.03; // seconds of travel each spark's streak shows
const CRACKLE = 0.18; // chance a spark bursts into two or three smaller ones on its way
// White-hot, cooling to pale gold as they die.
const COLORS = ["#ffffff", "#fffaf2", "#fff1de", "#ffe3bf", "#ffcf96", "#ffb86e"];
// Streaks are drawn in batches of the same colour, brightness (in this many steps) and thickness.
const LEVELS = 6;
const WIDTHS = [1, 1.6];

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  /** Already had its chance to crackle (or came from one). */
  burst: boolean;
  /** This frame's brightness, 0..1. */
  glow: number;
};

function subscribe(onChange: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function WandSparks() {
  const enabled = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  return enabled ? <SparkCanvas /> : null;
}

function SparkCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const sparks: Spark[] = [];
    const batches: Spark[][] = Array.from({ length: COLORS.length * LEVELS * WIDTHS.length }, () => []);
    let last: { x: number; y: number; t: number } | null = null;
    let vx = 0; // the wand's velocity, smoothed (px/s)
    let vy = 0;
    let owed = 0; // part of a spark carried over from earlier moves
    let raf = 0;
    let then = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
    };

    // A spark's glow, drawn once: white at the centre, fading out warm.
    const halo = document.createElement("canvas");
    halo.width = halo.height = 64;
    const haloCtx = halo.getContext("2d");
    if (haloCtx) {
      const gradient = haloCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, "rgb(255 255 255 / 1)");
      gradient.addColorStop(0.22, "rgb(255 246 232 / 0.5)");
      gradient.addColorStop(0.55, "rgb(255 232 205 / 0.14)");
      gradient.addColorStop(1, "rgb(255 222 190 / 0)");
      haloCtx.fillStyle = gradient;
      haloCtx.fillRect(0, 0, 64, 64);
    }

    const add = (x: number, y: number, vx: number, vy: number, life: number, size: number, burst: boolean) => {
      if (sparks.length < MAX_SPARKS) sparks.push({ x, y, vx, vy, age: 0, life, size, burst, glow: 1 });
    };

    // Sparks along the wand's path from (x0, y0) to (x1, y1).
    const emit = (x0: number, y0: number, x1: number, y1: number) => {
      owed += Math.hypot(x1 - x0, y1 - y0) * PER_PX;
      const count = Math.floor(owed);
      owed -= count;
      for (let i = 0; i < count; i++) {
        const along = Math.random();
        const angle = Math.random() * 2 * Math.PI;
        const speed = 60 + 300 * Math.random() ** 2; // a burst in every direction, a few fast streakers
        add(
          x0 + (x1 - x0) * along,
          y0 + (y1 - y0) * along,
          Math.cos(angle) * speed + vx * 0.12,
          Math.sin(angle) * speed + vy * 0.12 - 60, // a little pop upwards before they fall
          0.25 + 0.55 * Math.random(),
          0.9 + 1.1 * Math.random() ** 2,
          false,
        );
      }
    };

    // A spark bursting into two or three tiny, short-lived ones: the crackle of a struck match.
    const crackle = (s: Spark) => {
      for (let i = 2 + Math.floor(Math.random() * 2); i > 0; i--) {
        const angle = Math.random() * 2 * Math.PI;
        const speed = 60 + 140 * Math.random();
        add(
          s.x,
          s.y,
          s.vx * 0.5 + Math.cos(angle) * speed,
          s.vy * 0.5 + Math.sin(angle) * speed,
          0.1 + 0.2 * Math.random(),
          0.6 + 0.4 * Math.random(),
          true,
        );
      }
    };

    // One path per batch: from `back` streak-lengths behind each spark to the spark.
    const streaks = (list: Spark[], back: number) => {
      ctx.beginPath();
      for (const s of list) {
        ctx.moveTo(s.x - s.vx * STREAK * back, s.y - s.vy * STREAK * back);
        ctx.lineTo(s.x, s.y);
      }
      ctx.stroke();
    };

    const frame = (now: number) => {
      const dt = then ? Math.min((now - then) / 1000, 1 / 30) : 1 / 60;
      then = now;
      const drag = Math.exp(-DRAG * dt);

      let alive = 0;
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) continue;
        s.vx *= drag;
        s.vy = s.vy * drag + GRAVITY * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.glow = (1 - s.age / s.life) ** 1.2 * (0.65 + 0.35 * Math.random()); // fading, with a flicker
        sparks[alive++] = s;
        if (!s.burst && s.age > s.life * 0.35) {
          s.burst = true;
          if (Math.random() < CRACKLE) crackle(s);
        }
      }
      sparks.length = alive;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalCompositeOperation = "lighter";

      // A soft glow around each spark that is still bright...
      for (const s of sparks) {
        if (s.glow < 0.15) continue;
        const r = s.size * 4.5;
        ctx.globalAlpha = s.glow * 0.5;
        ctx.drawImage(halo, s.x - r, s.y - r, r * 2, r * 2);
      }
      // ...then its streak: a faint tail, and a hot core just behind the head.
      for (const batch of batches) batch.length = 0;
      for (const s of sparks) {
        const tone = Math.floor((s.age / s.life) * COLORS.length);
        const level = Math.min(LEVELS - 1, Math.floor(s.glow * LEVELS));
        batches[(tone * LEVELS + level) * WIDTHS.length + (s.size > 1.3 ? 1 : 0)].push(s);
      }
      ctx.lineCap = "round";
      batches.forEach((batch, i) => {
        if (!batch.length) return;
        const width = WIDTHS[i % WIDTHS.length];
        const glow = ((Math.floor(i / WIDTHS.length) % LEVELS) + 0.5) / LEVELS;
        ctx.strokeStyle = COLORS[Math.floor(i / WIDTHS.length / LEVELS)];
        ctx.globalAlpha = glow * 0.45;
        ctx.lineWidth = width * 0.8;
        streaks(batch, 1);
        ctx.globalAlpha = glow;
        ctx.lineWidth = width;
        streaks(batch, 0.35);
      });

      if (alive) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = 0;
        then = 0;
        canvas.style.visibility = "hidden"; // nothing to show: keep it out of compositing
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      // Every position since the last event, not just the latest, so fast strokes stay smooth.
      const points = event.getCoalescedEvents?.() ?? [];
      for (const point of points.length ? points : [event]) {
        const { clientX: x, clientY: y, timeStamp: t } = point;
        if (last) {
          const dt = Math.max((t - last.t) / 1000, 1e-3);
          const k = Math.min(1, dt * 20); // smoothed over ~50 ms
          vx += ((x - last.x) / dt - vx) * k;
          vy += ((y - last.y) / dt - vy) * k;
          emit(last.x, last.y, x, y);
        }
        last = { x, y, t };
      }
      if (sparks.length && !raf) {
        canvas.style.visibility = "visible";
        raf = requestAnimationFrame(frame);
      }
    };
    // Left the window: don't throw a line of sparks from where it left to where it comes back.
    const forget = () => {
      last = null;
    };

    resize();
    canvas.style.visibility = "hidden";
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("blur", forget);
    document.documentElement.addEventListener("pointerleave", forget);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("blur", forget);
      document.documentElement.removeEventListener("pointerleave", forget);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-100 size-full" />;
}
