import { SCATTER, TONE } from "@/lib/lamp/glsl";
import { FEELER_POINTS, FEELERS, JOINTS } from "./body";

/*
 * GLSL for the creature scene (scene.ts): a glass creature swimming round the lamp, over a dark, polished
 * floor, among drifting specks. World units, y up; the floor is the plane y = uFloor.
 *
 * The creature has no vertex buffers: each vertex works out what it is from gl_VertexID (which ring of
 * the body, or which leg, how far along, which corner of which quad) and builds itself from the body
 * texture (body.ts) in the vertex shader. The body is three tubes (the skin, a core of beads inside it,
 * and a nerve), the legs and feelers flat ribbons turned to face the viewer and shaded as round glass
 * hairs, each leg with a fin along it.
 *
 * It's all translucent and drawn with screen blending (ONE, ONE_MINUS_SRC_COLOR), which doesn't care
 * about order, so there's no sorting and no depth buffer: each fragment is tone mapped and screened over
 * what's there. Its reflection is the same geometry mirrored in the floor, at half resolution.
 */

/** How much flatter the body is top to bottom than side to side. */
export const FLATTEN = 0.55;

const HEADER = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
#define JOINTS ${JOINTS}
#define FEELERS ${FEELERS}
#define FEELER_POINTS ${FEELER_POINTS}
#define FLATTEN ${FLATTEN.toFixed(3)}
`;

/** Shared by every shader: the camera, the lamp, the creature's state, and placing points on screen. */
const COMMON = /* glsl */ `
uniform vec3 uEye;      // the camera
uniform vec3 uViewer;   // where surfaces are seen from: the camera, or in the reflection pass its mirror image
uniform mat3 uCamera;   // columns: right, up, forward
uniform vec2 uTan;      // tan of half the field of view, across and up
uniform float uPixel;   // the size of a pixel at distance 1
uniform float uTime;
uniform vec3 uLight;    // where the lamp is
uniform vec3 uTint;     // its colour
uniform vec3 uLamp;     // its colour times its power
uniform float uPower;
uniform float uFloor;
uniform float uMirror;  // 1 in the reflection pass
uniform float uR;       // the creature's size
uniform float uBeat;    // the legs' stroke
uniform float uSwim;    // 0-1, how fast it swims
uniform vec3 uCentre;   // the middle of its body

const float FAR = 40.0;
const float PI = 3.14159265;
const float TAU = 6.28318531;

// How close to the lamp p is, in the creature's own size: 2 at the lamp, falling off with distance.
float nearness(vec3 p) {
  vec3 l = uLight - p;
  return uPower * 2.0 / (1.0 + dot(l, l) / (uR * uR) * 1.2);
}

// Into clip space; in the reflection pass, mirrored in the floor first. No depth buffer, so z is free.
vec4 place(vec3 p) {
  if (uMirror > 0.5) p.y = 2.0 * uFloor - p.y;
  vec3 q = (p - uEye) * uCamera;
  return vec4(q.x / uTan.x, q.y / uTan.y, 0.0, q.z);
}
`;

/** Fragment shaders only: the lamp's light along a ray, the tone mapping, and the last touches. */
const SHADING = /* glsl */ `
const vec3 MILK = vec3(0.78, 0.87, 1.0); // the lamp's light scattered inside the glass

${SCATTER}
${TONE}

// What a ray from o sees of the lamp: its halo and its glow, weighed.
vec3 halo(vec3 o, vec3 d, float wide, float tight) {
  vec2 s = scatter(o, d, uLight, 0.0, FAR);
  return uLamp * (s.x * wide + s.y * tight);
}

// A colour off the spectrum, for pearly sheens.
vec3 spectrum(float h) {
  return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
}

// What every part of the creature has in common, last: the far side of the body dims, so does the
// tail, and the reflection is fainter the further it is under the floor.
vec4 finish(vec3 color, vec3 p, float x, float cover) {
  color *= exp(-max(dot(p - uCentre, uCamera[2]) / uR, 0.0) * 0.28);
  color *= 1.0 - 0.4 * x;
  if (uMirror > 0.5) color *= 0.28 * exp(-(p.y - uFloor) * 0.6);
  return vec4(tone(color) * cover, 1.0);
}
`;

/** Reading the body texture, and the shape of the body around its spine. */
const SPINE = /* glsl */ `
uniform sampler2D uBody;

