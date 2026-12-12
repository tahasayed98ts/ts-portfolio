/*
 * GLSL for the intro scene (scene.ts): a dark sky over still water, one blue lamp, and glass bubbles
 * drifting in between. Light is added up in linear units and tone mapped at the end of each pass.
 * World units, y up; the water is the plane y = uWater.
 *
 * Passes, in order: the sky and water, then the bubbles' reflections in the water, both at half
 * resolution (soft light, and reflections the ripples blur anyway) and scaled up over the canvas;
 * then the bubbles. Bubbles are flat squares facing the camera; each pixel traces its ray against
 * the sphere, so they are perfectly round at any size.
 */

import { SCATTER, TONE } from "@/lib/lamp/glsl";

export const RIPPLES = 8;

const HEADER = `#version 300 es
precision highp float;
#define RIPPLES ${RIPPLES}
`;

/** Shared by every pass: the camera, the lamp, the water and the tone mapping. */
const COMMON = /* glsl */ `
uniform vec2 uResolution;
uniform vec3 uEye;
uniform mat3 uCamera;   // columns: right, up, forward
uniform vec2 uTan;      // tan of half the field of view, across and up
uniform float uPixel;   // the size of a pixel at distance 1
uniform float uTime;
uniform vec3 uLight;    // where the lamp is
uniform vec3 uLamp;     // its colour times its power
uniform float uWater;
uniform vec4 uRipples[RIPPLES]; // x, z, start time, strength

const float FAR = 40.0;

vec3 viewRay() {
  vec2 ndc = gl_FragCoord.xy / uResolution * 2.0 - 1.0;
  return normalize(uCamera * vec3(ndc * uTan, 1.0));
}

// The faint dome behind everything: deep navy at the horizon, with a thin glow along it, black overhead.
vec3 sky(vec3 d) {
  float h = abs(d.y);
  return vec3(0.0003, 0.0007, 0.0019) * (1.0 - 0.85 * smoothstep(0.0, 0.5, h)) + vec3(0.0006, 0.0013, 0.003) * exp(-h * 45.0);
}

${SCATTER}
// The lamp's light scattered toward the eye by the haze along o + t·d, a < t < b.
vec3 haze(vec3 o, vec3 d, float a, float b) {
  vec2 s = scatter(o, d, uLight, a, b);
  return uLamp * (s.x * 0.0014 + s.y * 0.0016);
}

// The water's slope at p: a few slow swells, then the ripples. fp is a pixel's footprint on the
// water; waves too fine for it fade out rather than shimmer.
float fine(float k, float fp) {
  return clamp(2.0 - fp * k * 0.8, 0.0, 1.0);
}

vec2 swell(vec2 p, vec2 dir, float k, float speed, float height, float fp) {
  float phase = (dot(p, dir) - uTime * speed) * k;
  return dir * (cos(phase) * height * k * fine(k, fp));
}

vec3 waterNormal(vec2 p, float fp) {
  vec2 g = swell(p, vec2(0.83, 0.56), 1.3, 0.3, 0.012, fp);
  g += swell(p, vec2(-0.44, 0.9), 2.5, 0.42, 0.0055, fp);
  g += swell(p, vec2(0.17, -0.985), 4.3, 0.55, 0.0028, fp);
  g += swell(p, vec2(-0.95, -0.31), 7.4, 0.7, 0.0014, fp);
  if (fp < 0.1) { // further off, the rings are too fine to see
    for (int i = 0; i < RIPPLES; i++) {
      vec4 r = uRipples[i];
      float age = uTime - r.z;
      if (r.w <= 0.0 || age < 0.0 || age > 4.5) continue;
      vec2 q = p - r.xy;
      float dist = length(q);
      float front = age * 0.5;
      float x = (dist - front) / (0.09 + age * 0.1);
      if (abs(x) > 2.5) continue; // only near the ring itself
      float k = 30.0 / (1.0 + age * 0.6); // the rings spread out as they travel
      float slope = cos((dist - front) * k) * exp(-x * x - age * 0.75) * r.w * k * 0.0045;
      g += q / max(dist, 1e-3) * (slope * fine(k, fp) * smoothstep(0.0, 0.06, dist));
    }
  }
  return normalize(vec3(-g.x, 1.0, -g.y));
}

// What a ray sees: the haze, and beyond it the sky, or the dark water if it heads down.
vec3 environment(vec3 o, vec3 d) {
  float far = FAR;
  vec3 base = sky(d);
  if (d.y < -1e-3) {
    float t = (uWater - o.y) / d.y;
    if (t > 0.0 && t < far) {
      far = t;
      base = sky(vec3(d.x, -d.y, d.z)) * 0.35;
    }
  }
  return base + haze(o, d, 0.0, far);
}

${TONE}`;

