// S2-fovea geometry model. Units: 1 unit = 10 µm.
// One continuous strip of the posterior pole: fovea centre at x = 0, optic disc centre 3.5 mm nasal (x = 350).
// The block is cut at z = 0 (front face = meridional section through the fovea and the disc centre), z ≤ 0 kept.
// Vitreous side = +y, sclera = -y.
//
// Numbers: docs/research/dimensions.md (AG-0) sections 6–7:
//  - layer thicknesses at the foveola / parafovea / periphery (Loduca 2010, Spaide & Curcio 2011, Hendrickson 2012);
//  - fovea Ø ≈ 1.5 mm, rod-free foveola Ø ≈ 350 µm, FAZ Ø ≈ 580 µm (Samara 2015);
//  - disc 1.76 × 1.92 mm, cup ≈ 0.8 mm, lamina cribrosa ≈ 400 µm thick (Jonas 1988, 2003); To'xtayev pp. 410–411.

export const XD = 350 // disc centre (3.5 mm nasal to the fovea)
export const RD_X = 88 // disc semi-axis, horizontal (1.76 mm / 2)
export const RD_Z = 96 // disc semi-axis, vertical (1.92 mm / 2)
export const X0 = -160
export const X1 = 470
export const Z0 = -100
export const Z1 = 0

export const HCH = 25 // choroid ≈ 250 µm
export const HS = 80 // sclera shown ≈ 800 µm
export const CUP_Y = -14 // floor of the physiological cup
export const RIM_Y = 30 // top of the neuroretinal rim ("bolishsimon balandlik")
export const LAM_TOP = -HCH // lamina cribrosa in the scleral canal, 400 µm thick; starts right under the prelaminar tissue (no gap)
export const LAM_BOT = LAM_TOP - 40
export const NERVE_BOT = -200
export const FOVEOLA_R = 17.5 // rod-free zone radius (350 µm Ø)
export const FOVEA_R = 75 // fovea radius (1.5 mm Ø)
export const MACULA_R = 110 // central macula (≈2–2.2 mm Ø, To'xtayev p. 410 "diametri 2 mm atrofida")
export const FAZ_R = 29 // foveal avascular zone radius (≈580 µm Ø)

// Layer order r01 … r10 (RPE at the bottom, ILM on top).
export const LAYER_SIDS = ['r01-rpe', 'r02-photoreceptor-layer', 'r03-olm', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'r09-nfl', 'r10-ilm'] as const

//                 rpe  pr   olm  onl  opl  inl  ipl  gcl  nfl  ilm
const CENT = [1.6, 7.5, 0.2, 8.5, 1.8, 0, 0, 0, 0, 0.12] // foveola centre
const PARA = [1.4, 5.6, 0.2, 6.5, 2.8, 4.0, 4.2, 4.8, 2.6, 0.2] // parafovea (~1–1.5 mm)
const PERI = [1.1, 4.4, 0.2, 4.2, 2.0, 2.6, 3.0, 1.6, 2.0, 0.2] // towards the periphery / peripapillary

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Normalised elliptic distance to the disc centre (1 = disc margin). */
export const discD = (x: number, z: number) => Math.hypot((x - XD) / RD_X, z / RD_Z)

export interface Profile {
  /** 11 boundaries: y[0] = Bruch side of the RPE … y[10] = vitreal surface of the ILM. */
  y: number[]
  chTop: number
  chBot: number
  scBot: number
  /** 1 = photoreceptors present, 0 = inside the disc. */
  keep: number
}

/** Full vertical profile of the wall at (x, z). */
export function profile(x: number, z: number): Profile {
  const r = Math.hypot(x, z)
  const dd = discD(x, z)
  const sIn = smooth(12, 72, r) // inner layers displaced to the rim
  const sOut = smooth(6, 55, r)
  const e = smooth(80, 300, r) // parafovea → periphery
  const keep = smooth(0.97, 1.08, dd)
  const t: number[] = []
  for (let i = 0; i < 8; i++) {
    const near = i >= 5 ? lerp(CENT[i], PARA[i], sIn) : lerp(CENT[i], PARA[i], sOut)
    t.push(lerp(near, PERI[i], e) * keep)
  }
  const b = lerp(-HCH, 0, smooth(0.92, 1.0, dd))
  const s8 = t.reduce((a, v) => a + v, 0)
  const m = (dd - 1) * RD_X
  const nflOut = 2.6 * sIn * (1 - e) + 2.0 * e + 11 * Math.exp(-Math.max(0, m) / 80)
  const outTop = b + s8 + nflOut
  const topDisc = lerp(CUP_Y, RIM_Y, smooth(0.3, 1.0, dd))
  const top = lerp(topDisc, outTop, smooth(0.9, 1.1, dd))
  const nfl = Math.max(0.02, top - b - s8)
  const y = [b]
  for (let i = 0; i < 8; i++) y.push(y[i] + t[i])
  y.push(y[8] + nfl)
  y.push(y[9] + lerp(CENT[9], PARA[9], sOut))
  const keepS = smooth(0.96, 1.02, dd)
  return { y, chTop: b, chBot: -HCH, scBot: -HCH - HS * keepS, keep }
}

/** Adaptive 1-D sampling: fine where `step` is small. Always includes both ends. */
export function samples(a: number, b: number, step: (v: number) => number): number[] {
  const out = [a]
  let v = a
  while (v < b) {
    v = Math.min(b, v + step(v))
    out.push(v)
  }
  return out
}

export const xSamples = () =>
  samples(X0, X1, (x) => {
    const dF = Math.abs(x)
    const dM = Math.abs(Math.abs(x - XD) - RD_X)
    const dC = Math.abs(x - XD)
    return Math.min(16, 4 + 0.08 * Math.min(dF, dM, dC + 20))
  })

export const zSamples = () => samples(Z0, Z1, (z) => Math.min(12, 4 + 0.08 * Math.abs(z)))

/** Small seeded PRNG: the same layout on every load (stable screenshots). */
export function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
