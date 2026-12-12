/*
 * How the intro's bubbles move: a flock (boids) living in a slice of the camera's view. Each bubble
 * steers by its neighbours (keep a little apart, match their heading, stay with them), drifts on slow
 * currents after one of three wandering targets, swerves out of the light's way, and is held inside
 * the view and above the water. Afterwards, overlapping bubbles are pushed apart so none intersect.
 * Neighbours are found through a grid over the flock, rebuilt every step.
 */

import type { Vec3 } from "@/lib/lamp/stage";

/** The resting camera and the slice of its view (a depth range) that the bubbles live in. */
export type Volume = {
  eye: Vec3;
  right: Vec3;
  up: Vec3;
  forward: Vec3;
  tanHalf: number;
  aspect: number;
  near: number;
  far: number;
  waterY: number;
};

const CRUISE = 0.5; // world units a second
const SIGHT = 0.8; // how far a bubble sees its neighbours
const MAX_NEIGHBOURS = 18;
const SEPARATION = 0.12;
const ALIGNMENT = 0.9;
const COHESION = 0.45;
const WANDER = 0.5; // pull of the wandering targets
const CURRENTS = 0.3;
const STEER = 1.2; // most a bubble can change course by itself, units/s²
const HOLD = 4; // spring that keeps bubbles inside the volume
const PUSH_RADIUS = 1.5; // the light clears a hole about this wide
const PUSH = 4;
const LURE = 0.35; // how far the wandering targets lean toward the light (0-1)
const GAP = 0.004; // space left between touching bubbles
const MAX_CELLS = 48; // per side of the grid

