import * as T from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { scatter2D, wavy } from '@/engine/organic'
import { HALF_ANGLE, polar, range, shell, solid, cells, vessels, type Spot, type Surface } from './sector'

// Globe radius and arc length are in 10 µm units; s = 0 at the iris root.
// The wall turns continuously from limbus toward ora serrata.
const R = 1200
export const ORA = 600
export const PROCESS_END = 200
export const angleAt = (s: number) => Math.PI / 3 - s / R
const wallWave = wavy(1.1, .025, 396)
export function wallPoint(s: number, a: number, depth: number) {
  const angle = angleAt(s)
  const relief = wallWave(s, 600 * a) * Math.min(1, Math.abs(s) / 25)
  return polar(600 + R * (Math.cos(angle) - .5) - (depth + relief) * Math.cos(angle),
    R * (Math.sin(angle) - Math.sqrt(3) / 2) - (depth + relief) * Math.sin(angle), a)
}
// Ciliary body thickness measured normal to the wall: 460 µm at root,
// 700 µm maximum in the anterior body, tapering into the pars plana.
export function bodyDepth(s: number, a: number) {
  const base = s <= 60 ? 46 + 24 * Math.sin(Math.PI * s / 120)
    : s <= 300 ? 13 + 57 * Math.cos(Math.PI / 2 * (s - 60) / 240) ** 2 : 13
  return base + .65 * Math.sin(s * .055) * Math.cos(a * 24) * Math.sin(Math.PI * s / ORA)
}
const supra = () => 3
const merid = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * .34
const radial = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * .60
const circ = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * .80
// All interfaces are generated once and reused by the two adjacent solids.
const core = (s: number, a: number) => bodyDepth(s, a) - 2.7 - .35
const basal = (s: number, a: number) => bodyDepth(s, a) - 2.4

// Five full ridges in this 25° sector (~72 in the complete circumference).
// The length and height of the folds are respectively 2.0 mm and 0.8 mm.
export const crestAngles = [-2, -1, 0, 1, 2].map(i => i * 2 * HALF_ANGLE / 5)
export function fold(s: number, a: number) {
  if (s <= 0 || s >= PROCESS_END) return 0
  const f = Math.sin(Math.PI * s / PROCESS_END) ** 1.5
  // Small rounded valleys make a continuous corrugated epithelium.
  return 80 * f * Math.cos(Math.PI * a / (2 * HALF_ANGLE / 5)) ** 6
}
export const processDepth = (s: number, a: number) => basal(s, a) + fold(s, a)
const processCore = (s: number, a: number) => processDepth(s, a) - .3
const pig = (s: number, a: number) => processDepth(s, a) + 1.2
const npe = (s: number, a: number) => processDepth(s, a) + 2.4

type Depth = (s: number, a: number) => number
const face = (fn: Depth): Surface => (s, a) => wallPoint(s, a, fn(s, a))
const constant = (x: number) => () => x
// Dense angular samples capture the 5 radial ridges, including the zero section.
const foldAngles = range(-HALF_ANGLE, HALF_ANGLE, 40)
const anterior = range(0, PROCESS_END, 12)
const posterior = range(PROCESS_END, ORA, 10)
const all = [...anterior, ...posterior.slice(1)]
const muscleBands = [
  { sid: 'm-ciliaris-merid', lo: supra, hi: merid },
  { sid: 'm-ciliaris-radial', lo: merid, hi: radial },
  { sid: 'm-ciliaris-circ', lo: radial, hi: circ },
] as const
const band = (ctx: SceneCtx, sid: string, lo: Depth, hi: Depth, ss = all, aa = foldAngles) =>
  solid(ctx, sid, shell(ss, aa, face(lo), face(hi)))

export const ciliaryLayers: NonNullable<SceneModule['layers']> = [
  { sid: 'ciliary-supra', lo: constant(0), hi: supra },
  ...muscleBands,
  { sid: 'ciliary-stroma', lo: circ, hi: core },
  { sid: 'ciliary-basal', lo: processCore, hi: processDepth },
  { sid: 'ciliary-pig-epi', lo: processDepth, hi: pig },
  { sid: 'ciliary-npe', lo: pig, hi: npe },
].map(({ sid, lo, hi }) => ({
  sid, a: wallPoint(65, HALF_ANGLE, lo(65, HALF_ANGLE)), b: wallPoint(65, HALF_ANGLE, hi(65, HALF_ANGLE)),
}))