vec4 joint(int i) { return texelFetch(uBody, ivec2(clamp(i, 0, JOINTS - 1), 0), 0); }
vec3 sideOf(int i) { return texelFetch(uBody, ivec2(clamp(i, 0, JOINTS - 1), 1), 0).xyz; }
vec3 tangentOf(int i) { return texelFetch(uBody, ivec2(clamp(i, 0, JOINTS - 1), 2), 0).xyz; }
vec4 feeler(int f, int i) { return texelFetch(uBody, ivec2(clamp(i, 0, FEELER_POINTS - 1), 3 + f), 0); }

// A smooth curve through four points (Catmull-Rom), at f between the middle two; and its slope.
vec3 curve(vec3 a, vec3 b, vec3 c, vec3 d, float f) {
  return 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * (b - c) + d - a) * f * f * f);
}
vec3 slope(vec3 a, vec3 b, vec3 c, vec3 d, float f) {
  return 0.5 * ((c - a) + 2.0 * (2.0 * a - 5.0 * b + 4.0 * c - d) * f + 3.0 * (3.0 * (b - c) + d - a) * f * f);
}

// The spine at j (0 = head, JOINTS - 1 = the tail's tip): where it runs, its tangent t (toward the
// head), its side axis s, and how far out of the lamp it has come.
vec3 spine(float j, out vec3 t, out vec3 s, out float open) {
  int i = min(int(j), JOINTS - 2);
  float f = j - float(i);
  vec4 b = joint(i);
  vec4 c = joint(i + 1);
  t = normalize(mix(tangentOf(i), tangentOf(i + 1), f));
  s = mix(sideOf(i), sideOf(i + 1), f);
  s = normalize(s - t * dot(s, t));
  open = mix(b.w, c.w, f);
  return curve(joint(i - 1).xyz, b.xyz, c.xyz, joint(i + 2).xyz, f);
}

// How thick the body is at j: a bulb behind the head, a long gentle taper, a rounded nose, a fine tail.
float girth(float j) {
  float x = j / float(JOINTS - 1);
  float a = (x - 0.15) / 0.17;
  float b = (x - 0.45) / 0.3;
  float r = 0.03 + 0.08 * exp(-a * a) + 0.028 * exp(-b * b);
  float nose = sqrt(max(1.0 - pow(max(1.0 - j / 2.2, 0.0), 2.0), 0.0));
  return uR * r * nose * (1.0 - smoothstep(0.62, 1.0, x));
}

// Which corner of which quad this vertex is: quads of two triangles, six vertices each.
int quadOf(out float eu, out float ev) {
  int quad = gl_VertexID / 6;
  int k = gl_VertexID - quad * 6;
  eu = (k == 1 || k == 4 || k == 5) ? 1.0 : 0.0;
  ev = (k == 2 || k == 3 || k == 5) ? 1.0 : 0.0;
  return quad;
}
`;

/** The sky, the floor with the lamp's pool of light and its reflection, and the haze around the lamp. */
export const BACKGROUND = `${HEADER}${COMMON}${SHADING}
uniform vec2 uResolution;
out vec4 outColor;

vec3 sky(vec3 d) {
  float h = abs(d.y);
  return vec3(0.0003, 0.0007, 0.0018) * (1.0 - 0.8 * smoothstep(0.0, 0.6, h)) + vec3(0.0005, 0.001, 0.0024) * exp(-h * 30.0);
}

vec3 haze(vec3 o, vec3 d, float far) {
  vec2 s = scatter(o, d, uLight, 0.0, far);
  return uLamp * (s.x * 0.0016 + s.y * 0.0018);
}

void main() {
  vec2 ndc = gl_FragCoord.xy / uResolution * 2.0 - 1.0;
  vec3 d = normalize(uCamera * vec3(ndc * uTan, 1.0));
  vec3 color = sky(d);
  float far = FAR;
  if (d.y < -1e-4) {
    float t = (uFloor - uEye.y) / d.y;
    if (t < FAR) {
      far = t;
      vec3 w = uEye + d * t;
      vec3 r = vec3(d.x, -d.y, d.z);
      float m = 1.0 + d.y; // 1 - cos of the angle to the floor's normal
      float fresnel = 0.02 + 0.98 * m * m * m * m * m;
      vec3 l = uLight - w;
      float l2 = dot(l, l);
      vec3 pool = uLamp * (l.y * inversesqrt(l2) * 0.012 / (l2 + 0.35)); // the lamp lighting the floor
      vec3 ground = pool + vec3(0.0002, 0.0004, 0.0009) + (sky(r) + haze(w, r, FAR)) * fresnel * 0.6;
      color = mix(ground, color, smoothstep(FAR * 0.3, FAR, t)); // far off, the floor melts into the dark
    }
  }
  color += haze(uEye, d, far);
  outColor = vec4(tone(color), 1.0); // into a 10-bit target; dithered on the way to the screen
}`;

/** The body's tubes: ring after ring round the spine. */
export const BODY_VERTEX = `${HEADER}${COMMON}${SPINE}
uniform int uRings; // rings per joint
uniform int uSides; // quads round each ring
uniform int uLayer; // 0 the skin, 1 the core, 2 the nerve

