// Procedural H&E "tissue" textures for the virtual slide (CL-1). Drawn on the section caps only, in the slide pass.
//
// Coordinates are micrometres in the plane of the cut (vP), so a nucleus is ~5 µm and an erythrocyte ~7.5 µm at
// every scene scale. When a feature would be smaller than a few screen pixels (organ-level scenes) it is enlarged to
// uMinFeat, so it reads as fine grain instead of aliasing. Colors are written as sRGB straight into the render target
// (no three.js color-space chunk), and read back as bytes.

import type { StainClass } from './palette'

export const PATTERN = {
  plain: 0,
  collagen: 1,
  membrane: 2,
  cells: 3,
  dense: 4, // packed nuclei (ONL, INL)
  nuclei: 5, // a single nucleus / cell body: chromatin speckle
  neuropil: 6,
  nerve: 7,
  pigment: 8,
  blood: 9,
  muscle: 10,
  loose: 11,
  lens: 12,
  fluid: 13,
} as const

export type Pattern = keyof typeof PATTERN

export const PATTERN_OF_CLASS: Record<StainClass, Pattern> = {
  collagen: 'collagen',
  membrane: 'membrane',
  cells: 'cells',
  nuclei: 'nuclei',
  neuropil: 'neuropil',
  nerve: 'nerve',
  pigment: 'pigment',
  blood: 'blood',
  muscle: 'muscle',
  loose: 'loose',
  lens: 'lens',
  fluid: 'fluid',
}

/** Structures whose slide look differs from their class (atlas fig. 129: the two nuclear layers are packed nuclei). */
export const PATTERN_OVERRIDE: Record<string, Pattern> = {
  'r04-onl': 'dense',
  'r06-inl': 'dense',
  'r08-gcl': 'cells',
  'lens-bow': 'dense',
}

/**
 * Fibre direction on the slide, radians from the slide's horizontal (the slide is framed with anterior / inner
 * surfaces up, so most eye layers run horizontally). Photoreceptor segments stand vertically.
 */
export const ANGLE_OVERRIDE: Record<string, number> = {
  'r02-photoreceptor-layer': Math.PI / 2,
  'rod-outer-segment': Math.PI / 2,
  'cone-outer-segment': Math.PI / 2,
  'inner-segment': Math.PI / 2,
  rod: Math.PI / 2,
  cone: Math.PI / 2,
  muller: Math.PI / 2,
}

