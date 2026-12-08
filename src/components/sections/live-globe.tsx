"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

/*
 * Spinning version of the Figma globe (public/figma/earth.jpg: a glass sphere with square dots baked in).
 *
 * The canvas sits exactly over that sphere and redraws it. public/globe/shell.jpg is the same artwork
 * with the dots painted out (a 1240×1240 crop at 1460,500), and the shader puts the dots back where the
 * artwork has them: 1.2° cells of a Miller-projection world map (public/globe/land.png, from Natural
 * Earth, public domain), wrapped on a sphere tilted 46° towards us. They are lit like the originals too:
 * a dot almost doubles the glass behind it, the haze washes it out and the rim swallows it. Frame 0
 * therefore matches the artwork, so the canvas fades in over it and only then starts to turn.
 * Without hardware WebGL2, or with reduced motion, the static artwork simply stays.
 */

const SHELL_SRC = "/globe/shell.jpg";
const LAND_SRC = "/globe/land.png";
const START_PHI = -98.8125; // longitude facing the viewer in the artwork, degrees
const SPEED = 5; // degrees per second: one turn every 72 s
const HOLD_MS = 900; // stay still while the canvas fades in over the artwork
const MAX_SIZE = 1240; // the shell's resolution; rendering more adds nothing

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uShell;
uniform sampler2D uLand;
uniform vec2 uSize;
uniform float uPhi;
out vec4 outColor;

// Measured from the artwork, in shell-texture units (0..1, y down).
const vec2 GLASS_C = vec2(0.5001613, 0.4989516);
const float GLASS_R = 0.4687097;
const vec2 DOTS_C = vec2(0.4962802, 0.4894708); // the dots sit on a slightly larger, off-centre sphere
const float DOTS_R = 0.4775273;
const float TILT = 0.8107491; // 46.45 degrees, north pole towards the viewer
// Dot grid: 300 x 151 cells of 1.2 degrees; cell (0, 0) is centred on (LON0, LAT0).
const float LON0 = -179.846695;
const float LAT0 = -89.973129;
const float CELL = 1.2;
const float HALF = 0.24; // dot half-width, in cells
const float SOFT = 0.07; // edge softness, in cells
const float GAIN = 0.96; // a dot almost doubles the glass behind it...
const float CAP = 0.165; // ...but adds at most this much luma, so the haze washes it out

