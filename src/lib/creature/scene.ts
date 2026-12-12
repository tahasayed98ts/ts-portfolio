import { createHalfTarget, FULLSCREEN_VERTEX, link, uniforms, UPSCALE } from "@/lib/lamp/gl";
import { createGovernor, dot, orbit, smoothstep, type SceneOptions, type Vec3, type View } from "@/lib/lamp/stage";
import type { ShaderRenderer } from "@/lib/shader-canvas";
import { createCreature, FEELER_POINTS, FEELERS, JOINTS, ROWS, type Frame } from "./body";
import {
  BACKGROUND,
  BODY_FRAGMENT,
  BODY_VERTEX,
  DUST_FRAGMENT,
  DUST_VERTEX,
  STRAND_FRAGMENT,
  STRAND_VERTEX,
} from "./shaders";

/*
 * The scene under the overview: a glass creature that hatches out of the lamp once the section is in
 * view, then swims round it over a dark, polished floor, among drifting specks. The lamp follows the
 * pointer (and wanders on its own when the pointer is still or there is none); dart it about and the
 * creature gets excited. Plugs into useShaderCanvas, which decides when frames run.
 */

const FLOOR = -1.7;
const SIZE = 0.68; // the creature's scale: it's about seven of these long
const FOCUS: Vec3 = [0, 0.1, 0];
const FOV = 0.82; // vertical, radians; widened on portrait screens
const DISTANCE = 6;
const ELEVATION = 0.05; // the camera looks down a touch (radians)
const TURN = 0.07; // how far the camera turns with the pointer (radians)
const LAMP: Vec3 = [0.3, 0.52, 1]; // linear RGB, the site's accent blue
const SPRING = 40; // the lamp chasing its target: stiffness and damping
const DAMPING = 9.5;
const IDLE = 2500; // ms without pointer movement before the lamp wanders off on its own
const BIRTH = 0.4; // seconds from the section being seen to the creature hatching
const MAX_DPR = 1.5;
const MAX_PIXELS = 2_600_000;
const FIRST_LEG = 1; // the joints that grow legs
const LEGGED = 52;

/** How finely the creature is built: rings per joint and quads round them, legs per joint, quads along each. */
type Detail = { rings: number; sides: number; ribs: number; sections: number; inner: boolean; feelers: boolean };
const FULL: Detail = { rings: 4, sides: 16, ribs: 8, sections: 12, inner: true, feelers: true };
const SMALL: Detail = { rings: 3, sides: 12, ribs: 6, sections: 9, inner: true, feelers: true };
/** Its reflection: blurred and faint, so much coarser (same legs, so they line up). */
const reflected = (detail: Detail): Detail => ({ ...detail, rings: 2, sides: 10, sections: 6, inner: false, feelers: false });

const UNIFORMS = [
  "uResolution",
  "uEye",
  "uViewer",
  "uCamera",
  "uTan",
  "uPixel",
  "uTime",
  "uLight",
  "uTint",
  "uLamp",
  "uPower",
  "uFloor",
  "uMirror",
  "uR",
  "uBeat",
  "uSwim",
  "uCentre",
  "uBody",
  "uRings",
  "uSides",
  "uLayer",
  "uPart",
  "uSections",
  "uRibs",
  "uFirstLeg",
  "uRestEye",
  "uRest",
  "uFocus",
  "uReveal",
  "uSky",
  "uScale",
] as const;

