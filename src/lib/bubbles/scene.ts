import { createHalfTarget, FULLSCREEN_VERTEX, link, uniforms, UPSCALE } from "@/lib/lamp/gl";
import { createGovernor, dot, orbit, smoothstep, type SceneOptions, type Vec3, type View } from "@/lib/lamp/stage";
import type { ShaderRenderer } from "@/lib/shader-canvas";
import { createFlock, type Volume } from "./flock";
import { BACKGROUND, BUBBLE_FRAGMENT, BUBBLE_VERTEX, RIPPLES } from "./shaders";

/*
 * The intro's scene: glass bubbles flocking over dark water, lit by a blue lamp that follows the
 * pointer (and wanders on its own when the pointer is still or there is none). On the way in, the
 * camera eases forward while the lamp catches. Plugs into useShaderCanvas, which decides when frames run.
 */

const WATER = -0.9;
const FOCUS: Vec3 = [0, -0.36, 0];
const FOV = 0.82; // vertical, radians; widened on portrait screens
const DISTANCE = 5.6;
const DOLLY_FROM = 8.4; // where the camera starts, easing in over DOLLY seconds
const DOLLY = 3.4;
const ELEVATION = -0.0435; // the camera looks up a touch, from just above the water (radians)
const TURN = 0.09; // how far the camera turns with the pointer (radians)
const LAMP: Vec3 = [0.3, 0.52, 1]; // linear RGB, the site's accent blue
const GLASS: Vec3 = [1.12, 0.035, 0.72]; // index of refraction, its spread across colours, clarity
const SPRING = 48; // the lamp chasing its target: stiffness and damping (a touch of overshoot)
const DAMPING = 10;
const IDLE = 2500; // ms without pointer movement before the lamp wanders off on its own
const MAX_DPR = 1.5; // the scene is soft; past this, sharper isn't worth the pixels
const MAX_PIXELS = 2_600_000;

const UNIFORMS = [
  "uResolution",
  "uEye",
  "uCamera",
  "uTan",
  "uPixel",
  "uTime",
  "uLight",
  "uLamp",
  "uWater",
  "uRipples",
  "uMirror",
  "uGlass",
  "uSky",
  "uScale",
] as const;

