/*
 * GLSL shared by the lamp scenes. Light is added up in linear units and tone mapped at the end.
 */

/**
 * The lamp at `light` lighting the haze along the ray o + t·d, a < t < b, as seen down the ray: a broad
 * halo (the integral of 1/r², in x) and a tight glow (of 1/r³, in y), both in closed form. Each scene
 * weighs the two to taste.
 */
export const SCATTER = /* glsl */ `
vec2 scatter(vec3 o, vec3 d, vec3 light, float a, float b) {
  vec3 q = light - o;
  float t0 = dot(q, d);
  float h2 = max(dot(q, q) - t0 * t0, 3e-5);
  float h = sqrt(h2);
  float ua = a - t0;
  float ub = b - t0;
  float wide = atan((ub - ua) * h, h2 + ua * ub) / h; // atan(ub / h) - atan(ua / h), in one go
  float tight = (ub * inversesqrt(ub * ub + h2) - ua * inversesqrt(ua * ua + h2)) / h2;
  return vec2(wide, tight);
}
`;

/**
 * Linear light to the screen: tone mapped (a filmic curve, which keeps the darks deep and rolls the lamp
 * off to white) and gamma encoded. And noise of a quarter step of 8-bit colour, so dark gradients don't band.
 */
export const TONE = /* glsl */ `
vec3 tone(vec3 c) {
  c *= 1.8;
  return sqrt(clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0));
}

float dither() {
  return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}
`;