float cover(float t, float footprint) {
  return clamp((HALF - abs(t)) / length(vec2(footprint, SOFT)) + 0.5, 0.0, 1.0);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize;
  vec3 glass = texture(uShell, uv).rgb;
  float rim = length(uv - GLASS_C) / GLASS_R; // 1 at the edge of the glass

  // Point on the dotted sphere under this pixel (x right, y up, z towards us), with the tilt undone.
  vec2 p = (uv - DOTS_C) / DOTS_R * vec2(1.0, -1.0);
  vec3 v = vec3(p, sqrt(max(1.0 - dot(p, p), 0.0)));
  vec3 w = vec3(v.x, v.y * cos(TILT) + v.z * sin(TILT), v.z * cos(TILT) - v.y * sin(TILT));
  float lat = asin(clamp(w.y, -1.0, 1.0));
  float lon = atan(w.x, w.z);

  // Grid cell under the pixel, and the position inside it.
  float fy = (degrees(lat) - LAT0) / CELL;
  float fx = (degrees(lon) + uPhi - LON0) / CELL;
  float row = floor(fy + 0.5);
  float col = floor(fx + 0.5);
  float land = row >= 0.0 && row <= 150.0
    ? texelFetch(uLand, ivec2(int(mod(col, 300.0)), int(150.0 - row)), 0).r
    : 0.0;

  // Pixel footprint in cells, taken from the smooth sphere point (lat/lon jump at the back meridian).
  vec3 dx = dFdx(w);
  vec3 dy = dFdy(w);
  vec3 east = vec3(cos(lon), 0.0, -sin(lon));
  vec3 north = vec3(-sin(lat) * sin(lon), cos(lat), -sin(lat) * cos(lon));
  float cell = radians(CELL);
  float fu = (abs(dot(dx, east)) + abs(dot(dy, east))) / (max(cos(lat), 1e-3) * cell);
  float fv = (abs(dot(dx, north)) + abs(dot(dy, north))) / cell;
  float dots = land * cover(fx - col, fu) * cover(fy - row, fv);
  dots *= 1.0 - 0.92 * smoothstep(0.83, 0.92, rim);

  float luma = dot(glass, vec3(0.25, 0.25, 0.5));
  vec3 color = min(glass * (1.0 + dots * GAIN * min(1.0, CAP / max(luma, 1e-4))), 1.0);
  float alpha = 1.0 - smoothstep(1.01, 1.04, rim); // past the glass, hand back to the static image
  outColor = vec4(color * alpha, alpha);
}`;

type Renderer = { draw: (phi: number) => void; fit: () => boolean; dispose: () => void };

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

async function createRenderer(
  canvas: HTMLCanvasElement,
  shell: HTMLImageElement,
  land: HTMLImageElement,
): Promise<Renderer | null> {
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
    [gl.FRAGMENT_SHADER, FRAGMENT],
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
    console.warn("LiveGlobe: shader failed to link", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }

  // Images are already sRGB values; use them as-is, exactly like the <img> underneath.
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const textures = [shell, land].map((image, unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (unit === 0) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
    return texture;
  });

  gl.useProgram(program);
  gl.uniform1i(gl.getUniformLocation(program, "uShell"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "uLand"), 1);
  const uSize = gl.getUniformLocation(program, "uSize");
  const uPhi = gl.getUniformLocation(program, "uPhi");

  return {
    draw(phi) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uSize, canvas.width, canvas.height);
      gl.uniform1f(uPhi, phi);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    // Match the backing store to the on-screen size (which includes the stage's zoom).
    fit() {
      const size = Math.round(Math.min(MAX_SIZE, Math.max(64, canvas.getBoundingClientRect().width * devicePixelRatio)));
      if (size === canvas.width && size === canvas.height) return false;
      canvas.width = canvas.height = size;
      return true;
    },
    dispose() {
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteProgram(program);
    },
  };
}

function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

export function LiveGlobe({ className, style }: { className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!canvas || reducedMotion.matches) return;

    let images: [HTMLImageElement, HTMLImageElement] | null = null;
    let renderer: Renderer | null = null;
    let disposed = false;
    let onScreen = false;
    let raf = 0;
    let phi = START_PHI;
    let speed = 0;
    let last = 0;
    let holdUntil = 0;

    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0; // no jump after a stall
      last = now;
      if (now >= holdUntil) speed += (SPEED - speed) * Math.min(1, dt * 1.2); // ease in over ~2.5 s
      phi -= speed * dt; // decreasing: the surface drifts left to right, like the real Earth
      if (phi < -180) phi += 360;
      renderer?.draw(phi);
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
      if (disposed || !images) return;
      const created = await createRenderer(canvas, ...images);
      if (disposed) return created?.dispose();
      if (!created) return;
      renderer = created;
      renderer.fit();
      renderer.draw(phi);
      holdUntil = performance.now() + HOLD_MS;
      setReady(true);
      run();
    };

    const onResize = () => {
      if (renderer?.fit() && !raf) renderer.draw(phi);
    };
    const onMotionChange = () => (reducedMotion.matches ? stop() : run());
    const onContextLost = (event: Event) => {
      event.preventDefault(); // allows "restored" to fire
      stop();
      renderer = null;
      setReady(false);
    };
    const onContextRestored = () => void start();

    // Fetch and compile once the globe is within a screen of the viewport...
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        preload.disconnect();
        Promise.all([loadImage(SHELL_SRC), loadImage(LAND_SRC)]).then(
          (loaded) => {
            images = loaded;
            return start();
          },
          () => {}, // couldn't load: the static artwork stays
        );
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
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none transition-opacity duration-700 ease-out",
        ready ? "opacity-100" : "opacity-0",
        className,
      )}
      style={style}
    />
  );
}