/** The sky, the haze around the lamp, and the water with the lamp's glow and glint in it. */
export const BACKGROUND = `${HEADER}${COMMON}
out vec4 outColor;

void main() {
  vec3 d = viewRay();
  vec3 color = sky(d);
  float far = FAR;
  if (d.y < -1e-4) {
    float t = (uWater - uEye.y) / d.y;
    if (t < FAR) {
      far = t;
      vec3 w = uEye + d * t;
      vec3 n = waterNormal(w.xz, t * uPixel / max(-d.y, 0.02));
      vec3 r = reflect(d, n);
      r.y = abs(r.y); // a steep wave can't reflect down into the water
      float m = 1.0 - max(dot(-d, n), 0.0);
      float fresnel = 0.03 + 0.97 * m * m * m * m * m;
      vec3 l = uLight - w;
      float l2 = dot(l, l);
      vec3 toLamp = l * inversesqrt(l2);
      float glint = pow(max(dot(r, toLamp), 0.0), 700.0) * 5.0 / l2;
      vec3 reflected = sky(r) + haze(w, r, 0.0, FAR) + uLamp * glint;
      vec3 pool = uLamp * (max(dot(n, toLamp), 0.0) * 0.01 / (l2 + 0.25)); // the lamp lighting the water
      vec3 water = mix(pool + vec3(0.0003, 0.0006, 0.0014), reflected, fresnel);
      color = mix(water, color, smoothstep(FAR * 0.35, FAR, t)); // far off, the water melts into the sky
    }
  }
  color += haze(uEye, d, 0.0, far);
  outColor = vec4(tone(color), 1.0); // into a 10-bit target; dithered on the way to the screen
}`;

/** A square around each bubble, facing the camera; in the reflection pass, around its mirror image. */
export const BUBBLE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aBubble; // centre, radius

uniform vec3 uEye;
uniform mat3 uCamera;
uniform vec2 uTan;
uniform float uPixel;
uniform float uWater;
uniform float uMirror;

out vec4 vBubble;

void main() {
  vec3 c = aBubble.xyz;
  float r = aBubble.w;
  if (uMirror > 0.5) c.y = 2.0 * uWater - c.y;
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec3 v = c - uEye;
  float dist = length(v);
  vec3 f = v / dist;
  vec3 side = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(side, f);
  // Just wide enough for the sphere's outline, plus a pixel and a half for its soft edge; reflections
  // get room for the ripples to bend them.
  float size = r * dist * inversesqrt(max(dist * dist - r * r, 1e-4)) + dist * uPixel * 1.5;
  if (uMirror > 0.5) size = size * 1.35 + 0.04; // keep in step with \`reach\` in the fragment shader
  vec3 q = (c + (side * corner.x + up * corner.y) * size - uEye) * uCamera; // camera space
  gl_Position = vec4(q.x / uTan.x, q.y / uTan.y, 0.0, q.z);
  vBubble = aBubble;
}`;

/**
 * Glass: a mirror-like reflection at the rim (Fresnel), the lamp's highlight, the view behind bent
 * through the sphere (each colour a little differently), and the lamp's light caught inside.
 * Output is premultiplied: what shows through stays in the framebuffer.
 */
export const BUBBLE_FRAGMENT = `${HEADER}${COMMON}
uniform float uMirror;
uniform vec3 uGlass; // index of refraction, its spread across red/green/blue, clarity

in vec4 vBubble;
out vec4 outColor;

