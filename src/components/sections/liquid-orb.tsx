"use client";

import Image from "next/image";
import { useCallback, useRef } from "react";
import { cn } from "@/lib/cn";
import { createProgram, fitCanvas, useShaderCanvas, type ShaderRenderer } from "@/lib/shader-canvas";

/*
 * The glass orb in Projects (public/figma/bento-orb.png), with the liquid inside it in motion.
 *
 * The canvas sits exactly over the artwork and redraws it through a flowing warp: three layers of waves
 * travel through the sphere in different directions at unrelated speeds, so they keep meeting and
 * passing through each other and the motion never visibly repeats. Each layer shifts the picture
 * sideways and then up and down (two shears), which keeps every area the same size, so it moves like a
 * liquid rather than swelling like jelly. The motion fades towards the glass, as if seen through its
 * curve, and the canvas only draws inside it: the sphere and its rim stay put, on the <img> beneath.
 * Frame 0 is the artwork itself; the waves rise once the canvas has faded in. Without hardware WebGL2,
 * or with reduced motion, the static artwork simply stays.
 */

const SRC = "/figma/bento-orb.png";
const WIDTH = 1024;
const HEIGHT = 1003;
const HOLD = 0.7; // seconds to stay still while the canvas fades in over the artwork
const RISE = 3; // seconds for the waves to build up after that
const MAX_SIZE = 1024;

const FRAGMENT = `#version 300 es
precision highp float;

uniform sampler2D uOrb;
uniform vec2 uSize;
uniform vec4 uCrop; // texture coords = uv * uCrop.xy + uCrop.zw, like the <img>'s object-fit
uniform float uTime;
uniform float uAmount; // 0 = the artwork as is, 1 = full waves
out vec4 outColor;

// The sphere, in texture units (0..1, y down): an ellipse inscribed in the image, measured from its alpha.
const vec2 CENTER = vec2(0.5005, 0.49885);
const vec2 RADII = vec2(0.49844, 0.49755);

// Where the liquid under p (on the unit disc) has come from. Per layer: amplitude, wavenumber, and the
// speed (rad/s) and phase of each shear; opposite signs send waves in opposite directions.
vec2 flow(vec2 p, float t) {
  vec2 q = p;
  q.x += 0.075 * sin(2.2 * q.y + 0.62 * t);
  q.y += 0.075 * sin(2.2 * q.x - 0.53 * t + 1.7);
  q.x += 0.036 * sin(4.1 * q.y - 0.89 * t + 2.1);
  q.y += 0.036 * sin(4.1 * q.x + 0.78 * t + 4.4);
  q.x += 0.015 * sin(7.6 * q.y + 1.37 * t + 5.3);
  q.y += 0.015 * sin(7.6 * q.x - 1.19 * t + 0.9);
  return q;
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize;
  vec2 tex = uv * uCrop.xy + uCrop.zw;
  vec2 p = (tex - CENTER) / RADII; // length(p) = 1 at the edge of the glass
  float r = length(p);
  // Strongest in the middle, flattening with the sphere's curve and gone just inside the rim.
  float depth = sqrt(max(1.0 - r * r, 0.0)) * (1.0 - smoothstep(0.9, 0.975, r));
  vec2 from = p + (flow(p, uTime) - p) * uAmount * depth;
  // Only inside the glass, where the artwork is opaque; the rim is left to the <img>.
  float inside = 1.0 - smoothstep(0.955, 0.975, r);
  // Biased towards the sharper mipmap level, to match the browser's own downscaling of the <img>.
  outColor = texture(uOrb, CENTER + from * RADII, -0.5) * inside; // premultiplied
}`;

/** The <img>'s object-fit: cover / object-position: bottom, as a scale and offset (see uCrop). */
function crop(boxAspect: number, imageAspect: number): [number, number, number, number] {
  if (boxAspect < imageAspect) {
    const s = boxAspect / imageAspect; // the height fills the box and the sides are cut
    return [s, 1, (1 - s) / 2, 0];
  }
  const s = imageAspect / boxAspect; // the width fills the box and the top is cut
  return [1, s, 0, 1 - s];
}

function rise(time: number) {
  const t = Math.min(1, Math.max(0, (time - HOLD) / RISE));
  return t * t * (3 - 2 * t);
}

/** Resolves once the <img> has loaded and decoded; rejects if it can't. */
async function loaded(image: HTMLImageElement) {
  if (!image.complete) {
    await new Promise((resolve, reject) => {
      image.addEventListener("load", resolve, { once: true });
      image.addEventListener("error", reject, { once: true });
    });
  }
  await image.decode();
}

async function createOrb(canvas: HTMLCanvasElement, image: HTMLImageElement | null): Promise<ShaderRenderer | null> {
  if (!image) return null;
  // The <img> beneath, as next/image picked it for this screen: the same pixels, and nothing more to download.
  await loaded(image);
  const created = await createProgram(canvas, FRAGMENT, "LiquidOrb");
  if (!created) return null;
  const { gl, program } = created;

  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); // sRGB values, used as-is like the <img>
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  gl.uniform1i(gl.getUniformLocation(program, "uOrb"), 0);
  const uSize = gl.getUniformLocation(program, "uSize");
  const uCrop = gl.getUniformLocation(program, "uCrop");
  const uTime = gl.getUniformLocation(program, "uTime");
  const uAmount = gl.getUniformLocation(program, "uAmount");
  const aspect = image.naturalWidth / image.naturalHeight;

  return {
    draw(time) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uSize, canvas.width, canvas.height);
      gl.uniform4f(uCrop, ...crop(canvas.width / canvas.height, aspect));
      gl.uniform1f(uTime, time);
      gl.uniform1f(uAmount, rise(time));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    fit: () => fitCanvas(canvas, MAX_SIZE),
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}

/** The design's glass orb over a blurred copy of itself (its glow), with the liquid inside it moving. */
export function LiquidOrb({ className }: { className?: string }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const create = useCallback((canvas: HTMLCanvasElement) => createOrb(canvas, imageRef.current), []);
  const ready = useShaderCanvas(canvasRef, create);

  return (
    <div aria-hidden className={cn("pointer-events-none absolute", className)}>
      <Image
        src={SRC}
        alt=""
        width={WIDTH}
        height={HEIGHT}
        sizes="270px"
        className="absolute left-1/2 top-1/2 size-[101.85%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover object-bottom opacity-60 blur-[11.57px]"
      />
      <Image
        ref={imageRef}
        src={SRC}
        alt=""
        width={WIDTH}
        height={HEIGHT}
        sizes="270px"
        className="relative size-full object-cover object-bottom"
      />
      <canvas
        ref={canvasRef}
        className={cn(
          "absolute inset-0 size-full transition-opacity duration-700 ease-out",
          ready ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
