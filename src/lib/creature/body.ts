import { dot, type Vec3, type View } from "@/lib/lamp/stage";

/*
 * The glass creature's body, simulated here and handed to the GPU each frame as a small float texture,
 * from which the vertex shaders build every scale, leg and feeler (shaders.ts):
 *
 *   row 0      the spine's joints, head first: position, and how far each has come out (0–1)
 *   row 1      each joint's side axis, which sets how the body is turned
 *   row 2      each joint's tangent, toward the head
 *   rows 3–6   the feelers (two antennae, two tail streamers), root first: position, visibility
 *
 * The head swims after a point that circles the lamp, turning at a limited rate like a real swimmer, and
 * the body follows exactly in its wake: each joint sits a fixed distance back along the path the head
 * took. So the body unspools from wherever the creature was born, and twists travel down it as it swims.
 * The circling point is kept where the creature can be seen: on screen, in a band of depth, above the
 * floor, and off the copy beside it.
 */

export const JOINTS = 64;
export const FEELERS = 4;
export const FEELER_POINTS = 20;
export const ROWS = 3 + FEELERS;

const TRAIL = 1024; // remembered head positions: far more than one body length
const SPACING = 0.01; // between remembered positions
const SEGMENT = 0.112; // between joints, in sizes
const NEAR = 4.2; // the band of depth the creature keeps to, from the camera
const FAR = 8.8;

/** A camera and its field of view: tan of half of it, across and up. */
export type Frame = View & { tanX: number; tanY: number };

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const length = (a: Vec3) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
/** Scales `a` to unit length; if it's too short to have a direction, takes `fallback`'s. */
const normalize = (a: Vec3, fallback: Vec3) => {
  const l = length(a);
  const from = l > 1e-9 ? a : fallback;
  const k = l > 1e-9 ? 1 / l : 1 / Math.max(length(fallback), 1e-9);
  a[0] = from[0] * k;
  a[1] = from[1] * k;
  a[2] = from[2] * k;
  return a;
};
const cross = (a: Vec3, b: Vec3, out: Vec3) => {
  const x = a[1] * b[2] - a[2] * b[1];
  const y = a[2] * b[0] - a[0] * b[2];
  const z = a[0] * b[1] - a[1] * b[0];
  out[0] = x;
  out[1] = y;
  out[2] = z;
  return out;
};
const read = (from: ArrayLike<number>, at: number, out: Vec3) => {
  out[0] = from[at];
  out[1] = from[at + 1];
  out[2] = from[at + 2];
  return out;
};

export type Creature = ReturnType<typeof createCreature>;

