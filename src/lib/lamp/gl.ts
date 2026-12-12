import { nextFrame } from "@/lib/shader-canvas";
import { TONE } from "./glsl";

/** One triangle that covers the canvas: draw it with `gl.drawArrays(gl.TRIANGLES, 0, 3)` and no attributes. */
export const FULLSCREEN_VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** A half-resolution target (HalfTarget), scaled up over the canvas and dithered on the way. */
export const UPSCALE = `#version 300 es
precision highp float;
uniform sampler2D uSky;
uniform vec2 uScale; // canvas pixels to texture coordinates

out vec4 outColor;
${TONE}
void main() {
  outColor = vec4(texture(uSky, gl_FragCoord.xy * uScale).rgb + dither(), 1.0);
}`;

/**
 * Compiles and links every [vertex, fragment] pair, waiting frame by frame where the driver can do it
 * in the background (so compiling never stalls scrolling). Null if the context is lost meanwhile or
 * anything fails to link; `name` labels the warning.
 */
export async function link(gl: WebGL2RenderingContext, sources: [string, string][], name: string) {
  const built = sources.map(([vertex, fragment]) => {
    const program = gl.createProgram();
    const shaders = (
      [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ] as const
    ).map(([type, source]) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      return shader;
    });
    gl.linkProgram(program);
    return { program, shaders };
  });

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && built.some(({ program }) => !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) {
    await nextFrame();
    if (gl.isContextLost()) return null;
  }

  let linked = true;
  for (const { program, shaders } of built) {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      linked = false;
      console.warn(`${name}: shader failed to link`, gl.getProgramInfoLog(program), ...shaders.map((s) => gl.getShaderInfoLog(s)));
    }
    for (const shader of shaders) gl.deleteShader(shader);
  }
  if (!linked) {
    for (const { program } of built) gl.deleteProgram(program);
    return null;
  }
  return built.map(({ program }) => program);
}

/** Each program's uniform locations, by name (null where the program doesn't use one). */
export function uniforms<Name extends string>(gl: WebGL2RenderingContext, program: WebGLProgram, names: readonly Name[]) {
  return Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    Name,
    WebGLUniformLocation | null
  >;
}

/**
 * A half-resolution colour target for the soft parts of a scene (sky, haze, reflections), in 10-bit
 * colour so it doesn't band once it's dithered on the way up (UPSCALE).
 */
export function createHalfTarget(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  const target = {
    texture,
    framebuffer,
    width: 0,
    height: 0,
    /** Matches a canvas of this size; call before drawing into it. */
    size(canvasWidth: number, canvasHeight: number) {
      const width = Math.ceil(canvasWidth / 2);
      const height = Math.ceil(canvasHeight / 2);
      if (width === target.width && height === target.height) return;
      target.width = width;
      target.height = height;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, width, height, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(framebuffer);
    },
  };
  return target;
}