export const slideVertex = /* glsl */ `
uniform vec3 uU;
uniform vec3 uV;
uniform float uUm;
varying vec2 vP;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = vec2(dot(w.xyz, uU), dot(w.xyz, uV)) * uUm;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const slideFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uHem;   // hematoxylin (nuclei)
uniform vec3 uGlass; // empty slide
uniform int uPattern;
uniform float uSeed;
uniform float uAng;  // fibre direction
uniform float uMinFeat; // µm: smallest feature that still spans a few pixels
uniform float uSel;
varying vec2 vP;

float hash1(vec2 p) { p = fract(p * vec2(123.34, 456.21) + uSeed); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { float a = hash1(p); return vec2(a, hash1(p + a + 17.0)); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash1(i), hash1(i + vec2(1, 0)), u.x), mix(hash1(i + vec2(0, 1)), hash1(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }

// Voronoi: x = distance to the nearest site (in cell units), yz = offset from that site, w = site id hash.
vec4 cells(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float best = 9.0; vec2 off = vec2(0); float id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 o = 0.15 + 0.7 * hash2(i + g);
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < best) { best = d; off = r; id = hash1(i + g + 3.1); }
  }
  return vec4(sqrt(best), off, id);
}

float sz(float um) { return max(um, uMinFeat); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// An elongated nucleus inside every Voronoi cell with probability 'prob'. Returns coverage 0..1.
// Small nuclei are enlarged as a whole (same aspect ratio) when they would be thinner than uMinFeat.
float spindle(vec2 p, float cell, float len, float wid, float prob) {
  float k = max(1.0, uMinFeat / wid);
  cell *= k; len *= k; wid *= k;
  vec4 c = cells(p / vec2(cell * 1.6, cell * 0.6)); // cells stretched along the fibres
  if (c.w > prob) return 0.0;
  vec2 q = -c.yz * vec2(cell * 1.6, cell * 0.6); // µm from the site
  float e = length(vec2(q.x / len, q.y / wid));
  return smoothstep(1.0, 0.7, e);
}

// Round nuclei: one per cell, radius r (µm). Returns coverage and a speckle factor.
float roundNuc(vec2 p, float cell, float r, float prob) {
  vec4 c = cells(p / cell);
  if (c.w > prob) return 0.0;
  float d = c.x * cell;
  return smoothstep(r, r * 0.7, d);
}

// Packed round nuclei, one per cell. x = coverage, y = chromatin noise, z = cell id; 'core' = solid part of the radius.
// When too small to resolve, spacing and nucleus grow together (their ratio is what the eye reads as density); far
// beyond that the grain fades to 'mean', the average coverage, as a real section does at low power, instead of
// drawing nuclei hundreds of micrometres wide.
vec3 packedNuc(vec2 p, float cell, float r, float core, float mean) {
  float k = max(1.0, 0.6 * uMinFeat / r);
  vec4 c = cells(p / (cell * k));
  float cover = smoothstep(r * k, r * k * core, c.x * cell * k);
  float far = 0.75 * smoothstep(2.0, 8.0, k);
  return vec3(mix(cover, mean, far), fbm(p / sz(0.9)), mix(c.w, 0.5, far));
}

void main() {
  vec3 base = uColor;
  vec3 col = base;
  vec2 p = vP;
  float grain = vnoise(p / sz(1.2)) - 0.5;

  if (uPattern == 1) { // collagen: wavy eosinophilic bundles + thin dark fibroblast nuclei
    vec2 q = rot(-uAng) * p;
    float warp = fbm(q / sz(40.0)) * sz(14.0);
    float band = sin((q.y + warp) / sz(2.6) * 3.1416);
    float bundle = fbm(vec2(q.x / sz(60.0), (q.y + warp) / sz(9.0)));
    col = base * (0.94 + 0.07 * band + 0.12 * (bundle - 0.5));
    float cleft = fbm(vec2(q.x / sz(70.0), (q.y + warp) / sz(3.5)) + 5.0);
    col = mix(col, vec3(1.0, 0.92, 0.92), smoothstep(0.66, 0.8, cleft) * 0.4); // thin clefts between lamellae
    float n = spindle(vec2(q.x, q.y + warp), 30.0, 7.0, 1.2, 0.2);
    col = mix(col, uHem * 0.9, n * 0.9);
  } else if (uPattern == 2) { // membrane: glassy, homogeneous
    col = base * (1.0 + 0.04 * grain);
  } else if (uPattern == 3) { // cells: pink-lilac cytoplasm, one round nucleus per cell
    vec3 cyto = mix(base, vec3(0.93, 0.66, 0.74), 0.5);
    vec3 n = packedNuc(p, 10.0, 3.2, 0.7, 0.25);
    col = cyto * (0.95 + 0.1 * n.z);
    col = mix(col, uHem * (0.8 + 0.35 * n.y), n.x);
  } else if (uPattern == 4) { // dense: packed hematoxylin nuclei with little eosin between them
    vec3 n = packedNuc(p, 5.6, 2.6, 0.6, 0.55);
    vec3 between = mix(base, vec3(0.92, 0.6, 0.68), 0.55);
    col = mix(between, uHem * (0.75 + 0.4 * n.y), n.x);
  } else if (uPattern == 5) { // nucleus: chromatin speckle
    float chrom = fbm(p / sz(0.8));
    col = base * (0.8 + 0.45 * chrom);
  } else if (uPattern == 6) { // neuropil: pale fibrillar eosin
    vec2 q = rot(-uAng) * p;
    float fib = vnoise(vec2(q.x / sz(1.2), q.y / sz(9.0)));
    col = base * (0.93 + 0.12 * fib) + 0.03 * grain;
  } else if (uPattern == 7) { // nerve: wavy pale fibres + spindle glial nuclei
    vec2 q = rot(-uAng) * p;
    float warp = fbm(q / sz(30.0)) * sz(10.0);
    float fib = sin((q.y + warp) / sz(2.0) * 3.1416);
    col = base * (0.95 + 0.06 * fib);
    col = mix(col, uHem, spindle(vec2(q.x, q.y + warp), 22.0, 6.0, 1.6, 0.45) * 0.85);
  } else if (uPattern == 8) { // pigment: clumps of brown melanin granules in a lighter, pink-brown stroma
    float clump = smoothstep(0.45, 0.7, fbm(p / sz(14.0)));
    vec4 g = cells(p / sz(1.6));
    float granule = smoothstep(0.42, 0.2, g.x);
    vec3 light = mix(base, vec3(0.82, 0.52, 0.46), 0.6);
    col = mix(light, base, clump * 0.8);
    col = mix(col, base * 0.6, granule * (0.25 + 0.6 * clump));
  } else if (uPattern == 9) { // blood: erythrocyte discs with pale centres in pink plasma
    vec4 c = cells(p / sz(7.2));
    float d = c.x * sz(7.2);
    float disc = smoothstep(sz(3.6), sz(3.6) * 0.82, d);
    float centre = smoothstep(sz(1.6), sz(0.6), d);
    vec3 plasma = mix(base, vec3(0.98, 0.86, 0.82), 0.6);
    col = mix(plasma, base * (1.0 - 0.06 * c.w), disc);
    col = mix(col, mix(base, vec3(1.0), 0.35), centre * disc);
  } else if (uPattern == 10) { // muscle: parallel fibres, darker borders, cigar-shaped nuclei
    vec2 q = rot(-uAng) * p;
    float f = abs(fract(q.y / sz(7.0) + 0.15 * vnoise(q / sz(40.0))) - 0.5);
    col = base * (0.93 + 0.1 * smoothstep(0.5, 0.35, f));
    col = mix(col, uHem * 0.95, spindle(q, 24.0, 8.0, 1.5, 0.4) * 0.9);
  } else if (uPattern == 11) { // loose CT: wavy, wispy fibres with clear spaces
    vec2 q = rot(-uAng) * p;
    float warp = fbm(q / sz(30.0)) * sz(16.0);
    float f = fbm(vec2(q.x / sz(28.0), (q.y + warp) / sz(4.0)));
    float wisp = smoothstep(0.4, 0.62, f);
    col = mix(mix(uGlass, base, 0.35), base, wisp);
    float k = max(1.0, uMinFeat / 2.4); // enlarge the spacing with the nucleus, so an overview stays sparse
    col = mix(col, uHem, roundNuc(p, 30.0 * k, 2.4 * k, 0.35) * 0.85);
  } else if (uPattern == 12) { // lens: long parallel fibres, homogeneous eosin
    vec2 q = rot(-uAng) * p;
    float f = abs(fract(q.y / sz(5.0)) - 0.5);
    col = base * (0.96 + 0.05 * smoothstep(0.5, 0.42, f)) + 0.02 * grain;
  } else if (uPattern == 13) { // fluid: empty glass with a faint precipitate
    col = mix(uGlass, base, 0.25 + 0.2 * fbm(p / sz(16.0)));
  } else {
    col = base * (1.0 + 0.05 * grain);
  }

  col *= 1.0 + 0.035 * grain; // section thickness / stain unevenness
  col = mix(col, vec3(1.0), uSel * 0.16);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`