void main() {
  vec3 o = uEye;
  vec3 d = viewRay();
  vec3 c = vBubble.xyz;
  float r = vBubble.w;
  float travelled = 0.0;
  float tint = 1.0;

  // Reflection pass: follow the ray down to the water and bounce it off the ripples, but only once
  // the flat water's reflection comes near the bubble (as near as its square reaches).
  if (uMirror > 0.5) {
    if (d.y > -1e-4) discard;
    float t = (uWater - o.y) / d.y;
    o += d * t;
    vec3 level = vec3(d.x, -d.y, d.z); // off still water
    vec3 oc = o - c;
    float along = -dot(oc, level);
    float reach = r * 1.35 + 0.04;
    if (along <= 0.0 || dot(oc, oc) - along * along > reach * reach) discard;
    vec3 n = waterNormal(o.xz, t * uPixel / max(-d.y, 0.02));
    float m = 1.0 - max(dot(-d, n), 0.0);
    tint = 0.05 + 0.95 * m * m * m * m * m;
    d = reflect(d, n);
    if (d.y <= 0.0) discard;
    travelled = t;
  }

  vec3 oc = o - c;
  float along = -dot(oc, d); // distance to the point closest to the centre
  if (along <= 0.0) discard;
  float miss2 = dot(oc, oc) - along * along;
  float cover = clamp((r - sqrt(max(miss2, 0.0))) / ((travelled + along) * uPixel) + 0.5, 0.0, 1.0);
  if (cover <= 0.0) discard;
  // Just past the outline (the soft edge), shade the outline itself.
  vec3 p = o + d * (along - sqrt(max(r * r - miss2, 0.0)));
  vec3 n = normalize(p - c);

  float facing = clamp(dot(n, -d), 0.0, 1.0);
  float m = 1.0 - facing;
  float fresnel = 0.04 + 0.96 * m * m * m * m * m;
  vec3 l = uLight - p;
  float l2 = dot(l, l);
  vec3 toLamp = l * inversesqrt(l2);

  // The rim: what the glass mirrors, tinted like a thin film, and the lamp's highlight.
  vec3 rd = reflect(d, n);
  vec3 film = 0.75 + 0.25 * cos(6.2832 * (facing * 1.3 + vec3(0.0, 0.33, 0.67)));
  vec3 mirrored = environment(p, rd) * film;
  vec3 highlight = uLamp * (pow(max(dot(rd, toLamp), 0.0), 240.0) * 9.0 / l2);

  // Through the glass: in, across and out again, a little differently for each colour (in the
  // water's reflection, one ray does).
  vec3 through = vec3(0.0);
  for (int k = 0; k < 3; k++) {
    float ior = uGlass.x + float(k - 1) * uGlass.y * (1.0 - uMirror);
    vec3 inside = refract(d, n, 1.0 / ior);
    vec3 q = p + inside * (-2.0 * r * dot(inside, n));
    vec3 exitNormal = normalize(q - c);
    vec3 leaving = refract(inside, -exitNormal, ior);
    if (dot(leaving, leaving) < 0.5) leaving = reflect(inside, -exitNormal); // caught by the glass: bounce
    vec3 seen = environment(q, leaving);
    if (uMirror > 0.5) {
      through = seen;
      break;
    }
    through[k] = seen[k];
  }

  // The lamp's light caught in the glass, brightest when the lamp is behind it.
  float behind = pow(max(dot(d, toLamp), 0.0), 6.0);
  vec3 caught = uLamp * ((0.12 + 1.6 * behind) * 0.02 / (l2 + 0.15));
  float wrap = max(dot(n, toLamp) + 0.35, 0.0) / 1.35; // so bubbles read as round away from the lamp too
  caught += uLamp * (wrap * 0.006 / (l2 + 0.15));

  // A faint cool outline all round, so bubbles away from the lamp still read as bubbles.
  vec3 outline = vec3(0.005, 0.01, 0.022) * (m * m * m);

  float clarity = uGlass.z; // how much of what's behind shows through, unbent
  vec3 color = mirrored * fresnel + highlight + outline + (through * (1.0 - clarity) + caught) * (1.0 - fresnel);
  float alpha = 1.0 - (1.0 - fresnel) * clarity;
  color *= cover * tint;
  alpha *= cover * tint;
  outColor = vec4((tone(color / max(alpha, 1e-3)) + dither() * (1.0 - uMirror)) * alpha, alpha);
}`;