function muscleCells(ctx: SceneCtx) {
  muscleBands.forEach(({ sid, lo, hi }, n) => {
    const spots: Spot[] = []
    for (const [u, v] of scatter2D({ w: 36, d: 13, minDist: 1.8, seed: 397 + n })) {
      const s = 66 + u, a = 0
      const low = lo(s, a), high = hi(s, a)
      const depth = (low + high) / 2 + v * Math.min(1, (high - low - 1.4) / 13)
      const h = angleAt(s)
      const axis: Spot['axis'] = n === 0 ? [Math.sin(h), -Math.cos(h), 0]
        : n === 1 ? [Math.sin(h - .8), -Math.cos(h - .8), 0] : [0, 0, 1]
      spots.push({ p: wallPoint(s, a, depth), axis, size: [2.6, .43, .43] })
    }
    cells(ctx, 'm-ciliaris', spots, 185 + n, sid)
    // Long, oblique and end-on bundle profiles are visible even without the cell toggle.
    const profiles: Spot[] = scatter2D({ w: 98, d: 19, minDist: 4.1, seed: 60 + n }).map(([u,v]) => {
      const s = 85 + u, h = angleAt(s), low = lo(s, 0), high = hi(s, 0)
      const depth = (low + high) / 2 + v * Math.min(.8, (high - low - 3) / 19)
      return { p: wallPoint(s, 0, depth), axis: n === 0 ? [Math.sin(h), -Math.cos(h), 0]
        : n === 1 ? [Math.sin(h - .75), -Math.cos(h - .75), 0] : [0, 0, 1], size: [5.0, 1.0, 1.0] }
    })
    const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), ctx.material('m-ciliaris'), profiles.length)
    const o = new T.Object3D(), x = new T.Vector3(1,0,0)
    profiles.forEach((p,i) => {
      o.position.fromArray(p.p); o.scale.fromArray(p.size)
      o.quaternion.setFromUnitVectors(x, new T.Vector3(...p.axis).normalize())
      o.updateMatrix(); mesh.setMatrixAt(i,o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.userData.sid = sid
    mesh.userData.stain = 'm-ciliaris'
    ctx.root.add(mesh)
  })
}

function epithelialCells(ctx: SceneCtx) {
  // Central meridional window in both epithelium layers, on a crest and pars plana.
  for (const [sid, lo, hi, seed] of [
    ['ciliary-pig-epi', processDepth, pig, 101],
    ['ciliary-npe', pig, npe, 102],
  ] as const) {
    const spots: Spot[] = []
    for (const center of [106, 354]) {
      for (const [u, v] of scatter2D({ w: 28, d: 4, minDist: 1.05, seed: seed + center })) {
        const s = center + u, a = v / 680
        const d = (lo(s, a) + hi(s, a)) / 2
        const h = angleAt(s)
        spots.push({ p: wallPoint(s, a, d), axis: [Math.cos(h), Math.sin(h), 0], size: [.52,.52,.52] })
      }
    }
    cells(ctx, sid, spots, seed)
  }
}

export function buildCiliaryBody(ctx: SceneCtx) {
  band(ctx, 'ciliary-supra', constant(0), supra)
  for (const { sid, lo, hi } of muscleBands) band(ctx, sid, lo, hi)
  band(ctx, 'ciliary-stroma', circ, core)
  // The corrugated stromal core starts exactly on the base surface.
  // A small positive base thickness avoids zero-volume endpoints and valley creases.
  // The base stroma already ends at core; the folded layer is placed on the next shared interface.
  // A thin 0.3 unit basal lamina follows the full folded top.
  band(ctx, 'processus-ciliares', core, processCore, anterior)
  band(ctx, 'ciliary-stroma', core, processCore, posterior)
  band(ctx, 'ciliary-basal', processCore, processDepth)
  band(ctx, 'ciliary-pig-epi', processDepth, pig)
  band(ctx, 'ciliary-npe', pig, npe)
  // Fenestrated capillaries are schematically represented as closed blood-filled vascular cores.
  const paths = crestAngles.flatMap((a, i) => [-.0035, .0035].map((delta, j) =>
    range(30, 170, 22).map(s => wallPoint(s, a + delta + .002 * Math.sin(s * .08 + i + j),
      basal(s, a) + fold(s, a + delta) * .58))))
  vessels(ctx, 'process-capillary', paths, .65, .75)
  muscleCells(ctx)
  epithelialCells(ctx)
}

// Added in the final context stage.

