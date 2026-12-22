import { wavy } from '@/engine/organic'
import type { Pt } from './geometry'

// 1 unit = 10 µm. Outer (episcleral) surface up, as in the atlas (fig. 129).
export const HALF_W = 65,
  HALF_D = 45,
  front = HALF_D

// Thickness, µm / 10. Sources: docs/handoff/CX-9a.md.
const THICK = {
  episclera: 5,
  'sclera-propria': 52,
  'lamina-fusca': 3,
  suprachoroid: 3,
  'lamina-vasculosa': 20,
  choriocapillaris: 1,
  bruch: 0.3,
  'r01-rpe': 1.4,
  'r02-photoreceptor-layer': 4.2,
}
export type LayerId = keyof typeof THICK
export const LAYERS = Object.keys(THICK) as LayerId[]
const total = LAYERS.reduce((s, l) => s + THICK[l], 0)

// The wall follows the globe (radius 12 mm) and undulates gently; every boundary adds its own small relief.
const swell = wavy(2.2, 0.022, 129)
export const boundaries = Array.from({ length: LAYERS.length + 1 }, (_, i) => {
  const base = total / 2 - LAYERS.slice(0, i).reduce((s, l) => s + THICK[l], 0)
  const near = Math.min(i ? THICK[LAYERS[i - 1]] : Infinity, i < LAYERS.length ? THICK[LAYERS[i]] : Infinity)
  const own = wavy(Math.min(1.1, near * 0.16), 0.055, 61 + 7 * i)
  return (x: number, z: number) => base - (x * x + z * z) / 2400 + swell(x, z) + own(x, z)
})
export const topOf = (l: LayerId) => boundaries[LAYERS.indexOf(l)]
export const bottomOf = (l: LayerId) => boundaries[LAYERS.indexOf(l) + 1]
/** Height inside a layer: 0 = bottom, 1 = top. */
export const within = (l: LayerId, f: number) => (x: number, z: number) => bottomOf(l)(x, z) * (1 - f) + topOf(l)(x, z) * f

/** The front right corner opens like stairs: each deeper layer shows its outer surface. */
export const NOTCH: Partial<Record<LayerId, Pt>> = {
  episclera: [18, 8],
  'sclera-propria': [18, 8],
  'lamina-fusca': [26, 15],
  suprachoroid: [33, 21],
  'lamina-vasculosa': [42, 27],
  choriocapillaris: [46, 31],
  bruch: [57, 39],
}
export const NET_NOTCH: Pt = [54, 36.5]

export const EDGE = 0.35
function lines(half: number, cuts: number[], step: number) {
  const at = [-half, -half + EDGE, half - EDGE, half, ...cuts.flatMap((c) => [c - EDGE, c])]
  for (let v = -half + step; v < half - step / 2; v += step) if (at.every((a) => Math.abs(a - v) > step * 0.3)) at.push(v)
  return at.sort((a, b) => a - b)
}
const cuts = Object.values(NOTCH)
const uniq = (k: 0 | 1) => [...new Set(cuts.map((c) => c[k]))]
export const GRID = { x: lines(HALF_W, uniq(0), 9), z: lines(HALF_D, uniq(1), 9) }

export const inNotch = (n: Pt | undefined, x: number, z: number, margin = 0) => !!n && x > n[0] - margin && z > n[1] - margin