out vec3 vP;
out vec3 vN;
out vec2 vCell;
out float vX;
out float vPx;

void main() {
  float eu, ev;
  int quad = quadOf(eu, ev);
  int ring = quad / uSides;
  float j = (float(ring) + ev) / float(uRings);
  float angle = (float(quad - ring * uSides) + eu) / float(uSides) * TAU;
  vec3 t, s;
  float open;
  vec3 centre = spine(j, t, s, open);
  vec3 u = cross(s, t);
  float x = j / float(JOINTS - 1);
  float c = cos(angle);
  float sn = sin(angle);
  float bead = cos(TAU * j); // fullest at each joint
  float squash = FLATTEN;
  float r;
  if (uLayer == 0) {
    r = girth(j) * (0.9 + 0.1 * bead);
  } else if (uLayer == 1) {
    r = girth(j) * 0.42 * (0.62 + 0.38 * bead);
  } else {
    r = uR * 0.009 * (0.65 + 0.35 * bead) * (1.0 - smoothstep(0.7, 1.0, x));
    squash = 1.0;
  }
  r *= smoothstep(0.0, 1.0, open); // still inside the lamp: nothing yet
  vP = centre + (c * s + sn * u * squash) * r;
  vN = normalize(c * s + sn * u / squash);
  vCell = vec2(j * 0.55, angle / TAU * 6.9282); // a whole number of honeycomb rows round the body
  vX = x;
  vPx = r / (uPixel * distance(uViewer, vP));
  gl_Position = place(vP);
}`;

/**
 * The body's glass: the lamp mirrored at the rims, seen bent through it (each colour a little
 * differently), and scattered inside it, most where you look straight through and with the lamp behind;
 * a pearly sheen at the rims and a faint honeycomb in the skin. The nerve carries beads of light.
 */
export const BODY_FRAGMENT = `${HEADER}${COMMON}${SHADING}
uniform int uLayer;

in vec3 vP;
in vec3 vN;
in vec2 vCell;
in float vX;
in float vPx;
out vec4 outColor;

// Distance to the nearest wall of a honeycomb whose cells are a unit across.
float honeycomb(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
  vec2 q = abs(dot(h.xy, h.xy) < dot(h.zw, h.zw) ? h.xy : h.zw);
  return 0.5 - max(dot(q, s * 0.5), q.x);
}

void main() {
  vec3 v = normalize(uViewer - vP);
  vec3 n = normalize(vN);
  if (dot(n, v) < 0.0) n = -n; // the far wall, seen through the near one
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  vec3 toLamp = normalize(uLight - vP);
  float near = nearness(vP);
  float glow = near * (0.35 + 1.2 * pow(max(dot(-v, toLamp), 0.0), 3.0));
  // The outline softens over its last pixel, for want of antialiasing.
  float cover = clamp(vPx * ndv * ndv * 1.5, 0.0, 1.0);

  if (uLayer == 2) {
    float pulse = pow(0.5 + 0.5 * sin(vX * 28.0 - uTime * 3.0), 6.0); // running tailward
    vec3 color = uTint * (0.015 + 0.35 * pulse) * (1.0 - 0.6 * vX) * (0.4 + near);
    outColor = finish(color, vP, vX, cover);
    return;
  }

  float m = 1.0 - ndv;
  float fresnel = 0.04 + 0.96 * m * m * m * m * m;
  vec3 mirrored = halo(vP, reflect(-v, n), 0.0016, 0.0018);
  vec3 through;
  for (int k = 0; k < 3; k++) {
    vec3 bent = refract(-v, n, 1.0 / (1.12 + float(k - 1) * 0.035));
    bent = normalize(bent - n * dot(bent, n) * 0.6); // a thin wall bends the view less than solid glass
    vec3 seen = halo(vP, bent, 0.0024, 0.0012);
    through[k] = seen[k];
  }
  float facing = pow(ndv, 1.8);
  vec3 color = mirrored * fresnel * 0.8 + through * (1.0 - fresnel) * 0.45;
  color += MILK * (0.003 + 0.05 * facing) + MILK * glow * (0.05 + 0.3 * facing);
  color += mix(vec3(1.0), spectrum(ndv * 1.4 + 0.15), 0.35) * pow(m, 2.5) * (0.02 + near * 0.2);
  color *= 0.6;
  if (uLayer == 0) {
    float wall = honeycomb(vCell);
    float line = 1.0 - smoothstep(0.0, max(0.05, fwidth(wall) * 1.5), wall);
    color += mix(MILK, spectrum(ndv * 1.2 + vCell.x * 0.15), 0.2) * line * (0.008 + 0.035 * pow(ndv, 0.7) + near * 0.3 * (0.4 + 0.6 * ndv));
  } else {
    color *= 0.75;
  }
  vec3 h = normalize(toLamp + v);
  float nh = abs(dot(n, h));
  color += mix(uTint, vec3(1.0), 0.6) * (pow(nh, 400.0) * 3.0 + pow(nh, 40.0) * 0.12) * near;
  outColor = finish(color, vP, vX, cover);
}`;

/** Legs, their fins, and the feelers: strips along curves. */
export const STRAND_VERTEX = `${HEADER}${COMMON}${SPINE}
uniform int uPart;     // 0 the legs, 1 their fins, 2 the feelers
uniform int uSections; // quads along each leg
uniform int uRibs;     // legs round each joint
uniform int uFirstLeg; // the first joint with legs