export async function createBubbleScene(
  canvas: HTMLCanvasElement,
  { stage, onLight }: SceneOptions,
): Promise<ShaderRenderer | null> {
  const { pointer } = stage;
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    failIfMajorPerformanceCaveat: true, // software rendering would cost more than it's worth
  });
  if (!gl || gl.isContextLost()) return null;

  const programs = await link(
    gl,
    [
      [FULLSCREEN_VERTEX, BACKGROUND],
      [FULLSCREEN_VERTEX, UPSCALE],
      [BUBBLE_VERTEX, BUBBLE_FRAGMENT],
    ],
    "intro",
  );
  if (!programs) return null;
  const [sky, upscale, glass] = programs.map((program) => ({ program, uniform: uniforms(gl, program, UNIFORMS) }));

  // Size: device pixels up to MAX_DPR, fewer if frames run late (`quality`), never above MAX_PIXELS.
  const governor = createGovernor();
  let cssWidth = 1;
  let cssHeight = 1;
  let tanX = 1;
  let tanY = 1;
  const rest = orbit(FOCUS, 0, ELEVATION, DISTANCE);
  const volume: Volume = { ...rest, tanHalf: 1, aspect: 1, near: DISTANCE - 2.2, far: DISTANCE + 2.6, waterY: WATER };

  const fit = () => {
    const rect = canvas.getBoundingClientRect();
    cssWidth = Math.max(1, rect.width);
    cssHeight = Math.max(1, rect.height);
    let scale = Math.min(devicePixelRatio || 1, MAX_DPR) * governor.quality;
    const pixels = cssWidth * cssHeight * scale * scale;
    if (pixels > MAX_PIXELS) scale *= Math.sqrt(MAX_PIXELS / pixels);
    const width = Math.max(1, Math.round(cssWidth * scale));
    const height = Math.max(1, Math.round(cssHeight * scale));
    const aspect = width / height;
    tanY = Math.tan(FOV / 2) / (aspect < 1 ? Math.sqrt(Math.max(aspect, 0.4)) : 1);
    tanX = tanY * aspect;
    volume.tanHalf = tanY;
    volume.aspect = aspect;
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  fit();

  // The swarm, settled for a moment before it's first seen.
  const count = cssWidth < 640 ? 110 : 190;
  const flock = createFlock(count, 0.1, volume);
  for (let i = 0; i < 36; i++) flock.step(1 / 24, i / 24 - 1.5, [0, 50, 0], rest.forward);

  const buffer = gl.createBuffer();
  const bubbles = gl.createVertexArray();
  gl.bindVertexArray(bubbles);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, count * 16, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
  gl.vertexAttribDivisor(0, 1);
  const none = gl.createVertexArray(); // the full-canvas triangle needs no attributes
  gl.bindVertexArray(null);

  // The sky and water, at half resolution.
  const half = createHalfTarget(gl);

  // Bubbles are drawn far to near, so the nearer glass lies over the farther.
  const order = Uint16Array.from({ length: count }, (_, i) => i);
  const distance = new Float32Array(count);
  const sorted = new Float32Array(count * 4);

  const camera = new Float32Array(9);
  const ripples = new Float32Array(RIPPLES * 4);
  let nextRipple = 0;
  const ripple = (x: number, z: number, strength: number, time: number) => {
    ripples.set([x, z, time, strength], nextRipple * 4);
    nextRipple = (nextRipple + 1) % RIPPLES;
  };

  // The lamp: a spring chasing a target, which blends from its own wandering path to the pointer.
  const light: Vec3 = [0, 0, 0];
  const velocity: Vec3 = [0, 0, 0];
  const target: Vec3 = [0, 0, 0];
  const aimed: Vec3 = [0, 0, 0];
  let follow = 0; // 0 = wandering, 1 = on the pointer
  let yaw = 0;
  let pitch = ELEVATION;

  /** A slow figure through the middle of the view, at the swarm's depth. */
  const wander = (time: number, out: Vec3) => {
    const t = time * 0.2;
    const hy = DISTANCE * tanY;
    const x = Math.sin(t * 1.3 + 0.6) * hy * volume.aspect * 0.5;
    const y = Math.sin(t * 1.7 + 0.9) * hy * 0.28 + hy * 0.02;
    const z = DISTANCE + Math.sin(t * 0.9 + 2.1) * 0.9;
    for (let k = 0; k < 3; k++) out[k] = rest.eye[k] + rest.forward[k] * z + rest.right[k] * x + rest.up[k] * y;
  };
  /** Where a ray from the camera through (x, y) on screen crosses `depth` (a plane facing the resting camera). */
  const onScreen = (view: View, x: number, y: number, depth: Vec3 | null, out: Vec3) => {
    const d: Vec3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) d[k] = view.right[k] * x * tanX + view.up[k] * y * tanY + view.forward[k];
    let t: number;
    if (depth) {
      t = (dot(depth, rest.forward) - dot(view.eye, rest.forward)) / dot(d, rest.forward);
    } else {
      if (d[1] >= -0.02) return false; // the water plane, which it has to be looking down at
      t = (WATER - view.eye[1]) / d[1];
    }
    for (let k = 0; k < 3; k++) out[k] = view.eye[k] + d[k] * t;
    return true;
  };
  wander(0, light);

  let last = 0;
  let nextDrop = 1.5;
  let lastTouch = -1;
  let lastSkim = -1;

  const draw = (time: number) => {
    const dt = Math.min(Math.max(time - last, 0), 0.05);
    last = time;

    if (governor.tick(time)) fit(); // frames running late for a while: draw fewer pixels
    const now = performance.now();

    // The way in: the camera eases forward while the lamp catches, flaring for a moment.
    const arrive = 1 - (1 - Math.min(time / DOLLY, 1)) ** 3;
    const power = smoothstep(0.3, 2.2, time) * (1 + 0.3 * Math.exp(-(((time - 1.5) / 0.4) ** 2)));

    const active = pointer.movedAt > 0 && now - pointer.movedAt < IDLE;
    follow += ((active ? 1 : 0) - follow) * (1 - Math.exp(-dt * (active ? 4 : 0.8)));
    yaw += (pointer.x * TURN * follow - yaw) * (1 - Math.exp(-dt * 2.5));
    pitch += (ELEVATION + pointer.y * TURN * 0.25 * follow - pitch) * (1 - Math.exp(-dt * 2.5)); // up: rise
    const view = orbit(FOCUS, yaw, pitch, DOLLY_FROM + (DISTANCE - DOLLY_FROM) * arrive);

    wander(time, target);
    if (follow > 0.001 && onScreen(view, pointer.x, pointer.y, FOCUS, aimed)) {
      for (let k = 0; k < 3; k++) target[k] += (aimed[k] - target[k]) * follow;
    }
    for (let step = 0; step < 3; step++) {
      const h = dt / 3;
      for (let k = 0; k < 3; k++) {
        velocity[k] += (SPRING * (target[k] - light[k]) - DAMPING * velocity[k]) * h;
        light[k] += velocity[k] * h;
      }
    }
    if (light[1] < WATER + 0.22) {
      light[1] = WATER + 0.22; // skims the water, never dips in
      velocity[1] = Math.max(velocity[1], 0);
    }

    if (dt > 0) {
      flock.step(dt, time, light, view.forward);

      // Rings on the water: where a bubble dips low, under the lamp skimming it, and now and then a drop.
      const low = flock.lowest();
      if (low.gap < 0.05 && time - lastTouch > 0.4) {
        ripple(low.x, low.z, 0.9, time);
        lastTouch = time;
      }
      const skim = light[1] - WATER;
      if (skim < 0.55 && time - lastSkim > 0.45) {
        ripple(light[0], light[2], Math.min(1.2, (0.6 - skim) * 2.2), time);
        lastSkim = time;
      }
      if (time > nextDrop) {
        const drop: Vec3 = [0, 0, 0];
        if (onScreen(rest, Math.random() * 1.7 - 0.85, -0.25 - Math.random() * 0.7, null, drop)) {
          ripple(drop[0], drop[2], 0.3 + Math.random() * 0.4, time);
        }
        nextDrop = time + 1.4 + Math.random() * 2.6;
      }
    }

    for (let i = 0; i < count; i++) {
      const x = flock.data[i * 4] - view.eye[0];
      const y = flock.data[i * 4 + 1] - view.eye[1];
      const z = flock.data[i * 4 + 2] - view.eye[2];
      distance[i] = x * x + y * y + z * z;
    }
    order.sort((a, b) => distance[b] - distance[a]);
    for (let n = 0; n < count; n++) {
      const i = order[n] * 4;
      sorted[n * 4] = flock.data[i];
      sorted[n * 4 + 1] = flock.data[i + 1];
      sorted[n * 4 + 2] = flock.data[i + 2];
      sorted[n * 4 + 3] = flock.data[i + 3];
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted);

    camera.set(view.right, 0);
    camera.set(view.up, 3);
    camera.set(view.forward, 6);
    const shared = (u: (typeof sky)["uniform"], scale = 1) => {
      gl.uniform2f(u.uResolution, canvas.width * scale, canvas.height * scale);
      gl.uniform3fv(u.uEye, view.eye);
      gl.uniformMatrix3fv(u.uCamera, false, camera);
      gl.uniform2f(u.uTan, tanX, tanY);
      gl.uniform1f(u.uPixel, (2 * tanY) / (canvas.height * scale));
      gl.uniform1f(u.uTime, time);
      gl.uniform3fv(u.uLight, light);
      gl.uniform3f(u.uLamp, LAMP[0] * power, LAMP[1] * power, LAMP[2] * power);
      gl.uniform1f(u.uWater, WATER);
      gl.uniform4fv(u.uRipples, ripples);
    };

    // Half resolution: the sky and water, then the bubbles' reflections over them.
    half.size(canvas.width, canvas.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, half.framebuffer);
    gl.viewport(0, 0, half.width, half.height);
    gl.disable(gl.BLEND);
    gl.useProgram(sky.program);
    shared(sky.uniform, 0.5);
    gl.bindVertexArray(none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // premultiplied
    gl.useProgram(glass.program);
    shared(glass.uniform, 0.5);
    gl.uniform3fv(glass.uniform.uGlass, GLASS);
    gl.uniform1f(glass.uniform.uMirror, 1);
    gl.bindVertexArray(bubbles);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);

    // Full resolution: that, scaled up, and the bubbles over it.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(upscale.program);
    gl.bindTexture(gl.TEXTURE_2D, half.texture);
    gl.uniform1i(upscale.uniform.uSky, 0);
    gl.uniform2f(upscale.uniform.uScale, 1 / (half.width * 2), 1 / (half.height * 2));
    gl.bindVertexArray(none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.useProgram(glass.program);
    shared(glass.uniform);
    gl.uniform3fv(glass.uniform.uGlass, GLASS);
    gl.uniform1f(glass.uniform.uMirror, 0);
    gl.bindVertexArray(bubbles);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.bindVertexArray(null);

    if (onLight) {
      const v: Vec3 = [light[0] - view.eye[0], light[1] - view.eye[1], light[2] - view.eye[2]];
      const depth = dot(v, view.forward);
      onLight(
        (dot(v, view.right) / depth / tanX / 2 + 0.5) * cssWidth,
        (0.5 - dot(v, view.up) / depth / tanY / 2) * cssHeight,
        Math.min(power, 1),
      );
    }
  };

  return {
    draw,
    fit,
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(bubbles);
      gl.deleteVertexArray(none);
      half.dispose();
      for (const program of programs) gl.deleteProgram(program);
    },
  };
}