/** Small, fast, seeded random numbers (mulberry32), so the swarm starts the same way every visit. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Flock = ReturnType<typeof createFlock>;

export function createFlock(count: number, baseRadius: number, volume: Volume, seed = 1453) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const radius = new Float32Array(count);
  /** x, y, z, radius per bubble: the instance data the renderer draws from. */
  const data = new Float32Array(count * 4);
  const targets = new Float32Array(9);

  const rand = random(seed);
  let maxRadius = 0;
  for (let i = 0; i < count; i++) {
    radius[i] = baseRadius * (0.5 + rand() ** 1.7); // mostly small, a few large
    maxRadius = Math.max(maxRadius, radius[i]);
    const { eye, right, up, forward, tanHalf, aspect, near, far, waterY } = volume;
    const depth = near + 0.3 + (far - near - 0.6) * rand();
    const x = (rand() * 2 - 1) * depth * tanHalf * aspect * 0.8;
    const y = (rand() * 2 - 1) * depth * tanHalf * 0.8;
    for (let a = 0; a < 3; a++) pos[i * 3 + a] = eye[a] + forward[a] * depth + right[a] * x + up[a] * y;
    pos[i * 3 + 1] = Math.max(pos[i * 3 + 1], waterY + 0.35);
    const heading = rand() * Math.PI * 2;
    vel[i * 3] = Math.cos(heading) * CRUISE;
    vel[i * 3 + 1] = (rand() - 0.5) * 0.2 * CRUISE;
    vel[i * 3 + 2] = Math.sin(heading) * CRUISE * 0.5;
  }

  // The grid: a box over the flock cut into cells, and the bubbles sorted by cell (a counting sort).
  const cellOf = new Int32Array(count);
  const items = new Int32Array(count);
  let start = new Int32Array(1025);
  let fill = new Int32Array(1024);
  let minX = 0, minY = 0, minZ = 0, inv = 1, nx = 1, ny = 1, nz = 1;

  function buildGrid(cell: number) {
    minX = minY = minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < count; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    // Bigger cells if the flock is spread wide: still correct, just more to check per cell.
    const size = Math.max(cell, (maxX - minX) / MAX_CELLS, (maxY - minY) / MAX_CELLS, (maxZ - minZ) / MAX_CELLS);
    inv = 1 / size;
    nx = Math.floor((maxX - minX) * inv) + 1;
    ny = Math.floor((maxY - minY) * inv) + 1;
    nz = Math.floor((maxZ - minZ) * inv) + 1;
    const cells = nx * ny * nz;
    if (fill.length < cells) {
      start = new Int32Array(cells * 2 + 1);
      fill = new Int32Array(cells * 2);
    }
    start.fill(0, 0, cells + 1);
    for (let i = 0; i < count; i++) {
      const c =
        (Math.floor((pos[i * 3 + 2] - minZ) * inv) * ny + Math.floor((pos[i * 3 + 1] - minY) * inv)) * nx +
        Math.floor((pos[i * 3] - minX) * inv);
      cellOf[i] = c;
      start[c + 1]++;
    }
    for (let c = 0; c < cells; c++) start[c + 1] += start[c];
    fill.set(start.subarray(0, cells));
    for (let i = 0; i < count; i++) items[fill[cellOf[i]]++] = i;
  }

  let lowestGap = Infinity;
  let lowestX = 0;
  let lowestZ = 0;

  /** Advances the flock by `dt` seconds; `time` drives the wandering targets and currents. */
  function step(dt: number, time: number, light: Vec3, cameraForward: Vec3) {
    const { eye, right, up, forward, tanHalf, aspect, near, far, waterY } = volume;
    const mid = (near + far) / 2;
    const hx = mid * tanHalf * aspect * 0.8;
    const hy = mid * tanHalf * 0.8;
    const hz = (far - near) * 0.3;
    // Three targets wander through the middle of the volume; each bubble follows one of them.
    for (let f = 0; f < 3; f++) {
      const t = time * 0.16 + f * 2.1;
      const a = (Math.sin(t * 1.3 + f) * 0.62 + 0.12) * hx;
      const b = (Math.sin(t * 1.7 + 1.2 + f * 0.7) * 0.3 + 0.14) * hy;
      const c = mid + Math.sin(t * 0.9 + 2.3 + f * 1.9) * hz;
      // Drawn toward the light a little, like moths, though it pushes them back when they get close.
      for (let k = 0; k < 3; k++) {
        const wandering = eye[k] + forward[k] * c + right[k] * a + up[k] * b;
        targets[f * 3 + k] = wandering + (light[k] - wandering) * LURE;
      }
    }

    buildGrid(SIGHT);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const px = pos[i3], py = pos[i3 + 1], pz = pos[i3 + 2];

      // Neighbours within sight: their average heading and position, and a push from the closest.
      let n = 0;
      let avx = 0, avy = 0, avz = 0, apx = 0, apy = 0, apz = 0, sx = 0, sy = 0, sz = 0;
      const cx = Math.floor((px - minX) * inv), cy = Math.floor((py - minY) * inv), cz = Math.floor((pz - minZ) * inv);
      search: for (let z = Math.max(cz - 1, 0); z <= Math.min(cz + 1, nz - 1); z++) {
        for (let y = Math.max(cy - 1, 0); y <= Math.min(cy + 1, ny - 1); y++) {
          for (let x = Math.max(cx - 1, 0); x <= Math.min(cx + 1, nx - 1); x++) {
            const c = (z * ny + y) * nx + x;
            for (let m = start[c]; m < start[c + 1]; m++) {
              const j = items[m];
              if (j === i) continue;
              const j3 = j * 3;
              const dx = px - pos[j3], dy = py - pos[j3 + 1], dz = pz - pos[j3 + 2];
              const d2 = dx * dx + dy * dy + dz * dz;
              if (d2 > SIGHT * SIGHT) continue;
              n++;
              avx += vel[j3];
              avy += vel[j3 + 1];
              avz += vel[j3 + 2];
              apx += pos[j3];
              apy += pos[j3 + 1];
              apz += pos[j3 + 2];
              const close = (radius[i] + radius[j]) * 4;
              if (d2 < close * close) {
                const k = 1 / (d2 + 1e-3);
                sx += dx * k;
                sy += dy * k;
                sz += dz * k;
              }
              if (n >= MAX_NEIGHBOURS) break search;
            }
          }
        }
      }

      let ax = sx * SEPARATION, ay = sy * SEPARATION, az = sz * SEPARATION;
      if (n > 0) {
        ax += (avx / n - vel[i3]) * ALIGNMENT + (apx / n - px) * COHESION;
        ay += (avy / n - vel[i3 + 1]) * ALIGNMENT + (apy / n - py) * COHESION;
        az += (avz / n - vel[i3 + 2]) * ALIGNMENT + (apz / n - pz) * COHESION;
      }

      // Wander after this bubble's target, harder the further it has strayed.
      const target = (i % 3) * 3;
      let tx = targets[target] - px, ty = targets[target + 1] - py, tz = targets[target + 2] - pz;
      const td = Math.hypot(tx, ty, tz) + 1e-6;
      const pull = (0.12 + Math.max(0, td - 0.7) * 0.45) * WANDER;
      ax += (tx / td) * pull;
      ay += (ty / td) * pull;
      az += (tz / td) * pull;

      // Slow currents, so the swarm never settles into a pattern.
      const t = time;
      ax += (Math.sin(0.9 * py + 0.35 * t) + Math.sin(0.7 * pz - 0.25 * t + 1.3)) * CURRENTS * 0.5;
      ay += (Math.sin(0.8 * pz + 0.3 * t + 0.5) * 0.6 + Math.sin(1.1 * px - 0.2 * t) * 0.4) * CURRENTS * 0.5;
      az += (Math.sin(1.0 * px - 0.32 * t + 2.1) + Math.sin(0.6 * py + 0.27 * t + 0.4)) * CURRENTS * 0.5;

      const a = Math.hypot(ax, ay, az);
      if (a > STEER) {
        ax *= STEER / a;
        ay *= STEER / a;
        az *= STEER / a;
      }

      // Swerve out of the light's way: push across the line from the camera, so a clear hole opens
      // around it on screen. Bubbles well in front of the light are left alone and glow from behind.
      tx = px - light[0];
      ty = py - light[1];
      tz = pz - light[2];
      const along = tx * cameraForward[0] + ty * cameraForward[1] + tz * cameraForward[2];
      if (along > -1.1) {
        const qx = tx - cameraForward[0] * along, qy = ty - cameraForward[1] * along, qz = tz - cameraForward[2] * along;
        const q = Math.hypot(qx, qy, qz);
        if (q < PUSH_RADIUS) {
          const fall = 1 - (q * q) / (PUSH_RADIUS * PUSH_RADIUS);
          const ahead = Math.min(1, Math.max(0, (along + 1.1) / 0.9));
          const k = (PUSH * fall * fall * ahead) / Math.max(q, 0.1);
          ax += qx * k;
          ay += qy * k;
          az += qz * k;
        }
      }

      // Stay inside the view (as seen by the resting camera) and above the water.
      const ox = px - eye[0], oy = py - eye[1], oz = pz - eye[2];
      const depth = ox * forward[0] + oy * forward[1] + oz * forward[2];
      const sideways = ox * right[0] + oy * right[1] + oz * right[2];
      const upward = ox * up[0] + oy * up[1] + oz * up[2];
      const limitX = Math.max(depth, near) * tanHalf * aspect * 0.92;
      const limitY = Math.max(depth, near) * tanHalf;
      let hxv = 0, hyv = 0, hdv = 0;
      if (sideways > limitX) hxv = limitX - sideways;
      else if (sideways < -limitX) hxv = -limitX - sideways;
      if (upward > limitY * 0.72) hyv = limitY * 0.72 - upward; // clear of the top edge (and the site's header)
      else if (upward < -limitY * 0.9) hyv = -limitY * 0.9 - upward;
      if (depth < near) hdv = near - depth;
      else if (depth > far) hdv = far - depth;
      ax += (right[0] * hxv + up[0] * hyv + forward[0] * hdv) * HOLD;
      ay += (right[1] * hxv + up[1] * hyv + forward[1] * hdv) * HOLD;
      az += (right[2] * hxv + up[2] * hyv + forward[2] * hdv) * HOLD;
      const floor = waterY + 0.14 - (py - radius[i]);
      if (floor > 0) ay += floor * 8;

      let vx = vel[i3] + ax * dt, vy = vel[i3 + 1] + ay * dt, vz = vel[i3 + 2] + az * dt;
      const speed = Math.hypot(vx, vy, vz) + 1e-6;
      const clamped = Math.min(CRUISE * 2.6, Math.max(CRUISE * 0.6, speed)); // fast enough to clear the light
      vx *= clamped / speed;
      vy *= clamped / speed;
      vz *= clamped / speed;
      vel[i3] = vx;
      vel[i3 + 1] = vy;
      vel[i3 + 2] = vz;
      pos[i3] = px + vx * dt;
      pos[i3 + 1] = py + vy * dt;
      pos[i3 + 2] = pz + vz * dt;
    }

    relax(2);

    lowestGap = Infinity;
    for (let i = 0; i < count; i++) {
      data[i * 4] = pos[i * 3];
      data[i * 4 + 1] = pos[i * 3 + 1];
      data[i * 4 + 2] = pos[i * 3 + 2];
      data[i * 4 + 3] = radius[i];
      const gap = pos[i * 3 + 1] - radius[i] - waterY;
      if (gap < lowestGap) {
        lowestGap = gap;
        lowestX = pos[i * 3];
        lowestZ = pos[i * 3 + 2];
      }
    }
  }

  /** Pushes overlapping bubbles apart (the bigger one moves less), a few passes. */
  function relax(passes: number) {
    for (let pass = 0; pass < passes; pass++) {
      buildGrid(maxRadius * 2 + GAP);
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const cx = Math.floor((pos[i3] - minX) * inv), cy = Math.floor((pos[i3 + 1] - minY) * inv), cz = Math.floor((pos[i3 + 2] - minZ) * inv);
        for (let z = Math.max(cz - 1, 0); z <= Math.min(cz + 1, nz - 1); z++) {
          for (let y = Math.max(cy - 1, 0); y <= Math.min(cy + 1, ny - 1); y++) {
            for (let x = Math.max(cx - 1, 0); x <= Math.min(cx + 1, nx - 1); x++) {
              const c = (z * ny + y) * nx + x;
              for (let m = start[c]; m < start[c + 1]; m++) {
                const j = items[m];
                if (j <= i) continue;
                const j3 = j * 3;
                const dx = pos[j3] - pos[i3], dy = pos[j3 + 1] - pos[i3 + 1], dz = pos[j3 + 2] - pos[i3 + 2];
                const min = radius[i] + radius[j] + GAP;
                const d2 = dx * dx + dy * dy + dz * dz;
                if (d2 >= min * min) continue;
                const d = Math.sqrt(d2) + 1e-6;
                const push = (min - d) / d;
                const wi = radius[j] / (radius[i] + radius[j]);
                const wj = 1 - wi;
                pos[i3] -= dx * push * wi;
                pos[i3 + 1] -= dy * push * wi;
                pos[i3 + 2] -= dz * push * wi;
                pos[j3] += dx * push * wj;
                pos[j3 + 1] += dy * push * wj;
                pos[j3 + 2] += dz * push * wj;
              }
            }
          }
        }
      }
    }
  }

  return {
    count,
    data,
    step,
    /** The bubble that comes closest to the water, for ripples. */
    lowest: () => ({ gap: lowestGap, x: lowestX, z: lowestZ }),
  };
}