out vec3 vP;
out vec3 vT;       // along the strand
out vec3 vB;       // across it
out float vAcross; // -1 to 1 across it
out float vU;      // 0 at the root, 1 at the tip
out float vX;      // 0 at the head, 1 at the tail
out float vPx;     // half its width, in pixels
out float vFade;   // the share of that width it really has (a hair is drawn a pixel wide, fainter)
out float vBeat;
out float vBreath;

void main() {
  float eu, ev;
  int quad = quadOf(eu, ev);
  float across = eu * 2.0 - 1.0;
  vec3 p;
  vec3 along;
  vec3 fin = vec3(0.0);
  float width = 0.0;
  float span = 0.0;
  vBeat = 0.0;
  vBreath = 0.0;

  if (uPart == 2) {
    // A feeler: a curve through its points, three quads between each two.
    int per = (FEELER_POINTS - 1) * 3;
    int f = quad / per;
    float j = (float(quad - f * per) + ev) / 3.0;
    int i = min(int(j), FEELER_POINTS - 2);
    float fr = j - float(i);
    vec4 a = feeler(f, i - 1);
    vec4 b = feeler(f, i);
    vec4 c = feeler(f, i + 1);
    vec4 d = feeler(f, i + 2);
    p = curve(a.xyz, b.xyz, c.xyz, d.xyz, fr);
    along = slope(a.xyz, b.xyz, c.xyz, d.xyz, fr);
    float k = j / float(FEELER_POINTS - 1);
    vec3 wave = cross(along, uCamera[1]);
    p += wave * inversesqrt(max(dot(wave, wave), 1e-10)) * uR * 0.03 * sin(uBeat * 2.2 - j * 0.45) * smoothstep(0.0, 0.5, k);
    width = uR * 0.0045 * (1.0 - 0.8 * k) * mix(b.w, c.w, fr);
    vU = 0.4 + 0.6 * k;
    vX = f < 2 ? 0.0 : 1.0;
  } else {
    // A leg: sticks out of the joint, sweeps back and curls toward its tip, and strokes back and forth
    // in a wave that runs down the body (each side a quarter stroke apart). Folded back until its joint
    // is out of the lamp.
    int leg = quad / uSections;
    int seg = uFirstLeg + leg / uRibs;
    int rib = leg - (leg / uRibs) * uRibs;
    float u = (float(quad - leg * uSections) + ev) / float(uSections);
    vec4 jt = joint(seg);
    vec3 t = tangentOf(seg);
    vec3 s = sideOf(seg);
    vec3 up = cross(s, t);
    float open = smoothstep(0.0, 1.0, jt.w);
    float x = float(seg) / float(JOINTS - 1);
    float angle = (float(rib) + 0.5) / float(uRibs) * TAU + float(seg & 1) * PI / float(uRibs);
    float ca = cos(angle);
    float sa = sin(angle);
    vec3 outward = normalize(ca * s + sa * up * 0.42);
    vec3 root = jt.xyz + (ca * s + sa * up * FLATTEN) * girth(float(seg)) * 0.9 * open;
    float edge = pow(abs(ca), 6.0); // longest out to the sides
    float wing = smoothstep(0.44, 0.2, x); // the front legs fan out into wings
    float leaf = pow(max(sin(PI * clamp((x + 0.03) / 0.46, 0.0, 1.0)), 0.0), 0.7);
    float taper = smoothstep(0.0, 0.04, x + 0.01) * mix(1.0, 0.12, pow(smoothstep(0.12, 1.0, x), 1.15));
    float breath = sin(uBeat * 1.1 - x * 9.0) * (0.25 + 0.75 * uSwim);
    float len = uR * mix((0.1 + 0.3 * ca * ca) * taper, 0.07 + 0.8 * edge * leaf, wing) * (0.3 + 0.7 * open)
      * (1.0 + 0.12 * breath) * smoothstep(1.0, 3.4, float(seg)) * (1.0 - smoothstep(0.8, 1.0, x));
    float beat = sin(uBeat * 2.6 - float(seg) * 0.42 + (ca > 0.0 ? 0.0 : 1.5708));
    float th = 1.3 + 0.75 * u * u + 0.3 * beat + wing * 0.3 * u * u * u + 0.3 * breath; // from straight ahead
    float dth = 1.5 * u + wing * 0.9 * u * u;
    th = mix(2.95, th, open);
    dth *= open;
    vec3 dir = outward * sin(th) + t * cos(th);
    p = root + dir * len * u;
    along = dir + (outward * cos(th) - t * sin(th)) * dth * u;
    width = uR * 0.013 * pow(1.0 - u, 0.75) * (0.6 + 0.4 * taper) * mix(0.3, 1.0, clamp(len / (uR * 0.12), 0.0, 1.0))
      * smoothstep(0.0, 0.06, u + 0.02);
    fin = normalize(cross(outward, t)); // square to the leg's own plane: round the body
    span = uR * 0.06 * pow(max(sin(PI * u), 0.0), 0.9) * (1.0 - 0.45 * u) * (0.5 + 0.5 * taper) * clamp(len / (uR * 0.12), 0.0, 1.0);
    vU = u;
    vX = x;
    vBeat = beat;
    vBreath = breath;
  }

  along *= inversesqrt(max(dot(along, along), 1e-12));
  float pixel = uPixel * distance(uViewer, p);
  vec3 b;
  if (uPart == 1) {
    b = fin;
    p += b * span * across;
    vPx = span / pixel;
    vFade = 1.0;
  } else {
    b = cross(along, uViewer - p);
    b *= inversesqrt(max(dot(b, b), 1e-12));
    float drawn = max(width, pixel * 0.7);
    p += b * drawn * across;
    vPx = drawn / pixel;
    vFade = width / drawn;
  }
  vP = p;
  vT = along;
  vB = b;
  vAcross = across;
  gl_Position = place(p);
}`;

/**
 * Legs and feelers are glass hairs: round (their normal swings across the strip), mirroring and bending
 * the lamp, with a highlight along them a little apart for each colour, so they streak like rainbows.
 * Fins glow softly blue along their middle, pulsing with the stroke.
 */
export const STRAND_FRAGMENT = `${HEADER}${COMMON}${SHADING}
uniform int uPart;