/** Small, fast, seeded random numbers (mulberry32), so the specks are the same every visit. */
function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function createCreatureScene(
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
      [BODY_VERTEX, BODY_FRAGMENT],
      [STRAND_VERTEX, STRAND_FRAGMENT],
      [DUST_VERTEX, DUST_FRAGMENT],
    ],
    "creature",
  );
  if (!programs) return null;
  const [sky, upscale, body, strand, dust] = programs.map((program) => ({ program, uniform: uniforms(gl, program, UNIFORMS) }));
  type Uniforms = (typeof sky)["uniform"];

  // Size: device pixels up to MAX_DPR, fewer if frames run late, never above MAX_PIXELS.
  const governor = createGovernor();
  let cssWidth = 1;
  let cssHeight = 1;
  const rest = orbit(FOCUS, 0, ELEVATION, DISTANCE);
  const frame: Frame = { ...rest, tanX: 1, tanY: 1 };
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
    frame.tanY = Math.tan(FOV / 2) / (aspect < 1 ? Math.sqrt(Math.max(aspect, 0.4)) : 1);
    frame.tanX = frame.tanY * aspect;
    if (width === canvas.width && height === canvas.height) return false;
    canvas.width = width;
    canvas.height = height;
    return true;
  };
  fit();

  const small = cssWidth < 640;
  const detail = small ? SMALL : FULL;
  const mirror = reflected(detail);
  const creature = createCreature(SIZE, FLOOR);

  // The body, as a float texture the vertex shaders read (unit 1).
  const bodyTexture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, bodyTexture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, JOINTS, ROWS, 0, gl.RGBA, gl.FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  for (const { program, uniform } of [body, strand]) {
    gl.useProgram(program);
    gl.uniform1i(uniform.uBody, 1);
  }

  // The specks: where each hangs in the view, and a random number of its own.
  const specks = small ? 90 : 220;
  const seeds = new Float32Array(specks * 4);
  const rand = random(2024);
  for (let i = 0; i < specks * 4; i++) seeds[i] = i % 4 === 3 ? rand() : rand() * 2 - 1;
  const seedBuffer = gl.createBuffer();
  const motes = gl.createVertexArray();
  gl.bindVertexArray(motes);
  gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
  gl.vertexAttribDivisor(0, 1);
  const none = gl.createVertexArray(); // everything else builds itself from gl_VertexID
  gl.bindVertexArray(null);

  // The sky, the floor and the reflection, at half resolution.
  const half = createHalfTarget(gl);

  /**
   * Home: the clearest spot on screen, away from the copy ([data-avoid]) but not out at the edges. The
   * lamp rests and wanders there, and the creature heads there when it's getting lost.
   */
  const homeSpot = [0.3, 0];
  const findHome = (settle: number) => {
    const avoid = stage.avoid;
    const aspect = frame.tanX / frame.tanY;
    let best = -Infinity;
    let bx = 0;
    let by = 0;
    for (let i = 0; i <= 8; i++) {
      for (let j = 0; j <= 6; j++) {
        const x = -0.7 + i * 0.175;
        const y = -0.5 + j / 6;
        let clear = 0.9;
        for (let b = 0; b + 3 < avoid.length; b += 4) {
          const dx = Math.max(avoid[b] - x, 0, x - avoid[b + 2]) * aspect;
          const dy = Math.max(avoid[b + 1] - y, 0, y - avoid[b + 3]);
          clear = Math.min(clear, Math.hypot(dx, dy));
        }
        const score = clear - 0.25 * Math.hypot(x * aspect * 0.5, y);
        if (score > best) {
          best = score;
          bx = x;
          by = y;
        }
      }
    }
    homeSpot[0] += (bx - homeSpot[0]) * settle;
    homeSpot[1] += (by - homeSpot[1]) * settle;
  };
  /** A point on screen (x, y from -1 to 1) at `depth` in front of the resting camera. */
  const atScreen = (x: number, y: number, depth: number, out: Vec3) => {
    for (let k = 0; k < 3; k++) {
      out[k] = rest.eye[k] + rest.forward[k] * depth + rest.right[k] * x * frame.tanX * depth + rest.up[k] * y * frame.tanY * depth;
    }
    return out;
  };
  /** Where a ray from the camera through (x, y) on screen crosses the plane of the lamp's home, facing the resting camera. */
  const onPlane = (view: View, x: number, y: number, out: Vec3) => {
    const d: Vec3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) d[k] = view.right[k] * x * frame.tanX + view.up[k] * y * frame.tanY + view.forward[k];
    const t = (dot(FOCUS, rest.forward) - dot(view.eye, rest.forward)) / dot(d, rest.forward);
    for (let k = 0; k < 3; k++) out[k] = view.eye[k] + d[k] * t;
  };
  /** The lamp on its own: a slow figure round home. */
  const wander = (time: number, out: Vec3) => {
    const t = time * 0.2;
    atScreen(
      homeSpot[0] + Math.sin(t * 1.3 + 0.6) * 0.22,
      homeSpot[1] + Math.sin(t * 1.7 + 0.9) * 0.16,
      DISTANCE + Math.sin(t * 0.9 + 2.1) * 0.6,
      out,
    );
  };

  // The lamp: a spring chasing a target, which blends from its own wandering path to the pointer.
  const light: Vec3 = [0, 0, 0];
  const velocity: Vec3 = [0, 0, 0];
  const target: Vec3 = [0, 0, 0];
  const aimed: Vec3 = [0, 0, 0];
  const home: Vec3 = [0, 0, 0];
  const viewer: Vec3 = [0, 0, 0];
  const camera = new Float32Array(9);
  const restAxes = new Float32Array([...rest.right, ...rest.up, ...rest.forward]);
  let follow = 0; // 0 = wandering, 1 = on the pointer
  let yaw = 0;
  let pitch = ELEVATION;
  let last = 0;
  let seenAt = -1;
  findHome(1);
  wander(0, light);

  const draw = (time: number) => {
    const dt = Math.min(Math.max(time - last, 0), 0.05);
    last = time;
    if (governor.tick(time)) fit(); // frames running late for a while: draw fewer pixels
    const now = performance.now();

    const active = pointer.movedAt > 0 && now - pointer.movedAt < IDLE;
    follow += ((active ? 1 : 0) - follow) * (1 - Math.exp(-dt * (active ? 4 : 0.8)));
    yaw += (pointer.x * TURN * follow - yaw) * (1 - Math.exp(-dt * 2.5));
    pitch += (ELEVATION + pointer.y * TURN * 0.25 * follow - pitch) * (1 - Math.exp(-dt * 2.5));
    const view = orbit(FOCUS, yaw, pitch, DISTANCE);
    frame.eye = view.eye;
    frame.right = view.right;
    frame.up = view.up;
    frame.forward = view.forward;

    findHome(Math.min(1, dt * 2));
    atScreen(homeSpot[0], homeSpot[1], DISTANCE, home);
    wander(time, target);
    if (follow > 0.001) {
      onPlane(view, pointer.x, pointer.y, aimed);
      for (let k = 0; k < 3; k++) target[k] += (aimed[k] - target[k]) * follow;
    }
    for (let step = 0; step < 3; step++) {
      const h = dt / 3;
      for (let k = 0; k < 3; k++) {
        velocity[k] += (SPRING * (target[k] - light[k]) - DAMPING * velocity[k]) * h;
        light[k] += velocity[k] * h;
      }
    }
    if (light[1] < FLOOR + 0.3) {
      light[1] = FLOOR + 0.3;
      velocity[1] = Math.max(velocity[1], 0);
    }

    // Seen: the lamp brightens, flares, and the creature bursts out of it; as it comes out the specks
    // light up around it.
    if (stage.seen && seenAt < 0) seenAt = time;
    const since = seenAt < 0 ? -1 : time - seenAt;
    if (since >= BIRTH && !creature.hatched) creature.hatch(time, light, frame);
    creature.step(dt, time, light, frame, stage.avoid, home);
    const waking = since < 0 ? 0 : smoothstep(0, 1.4, since);
    const flare = since < 0 ? 0 : smoothstep(BIRTH - 0.3, BIRTH, since) * (1 - smoothstep(0.05, 0.4, creature.emerged)) * 0.9;
    const power = 0.35 + 0.65 * waking + flare;
    const reveal = smoothstep(0.45, 0.95, creature.emerged);

    if (creature.hatched) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, bodyTexture);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, JOINTS, ROWS, gl.RGBA, gl.FLOAT, creature.data);
      gl.activeTexture(gl.TEXTURE0);
    }

    camera.set(view.right, 0);
    camera.set(view.up, 3);
    camera.set(view.forward, 6);
    const shared = (u: Uniforms, scale: number, mirrored: boolean) => {
      viewer[0] = view.eye[0];
      viewer[1] = mirrored ? 2 * FLOOR - view.eye[1] : view.eye[1];
      viewer[2] = view.eye[2];
      gl.uniform2f(u.uResolution, canvas.width * scale, canvas.height * scale);
      gl.uniform3fv(u.uEye, view.eye);
      gl.uniform3fv(u.uViewer, viewer);
      gl.uniformMatrix3fv(u.uCamera, false, camera);
      gl.uniform2f(u.uTan, frame.tanX, frame.tanY);
      gl.uniform1f(u.uPixel, (2 * frame.tanY) / (canvas.height * scale));
      gl.uniform1f(u.uTime, time);
      gl.uniform3fv(u.uLight, light);
      gl.uniform3fv(u.uTint, LAMP);
      gl.uniform3f(u.uLamp, LAMP[0] * power, LAMP[1] * power, LAMP[2] * power);
      gl.uniform1f(u.uPower, power);
      gl.uniform1f(u.uFloor, FLOOR);
      gl.uniform1f(u.uMirror, mirrored ? 1 : 0);
      gl.uniform1f(u.uR, SIZE * 1.6);
      gl.uniform1f(u.uBeat, creature.beat);
      gl.uniform1f(u.uSwim, creature.swim);
      gl.uniform3fv(u.uCentre, creature.centre);
    };
    const drawCreature = (build: Detail, scale: number, mirrored: boolean) => {
      gl.bindVertexArray(none);
      gl.useProgram(body.program);
      shared(body.uniform, scale, mirrored);
      gl.uniform1i(body.uniform.uRings, build.rings);
      const layers = build.inner ? 3 : 1;
      for (let layer = 0; layer < layers; layer++) {
        const sides = layer === 2 ? 6 : build.sides; // the nerve is thin: fewer sides
        gl.uniform1i(body.uniform.uSides, sides);
        gl.uniform1i(body.uniform.uLayer, layer);
        gl.drawArrays(gl.TRIANGLES, 0, (JOINTS - 1) * build.rings * sides * 6);
      }
      gl.useProgram(strand.program);
      shared(strand.uniform, scale, mirrored);
      gl.uniform1i(strand.uniform.uRibs, build.ribs);
      gl.uniform1i(strand.uniform.uSections, build.sections);
      gl.uniform1i(strand.uniform.uFirstLeg, FIRST_LEG);
      for (let part = 0; part < (build.feelers ? 3 : 2); part++) {
        gl.uniform1i(strand.uniform.uPart, part);
        const count = part === 2 ? FEELERS * (FEELER_POINTS - 1) * 3 : LEGGED * build.ribs * build.sections;
        gl.drawArrays(gl.TRIANGLES, 0, count * 6);
      }
    };

    // Half resolution: the sky and the floor, then the creature's reflection in it.
    half.size(canvas.width, canvas.height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, half.framebuffer);
    gl.viewport(0, 0, half.width, half.height);
    gl.disable(gl.BLEND);
    gl.useProgram(sky.program);
    shared(sky.uniform, 0.5, false);
    gl.bindVertexArray(none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); // screen: brightens, never clips, order doesn't matter
    if (creature.hatched) drawCreature(mirror, 0.5, true);

    // Full resolution: that, scaled up, the creature over it, and the specks.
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
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    if (creature.hatched) drawCreature(detail, 1, false);
    gl.blendFunc(gl.ONE, gl.ONE); // the specks add light
    gl.useProgram(dust.program);
    shared(dust.uniform, 1, false);
    gl.uniform3fv(dust.uniform.uRestEye, rest.eye);
    gl.uniformMatrix3fv(dust.uniform.uRest, false, restAxes);
    gl.uniform1f(dust.uniform.uFocus, Math.hypot(light[0] - view.eye[0], light[1] - view.eye[1], light[2] - view.eye[2]));
    gl.uniform1f(dust.uniform.uReveal, 0.3 + 0.7 * reveal);
    gl.bindVertexArray(motes);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, specks);
    gl.bindVertexArray(null);

    if (onLight) {
      const v: Vec3 = [light[0] - view.eye[0], light[1] - view.eye[1], light[2] - view.eye[2]];
      const depth = dot(v, view.forward);
      onLight(
        (dot(v, view.right) / depth / frame.tanX / 2 + 0.5) * cssWidth,
        (0.5 - dot(v, view.up) / depth / frame.tanY / 2) * cssHeight,
        Math.min(power, 1),
      );
    }
  };

  return {
    draw,
    fit,
    dispose() {
      gl.deleteTexture(bodyTexture);
      gl.deleteBuffer(seedBuffer);
      gl.deleteVertexArray(motes);
      gl.deleteVertexArray(none);
      half.dispose();
      for (const program of programs) gl.deleteProgram(program);
    },
  };
}