/** `size` sets the creature's scale (about a seventh of its length); it keeps clear of the floor at y = `floor`. */
export function createCreature(size: number, floor: number) {
  const data = new Float32Array(JOINTS * ROWS * 4);
  const trail = new Float64Array(TRAIL * 7); // x, y, z, side x, y, z, distance along the path
  let newest = 0;
  let stored = 0;

  const joints = new Float32Array(JOINTS * 3);
  const sides = new Float32Array(JOINTS * 3);
  const tangents = new Float32Array(JOINTS * 3);
  const open = new Float32Array(JOINTS);
  const feelers = new Float32Array(FEELERS * FEELER_POINTS * 3);
  const centre: Vec3 = [0, 0, 0];

  const head: Vec3 = [0, 0, 0];
  const heading: Vec3 = [0, 0, -1];
  const turn: Vec3 = [0, 0, 0]; // how fast the heading swings, and toward where
  const side: Vec3 = [1, 0, 0]; // the head's side axis
  const goal: Vec3 = [0, 0, 0]; // where the head wants to be
  const aim: Vec3 = [0, 0, 0]; // the goal, smoothed
  const lastLight: Vec3 = [0, 0, 0];
  let lightKnown = false;
  let born = -1;
  let speed = 0;
  let phase = 0; // around the lamp
  let spin = 1; // which way round, easing between -1 and 1
  let spinTo = 1;
  let nextFlip = 0;
  let excite = 0; // 0-1: the lamp has been darting about
  let swim = 0; // 0-1: how fast it's going, smoothed
  let beat = 0; // the legs' stroke
  let emerged = 0; // 0-1: how much of it is out

  // Scratch vectors, so a frame allocates nothing.
  const a: Vec3 = [0, 0, 0];
  const b: Vec3 = [0, 0, 0];
  const c: Vec3 = [0, 0, 0];
  const d: Vec3 = [0, 0, 0];

  /** The point the head is after: circling the lamp in a plane that slowly tilts, now and then far behind it. */
  const circle = (time: number, light: Vec3, frame: Frame, out: Vec3) => {
    const swell = (1 - excite) * 0.8 * Math.max(0, Math.sin(time * 0.077 + 1.3)) ** 3;
    const radius = size * (1 - 0.5 * excite) * (1.25 + 0.3 * Math.sin(time * 0.29) + swell);
    const tilt = 0.5 + 0.5 * Math.sin(time * 0.1);
    const lean = Math.sin(time * 0.063 + 0.4);
    const u = Math.cos(phase) * radius;
    const w = Math.sin(phase) * radius;
    const across = u * Math.cos(lean);
    const lift = w * (1 - 0.7 * tilt) * 0.45 + u * Math.sin(lean) * 0.3;
    const away =
      (Math.max(0, Math.sin(time * 0.17 + 2)) ** 1.5 * 2.6 - Math.max(0, Math.sin(time * 0.11)) ** 2 * 0.6) *
      size *
      (1 - excite);
    const deep = w * (0.3 + tilt) + Math.sin(phase * 0.6) * 0.35 * size + away;
    for (let k = 0; k < 3; k++) out[k] = light[k] + frame.right[k] * across + frame.up[k] * lift + frame.forward[k] * deep;
  };

  /** Where `p` is on screen (x, y from -1 to 1) and how far in front of the camera; into `out`. */
  const project = (p: Vec3, frame: Frame, out: Vec3) => {
    for (let k = 0; k < 3; k++) a[k] = p[k] - frame.eye[k];
    const z = dot(a, frame.forward);
    const depth = Math.max(z, 1e-3);
    out[0] = dot(a, frame.right) / (depth * frame.tanX);
    out[1] = dot(a, frame.up) / (depth * frame.tanY);
    out[2] = z;
    return out;
  };
  const unproject = (x: number, y: number, z: number, frame: Frame, out: Vec3) => {
    for (let k = 0; k < 3; k++) {
      out[k] = frame.eye[k] + frame.forward[k] * z + frame.right[k] * x * frame.tanX * z + frame.up[k] * y * frame.tanY * z;
    }
    return out;
  };
  /** How far past `limit` (on screen) a point is, if at all. */
  const outside = (p: Vec3, frame: Frame, limit: number) => {
    project(p, frame, d);
    return Math.max(0, Math.abs(d[0]) - limit) + Math.max(0, Math.abs(d[1]) - limit) + Math.max(0, 3.2 - d[2]) + Math.max(0, d[2] - FAR - 1) * 0.5;
  };

  /** Keeps the goal where the creature will be seen, and pulls it home if the creature is getting lost. */
  const frameGoal = (frame: Frame, avoid: number[], home: Vec3) => {
    project(goal, frame, b);
    const z = clamp(b[2], NEAR, FAR);
    const aspect = frame.tanX / frame.tanY;
    const mx = 0.62 + 0.18 * excite;
    const my = 0.55 + 0.15 * excite;
    let x = clamp(b[0], -mx, mx);
    let y = clamp(b[1], -my, my);

    // Off the copy: out of each box, and about a coil's width round it, the shortest way that stays on screen.
    const padY = 0.3;
    const padX = padY / aspect;
    for (let i = 0; i + 3 < avoid.length; i += 4) {
      const x0 = avoid[i] - padX;
      const y0 = avoid[i + 1] - padY;
      const x1 = avoid[i + 2] + padX;
      const y1 = avoid[i + 3] + padY;
      if (x <= x0 || x >= x1 || y <= y0 || y >= y1) continue;
      const left = x0 >= -mx ? (x - x0) * aspect : Infinity;
      const right = x1 <= mx ? (x1 - x) * aspect : Infinity;
      const below = y0 >= -my ? y - y0 : Infinity;
      const above = y1 <= my ? y1 - y : Infinity;
      const best = Math.min(left, right, below, above);
      if (best === Infinity) continue; // no way out on screen: let it pass over
      if (best === left) x = x0;
      else if (best === right) x = x1;
      else if (best === below) y = y0;
      else y = y1;
    }
    unproject(x, y, z, frame, goal);

    // Getting lost (off screen, too near or too far): head home, the more lost the harder.
    for (let k = 0; k < 3; k++) c[k] = head[k] + heading[k] * speed * 0.6;
    let lost = outside(c, frame, 0.72);
    for (let i = 8; i < JOINTS; i += 8) lost += outside(read(joints, i * 3, c), frame, 0.8) * 0.5;
    const g = Math.min(1, lost * 2);
    for (let k = 0; k < 3; k++) goal[k] += (home[k] - goal[k]) * g;

    // Above the floor, and up again if it has sunk low.
    goal[1] = Math.max(goal[1], floor + 1.7 * size);
    if (head[1] < floor + 1.5 * size) goal[1] = Math.max(goal[1], head[1] + 3 * size);
  };

  const hatch = (time: number, light: Vec3, frame: Frame) => {
    born = time;
    head[0] = light[0];
    head[1] = light[1];
    head[2] = light[2];
    // Out toward the circling point, a little toward the camera, curling as it goes.
    circle(time, light, frame, goal);
    for (let k = 0; k < 3; k++) a[k] = goal[k] - head[k];
    normalize(a, frame.right);
    for (let k = 0; k < 3; k++) heading[k] = a[k] * 0.8 - frame.forward[k] * 0.25;
    normalize(heading, frame.right);
    cross(heading, frame.forward, turn);
    normalize(turn, frame.up);
    for (let k = 0; k < 3; k++) turn[k] *= 2.5;
    cross(heading, frame.forward, side);
    normalize(side, frame.right);
    aim[0] = goal[0];
    aim[1] = goal[1];
    aim[2] = goal[2];
    speed = 0;

    newest = 0;
    stored = 1;
    trail.set([head[0], head[1], head[2], side[0], side[1], side[2], 0], 0);
    open.fill(0);
    for (let i = 0; i < JOINTS; i++) {
      joints.set(head, i * 3);
      sides.set(side, i * 3);
      tangents.set(heading, i * 3);
    }
    for (let i = 0; i < FEELERS * FEELER_POINTS; i++) feelers.set(head, i * 3);
  };

  const steer = (dt: number, time: number, frame: Frame) => {
    const age = time - born;
    for (let k = 0; k < 3; k++) a[k] = aim[k] - head[k];
    const distance = Math.max(length(a), 1e-6);
    for (let k = 0; k < 3; k++) a[k] /= distance; // toward the aim

    let want = size * (1.9 + 3.5 * Math.min(1, (distance / (3 * size)) ** 1.3)) * (1 + 0.7 * excite);
    if (age < 2) want = Math.max(want, size * 3.6 * smooth(0, 0.3, age)); // bursting out
    const cos = clamp(dot(heading, a), -1, 1);
    const angle = Math.acos(cos);
    speed += (want * (1 - 0.45 * Math.min(1, angle / 1.6)) - speed) * Math.min(1, dt * 1.8); // slower through tight turns

    // Swing the heading toward the aim, at a limited (and smoothed) rate.
    for (let k = 0; k < 3; k++) b[k] = a[k] - heading[k] * cos;
    if (length(b) < 1e-4) cross(heading, frame.forward, b); // dead ahead or behind: either way
    normalize(b, side);
    const most = 4.5 * (1 + 0.5 * excite);
    const swing = Math.min(most, angle * 3);
    const rate = Math.min(1, dt * (2.6 + 3 * excite));
    for (let k = 0; k < 3; k++) turn[k] += (b[k] * swing - turn[k]) * rate;
    const along = dot(turn, heading);
    for (let k = 0; k < 3; k++) turn[k] -= heading[k] * along;
    let spinning = length(turn);
    if (spinning > most) {
      for (let k = 0; k < 3; k++) turn[k] *= most / spinning;
      spinning = most;
    }
    if (spinning > 1e-6) {
      const step = spinning * dt;
      const cs = Math.cos(step);
      const sn = Math.sin(step) / spinning;
      for (let k = 0; k < 3; k++) heading[k] = heading[k] * cs + turn[k] * sn;
      normalize(heading, frame.right);
    }

    // Back toward the band of depth, and up off the floor.
    const depth = dot(head, frame.forward) - dot(frame.eye, frame.forward);
    const back = depth > FAR ? -Math.min(0.5, (depth - FAR) * 0.4) : depth < NEAR ? Math.min(0.5, (NEAR - depth) * 0.4) : 0;
    if (back) {
      for (let k = 0; k < 3; k++) heading[k] += frame.forward[k] * back * Math.min(1, dt * 2.5);
      normalize(heading, frame.right);
    }
    if (heading[1] < 0) {
      const lowest = -Math.min(1, Math.max(0, ((head[1] - floor) / size - 0.7) / 2.2));
      if (heading[1] < lowest) {
        heading[1] += (lowest - heading[1]) * Math.min(1, dt * 3);
        normalize(heading, frame.right);
      }
    }

    for (let k = 0; k < 3; k++) head[k] += heading[k] * speed * dt;
    head[1] = Math.max(head[1], floor + 0.4 * size);

    // Turn its back to the camera, mostly, and let that roll settle slowly.
    for (let k = 0; k < 3; k++) c[k] = frame.eye[k] - head[k];
    cross(heading, normalize(c, frame.forward), b);
    normalize(b, frame.right);
    d[0] = -heading[2];
    d[1] = 0;
    d[2] = heading[0];
    normalize(d, b);
    if (dot(d, b) < 0) for (let k = 0; k < 3; k++) d[k] = -d[k];
    for (let k = 0; k < 3; k++) b[k] = d[k] * 0.3 + b[k] * 0.7;
    normalize(b, side);
    if (dot(b, side) < 0) for (let k = 0; k < 3; k++) b[k] = -b[k];
    for (let k = 0; k < 3; k++) side[k] += (b[k] - side[k]) * Math.min(1, dt * 1.5);
    const lean = dot(side, heading);
    for (let k = 0; k < 3; k++) side[k] -= heading[k] * lean;
    normalize(side, frame.right);
  };

  /** Lays the joints along the trail, a segment apart, and lets them open as they come out. */
  const follow = (dt: number, time: number) => {
    // Remember where the head has been.
    let at = newest * 7;
    let gap = Math.hypot(head[0] - trail[at], head[1] - trail[at + 1], head[2] - trail[at + 2]);
    if (gap >= SPACING) {
      const travelled = trail[at + 6] + gap;
      newest = (newest + 1) % TRAIL;
      stored = Math.min(stored + 1, TRAIL);
      at = newest * 7;
      trail[at] = head[0];
      trail[at + 1] = head[1];
      trail[at + 2] = head[2];
      trail[at + 3] = side[0];
      trail[at + 4] = side[1];
      trail[at + 5] = side[2];
      trail[at + 6] = travelled;
      gap = 0;
    }
    const tip = trail[at + 6] + gap;

    const grow = 1 - 0.45 * (1 - emerged) ** 2; // it fills out as it comes out
    let entry = newest; // the remembered point just past the joint being placed
    let walked = 1;
    let offset = 0;
    let out = 0;
    for (let i = 0; i < JOINTS; i++) {
      if (i > 0) offset += SEGMENT * size * grow * (1 + 0.08 * Math.sin(time * 1.9 - i * 0.23)); // breathing
      const along = tip - offset;
      const j = i * 3;
      if (along >= trail[at + 6]) {
        // between the newest remembered point and the head
        const f = gap > 1e-9 ? (along - trail[at + 6]) / gap : 1;
        for (let k = 0; k < 3; k++) {
          joints[j + k] = trail[at + k] + (head[k] - trail[at + k]) * f;
          sides[j + k] = trail[at + 3 + k] + (side[k] - trail[at + 3 + k]) * f;
        }
      } else {
        while (walked < stored) {
          const previous = (entry - 1 + TRAIL) % TRAIL;
          if (trail[previous * 7 + 6] <= along) break;
          entry = previous;
          walked++;
        }
        const e = entry * 7;
        if (walked >= stored) {
          for (let k = 0; k < 3; k++) {
            joints[j + k] = trail[e + k]; // not out yet: where it was born
            sides[j + k] = trail[e + 3 + k];
          }
        } else {
          const p = ((entry - 1 + TRAIL) % TRAIL) * 7;
          const f = (along - trail[p + 6]) / Math.max(trail[e + 6] - trail[p + 6], 1e-9);
          for (let k = 0; k < 3; k++) {
            joints[j + k] = trail[p + k] + (trail[e + k] - trail[p + k]) * f;
            sides[j + k] = trail[p + 3 + k] + (trail[e + 3 + k] - trail[p + 3 + k]) * f;
          }
        }
      }
      const opened = clamp(along / (0.6 * size * grow), 0, 1);
      open[i] = opened < open[i] ? opened : Math.min(opened, open[i] + dt * 2.2);
      out += clamp(along / (0.15 * size * grow) + 0.5, 0, 1);
    }
    emerged = out / JOINTS;

    // Each joint's tangent (toward the head) and side axis, square to it.
    centre[0] = centre[1] = centre[2] = 0;
    for (let i = 0; i < JOINTS; i++) {
      const j = i * 3;
      const ahead = Math.max(i - 1, 0) * 3;
      const behind = Math.min(i + 1, JOINTS - 1) * 3;
      for (let k = 0; k < 3; k++) a[k] = joints[ahead + k] - joints[behind + k];
      normalize(a, i ? read(tangents, j - 3, b) : heading);
      tangents.set(a, j);
      read(sides, j, c);
      const lean = dot(c, a);
      for (let k = 0; k < 3; k++) c[k] -= a[k] * lean;
      normalize(c, i ? read(sides, j - 3, b) : side);
      sides.set(c, j);
      for (let k = 0; k < 3; k++) centre[k] += joints[j + k] / JOINTS;
    }
    return grow;
  };

  /** The antennae trail back from the head, the streamers from the tail; stiff at the root, loose at the tip. */
  const feel = (dt: number, grow: number) => {
    for (let f = 0; f < FEELERS; f++) {
      const sign = f % 2 ? -1 : 1;
      const front = f < 2;
      const j = (front ? 1 : JOINTS - 1) * 3;
      read(tangents, j, a);
      read(sides, j, b);
      const link = (front ? 0.16 : 0.1) * size * grow;
      const base = f * FEELER_POINTS * 3;
      for (let k = 0; k < 3; k++) {
        feelers[base + k] = joints[j + k] + (front ? b[k] * sign * 0.1 * size : 0);
        c[k] = front ? a[k] * 0.15 + b[k] * sign : -a[k] * 0.8 + b[k] * sign * 0.4; // the first link
        d[k] = front ? -a[k] * 0.6 + b[k] * sign * 0.8 : -a[k] * 0.9 + b[k] * sign * 0.3; // where it rests
      }
      normalize(c, b);
      normalize(d, b);
      for (let k = 0; k < 3; k++) feelers[base + 3 + k] = feelers[base + k] + c[k] * link;
      for (let n = 2; n < FEELER_POINTS; n++) {
        const p = base + n * 3;
        const stiff = Math.min(1, dt * (22 * (1 - n / FEELER_POINTS) ** 1.5 + 2));
        const relax = Math.min(1, dt * 3);
        for (let k = 0; k < 3; k++) {
          a[k] = feelers[p - 3 + k] - feelers[p - 6 + k]; // the link before
          c[k] = feelers[p + k] - feelers[p - 3 + k]; // this link, where it was
        }
        normalize(a, d);
        normalize(c, a);
        for (let k = 0; k < 3; k++) c[k] += (a[k] - c[k]) * stiff;
        normalize(c, a);
        for (let k = 0; k < 3; k++) c[k] += (d[k] - c[k]) * relax;
        normalize(c, d);
        for (let k = 0; k < 3; k++) feelers[p + k] = feelers[p - 3 + k] + c[k] * link;
      }
    }
  };

  const pack = () => {
    const row = JOINTS * 4;
    for (let i = 0; i < JOINTS; i++) {
      const j = i * 3;
      const o = i * 4;
      data[o] = joints[j];
      data[o + 1] = joints[j + 1];
      data[o + 2] = joints[j + 2];
      data[o + 3] = open[i];
      data[row + o] = sides[j];
      data[row + o + 1] = sides[j + 1];
      data[row + o + 2] = sides[j + 2];
      data[row * 2 + o] = tangents[j];
      data[row * 2 + o + 1] = tangents[j + 1];
      data[row * 2 + o + 2] = tangents[j + 2];
    }
    for (let f = 0; f < FEELERS; f++) {
      const shown = open[f < 2 ? 1 : JOINTS - 1];
      for (let n = 0; n < FEELER_POINTS; n++) {
        const o = row * (3 + f) + n * 4;
        const p = (f * FEELER_POINTS + n) * 3;
        data[o] = feelers[p];
        data[o + 1] = feelers[p + 1];
        data[o + 2] = feelers[p + 2];
        data[o + 3] = shown;
      }
    }
  };

  return {
    /** The texture's contents (JOINTS × ROWS, RGBA), refreshed by step(). */
    data,
    /** The middle of the body, for depth cues. */
    centre,
    get hatched() {
      return born >= 0;
    },
    get emerged() {
      return emerged;
    },
    get beat() {
      return beat;
    },
    get swim() {
      return swim;
    },
    /** Born at the lamp, swimming out of it. */
    hatch,
    /** Advances `dt` seconds; `avoid` are boxes on screen to keep clear (see Stage), `home` a safe place to head for. */
    step(dt: number, time: number, light: Vec3, frame: Frame, avoid: number[], home: Vec3) {
      // Excited by a lamp that darts about: quick to rise, slow to calm down.
      if (lightKnown && dt > 0) {
        const darting = Math.min(1, Math.hypot(light[0] - lastLight[0], light[1] - lastLight[1], light[2] - lastLight[2]) / dt / size / 2.5);
        excite += (darting - excite) * Math.min(1, dt * (darting > excite ? 8 : 0.7));
      }
      lastLight[0] = light[0];
      lastLight[1] = light[1];
      lastLight[2] = light[2];
      lightKnown = true;
      if (born < 0 || dt <= 0) return;

      if (time > nextFlip) {
        if (nextFlip > 0) spinTo = -spinTo; // and now and then, the other way round
        nextFlip = time + 5 + Math.random() * 6;
      }
      spin += (spinTo - spin) * Math.min(1, dt * 1.2);
      phase += dt * (0.75 + 0.3 * Math.sin(time * 0.17) + 0.7 * excite) * spin;
      circle(time, light, frame, goal);
      frameGoal(frame, avoid, home);
      const ease = Math.min(1, dt * (3.2 + 5 * excite));
      for (let k = 0; k < 3; k++) aim[k] += (goal[k] - aim[k]) * ease;

      steer(dt, time, frame);
      const grow = follow(dt, time);
      feel(dt, grow);
      swim += (Math.min(1, speed / (5 * size)) - swim) * Math.min(1, dt * 2);
      beat += dt * (0.7 + 1.3 * swim);
      pack();
    },
  };
}