in vec3 vP;
in vec3 vT;
in vec3 vB;
in float vAcross;
in float vU;
in float vX;
in float vPx;
in float vFade;
in float vBeat;
in float vBreath;
out vec4 outColor;

const vec3 FIN = vec3(0.36, 0.56, 1.0);

void main() {
  vec3 v = normalize(uViewer - vP);
  vec3 toLamp = normalize(uLight - vP);
  float near = nearness(vP);
  float glow = near * (0.35 + 1.2 * pow(max(dot(-v, toLamp), 0.0), 3.0));

  if (uPart == 1) {
    float body = pow(max(1.0 - abs(vAcross), 0.0), 2.5) * 0.05;
    vec3 color = FIN * body * (0.55 + 0.45 * vBreath + 0.25 * vBeat) * (0.7 + 0.3 * vU) + MILK * body * glow * 1.2;
    outColor = finish(color, vP, vX, 1.0);
    return;
  }

  vec3 t = normalize(vT);
  float ac = clamp(vAcross, -1.0, 1.0);
  vec3 face = v - t * dot(v, t);
  face *= inversesqrt(max(dot(face, face), 1e-12));
  vec3 n = normalize(normalize(vB) * ac + face * sqrt(1.0 - ac * ac));
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float m = 1.0 - ndv;
  float fresnel = (0.04 + 0.96 * m * m * m * m * m) * 0.9;
  vec3 color = halo(vP, reflect(-v, n), 0.0016, 0.0018) * fresnel;
  color += halo(vP, refract(-v, n, 0.9), 0.0012, 0.0005) * (1.0 - fresnel) * (0.4 + 0.6 * vU);
  float wrap = max(dot(n, toLamp) + 0.4, 0.0) / 1.4;
  color += uTint * near * wrap * wrap * 0.03;
  vec3 h = normalize(toLamp + v);
  float along = dot(t, h);
  vec3 shine;
  for (int k = 0; k < 3; k++) {
    float a = along + float(k - 1) * 0.06;
    float sn = sqrt(max(1.0 - a * a, 0.0));
    shine[k] = pow(sn, 180.0) * 1.6 + pow(sn, 14.0) * 0.09;
  }
  color += mix(vec3(1.0), uTint, 0.2) * shine * near * (0.5 + 0.5 * vU);
  color += vec3(0.3, 0.6, 1.0) * 0.003; // so legs far from the lamp still show
  float cover = clamp((1.0 - abs(vAcross)) * vPx, 0.0, 1.0) * vFade;
  outColor = finish(color, vP, vX, cover);
}`;

/** Specks drifting in the dark: still squares facing the camera, as big as their blur. */
export const DUST_VERTEX = `${HEADER}${COMMON}
layout(location = 0) in vec4 aSeed; // where in the view (-1 to 1 across, up and deep), and a random 0-1

uniform vec3 uRestEye;
uniform mat3 uRest;    // the resting camera's axes: the specks hang still while the camera sways
uniform float uFocus;  // the distance in focus: the lamp's

out vec2 vCorner;
out vec3 vC;
out float vBlur;
out float vSharp;
out float vSize;
out float vSeed;

void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec4 s = aSeed;
  float z = mix(2.6, 18.0, pow(s.z * 0.5 + 0.5, 0.85));
  float y = (fract(s.y * 0.5 + 0.5 - uTime * 0.004 * (1.0 + s.w) + s.w) * 2.0 - 1.0) * z * uTan.y * 1.15; // sinking slowly
  float x = s.x * z * uTan.x * 1.15 + 0.15 * sin(uTime * 0.09 + s.w * 17.0);
  z += 0.15 * cos(uTime * 0.07 + s.w * 23.0);
  vec3 c = uRestEye + uRest * vec3(x, y, z);
  float dist = distance(c, uEye);
  float blur = min(abs(dist - uFocus) * 0.011, 0.3);
  float sharp = 0.0045 * (0.6 + 0.8 * s.w);
  float size = max(sharp + blur, uPixel * dist * 1.2);
  if (c.y < uFloor) size = 0.0;
  gl_Position = place(c + (uCamera[0] * corner.x + uCamera[1] * corner.y) * size);
  vCorner = corner;
  vC = c;
  vBlur = blur;
  vSharp = sharp;
  vSize = size;
  vSeed = s.w;
}`;

/** A speck: a soft dot in focus, a hard-edged disc of light out of it (dimmer, the bigger it grows). */
export const DUST_FRAGMENT = `${HEADER}${COMMON}${SHADING}
uniform float uFocus;
uniform float uReveal;

in vec2 vCorner;
in vec3 vC;
in float vBlur;
in float vSharp;
in float vSize;
in float vSeed;
out vec4 outColor;

void main() {
  float d = length(vCorner);
  if (d > 1.0) discard;
  vec3 l = vC - uLight;
  float lit = 1.0 / (1.0 + dot(l, l) * 3.0);
  float spread = pow(min(vSharp / vSize, 1.0), 2.0);
  float bokeh = clamp(vBlur * 150.0, 0.0, 1.0);
  float profile = mix(1.0 - d, smoothstep(1.0, 0.75, d) * (0.7 + 0.3 * d), bokeh);
  float twinkle = 0.75 + 0.25 * sin(uTime * (0.8 + vSeed * 2.0) + vSeed * 40.0);
  float far = exp(-max(distance(vC, uEye) - uFocus, 0.0) * 0.07);
  vec3 color = mix(uTint, vec3(1.0), 0.35) * uReveal * twinkle * profile * (0.18 * far + uPower * 2.4 * lit) * mix(1.0, spread, 0.8);
  outColor = vec4(tone(color * 0.1), 1.0);
}`;
