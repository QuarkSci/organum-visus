import * as T from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { scatter2D, wavy } from '@/engine/organic'
import { HALF_ANGLE, polar, range, sampleFace, shell, solid, cells, vessels, type Spot, type Surface } from './sector'

// Globe radius and arc length are in 10 µm units; s = 0 at the iris root.
// The wall turns continuously from limbus toward ora serrata.
const R = 1200
export const ORA = 600
export const PROCESS_END = 200
export const angleAt = (s: number) => Math.PI / 3 - s / R
const wallWave = wavy(1.1, .025, 396)
export function wallPoint(s: number, a: number, depth: number) {
  // Anterior retinal margin is serrated, without detaching its neighbours.
  const tooth = 8 * Math.cos(a * Math.PI * 12 / (2 * HALF_ANGLE)) * Math.max(0, 1 - Math.abs(s - ORA) / 75)
  const angle = angleAt(s + tooth)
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
const taperMuscle = (s: number) => s < 180 ? 1 : .04 + .96 * Math.cos(Math.PI / 2 * (s - 180) / (ORA - 180)) ** 2
const merid = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * .34 * taperMuscle(s)
const radial = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * .60 * taperMuscle(s)
const circ = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * .80 * taperMuscle(s)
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
const anterior = range(0, PROCESS_END, 10)
const posterior = range(PROCESS_END, ORA, 6)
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
  { sid: 'processus-ciliares', lo: core, hi: processCore },
  { sid: 'ciliary-basal', lo: processCore, hi: processDepth },
  { sid: 'ciliary-pig-epi', lo: processDepth, hi: pig },
  { sid: 'ciliary-npe', lo: pig, hi: npe },
].map(({ sid, lo, hi }) => ({
  sid, a: wallPoint(80, crestAngles[2], lo(80, crestAngles[2])), b: wallPoint(80, crestAngles[2], hi(80, crestAngles[2])),
}))

function muscleCells(ctx: SceneCtx) {
  muscleBands.forEach(({ sid, lo, hi }, n) => {
    const spots: Spot[] = []
    for (const [u, v] of scatter2D({ w: 28, d: 10, minDist: 1.8, seed: 397 + n })) {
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
    const profiles: Spot[] = scatter2D({ w: 80, d: 16, minDist: 4.1, seed: 60 + n }).map(([u,v]) => {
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
      for (const [u, v] of scatter2D({ w: 25, d: 3, minDist: 1.05, seed: seed + center })) {
        const s = center + u, a = v / 680
        const p = sampleFace(all, foldAngles, s, a, (u,v) => wallPoint(u,v,(lo(u,v)+hi(u,v))/2))
        const h = angleAt(s)
        spots.push({ p, axis: [Math.cos(h), Math.sin(h), 0], size: [.52,.52,.52] })
      }
    }
    for (const [u,v] of scatter2D({ w: 17, d: 1.8, minDist: 1.05, seed: seed + 15 })) {
      const s = 352 + u, a = HALF_ANGLE - (.6 + Math.abs(v))/850, h = angleAt(s)
      const p = sampleFace(all, foldAngles, s, a, (x,z) => wallPoint(x,z,(lo(x,z)+hi(x,z))/2))
      spots.push({ p, axis: [Math.cos(h),Math.sin(h),0], size: [.52,.52,.52] })
    }
    cells(ctx, sid, spots, seed)
  }
}

export function buildCiliaryBody(ctx: SceneCtx) {
  band(ctx, 'ciliary-supra', constant(0), supra)
  for (const { sid, lo, hi } of muscleBands) band(ctx, sid, lo, hi)
  band(ctx, 'ciliary-stroma', circ, core, anterior)
  band(ctx, 'corpus-ciliare', circ, core, posterior)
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
    range(30, 170, 9).map(s => wallPoint(s, a + delta + .002 * Math.sin(s * .08 + i + j),
      basal(s, a) + fold(s, a + delta) * .58))))
  vessels(ctx, 'process-capillary', paths, .65, .75)
  muscleCells(ctx)
  epithelialCells(ctx)
}

// Small posterior continuation, not a second detached choroid block.
const posteriorEnd = 690
const oraStrip = range(ORA, ORA + 10, 2)
const beyondOra = range(ORA + 10, posteriorEnd, 6)
const back = [...oraStrip, ...beyondOra.slice(1)]
export function buildContext(ctx: SceneCtx) {
  const scleraDepth = (s: number) => -(50 + 5 * Math.cos(s / 190))
  band(ctx, 'limbus', scleraDepth, constant(0), range(-120, 0, 8))
  band(ctx, 'sclera', scleraDepth, constant(0), [...all, ...back.slice(1)])
  band(ctx, 'choroidea', constant(0), constant(13), back)
  // The pigmented epithelium ends at the scalloped transition to the retinal wall.
  band(ctx, 'ora-serrata', constant(13), constant(16), oraStrip)
  band(ctx, 'r01-rpe', constant(13), constant(14.4), beyondOra)

  // Lens edge only. The complete lens is available in its own scene.
  // 9.4 mm equatorial diameter, 4 mm axial thickness; centre location schematic.
  const lensY = -225
  const lensR = (s: number) => 470 * Math.sqrt(1 - ((s - lensY) / 200) ** 2)
  const lensSurface = (off: number): Surface => (y, a) => polar(lensR(y) - off, y, a)
  const yy = range(lensY - 106, lensY + 106, 12)
  solid(ctx, 'lens', shell(yy, foldAngles, lensSurface(.7), (y,a) => polar(390,y,a)))
  solid(ctx, 'lens-capsule', shell(yy, foldAngles, lensSurface(0), lensSurface(.7)))
  const fibers = new T.InstancedMesh(new T.CylinderGeometry(.24, .24, 1, 6), ctx.material('zonula', { opacity: .72 }), crestAngles.length * 12)
  const o = new T.Object3D(), up = new T.Vector3(0,1,0)
  let n = 0
  for (const a of crestAngles) for (let i = 0; i < 12; i++) {
    const s = 62 + (i % 6) * 14, az = a + (i - 5.5) * .0018
    const start = new T.Vector3(...wallPoint(s, az, npe(s,az)))
    const y = lensY + (i < 6 ? 1 : -1) * (20 + (i % 6) * 12)
    const end = new T.Vector3(...lensSurface(0)(y, az * .94))
    const d = end.clone().sub(start)
    o.position.copy(start).lerp(end,.5)
    o.quaternion.setFromUnitVectors(up,d.clone().normalize())
    o.scale.set(1,d.length(),1); o.updateMatrix()
    fibers.setMatrixAt(n++,o.matrix)
  }
  fibers.instanceMatrix.needsUpdate = true
  Object.assign(fibers.userData, { sid: 'zonula', noCap: true })
  ctx.root.add(fibers)
}

export const contextLayers: NonNullable<SceneModule['layers']> = [
  { sid: 'limbus', a: wallPoint(-65, HALF_ANGLE, -55), b: wallPoint(-65, HALF_ANGLE, 0) },
  { sid: 'sclera', a: wallPoint(360, HALF_ANGLE, -50), b: wallPoint(360, HALF_ANGLE, 0) },
  { sid: 'corpus-ciliare', a: wallPoint(360, HALF_ANGLE, 0), b: wallPoint(360, HALF_ANGLE, 13) },
  { sid: 'choroidea', a: wallPoint(652, HALF_ANGLE, 0), b: wallPoint(652, HALF_ANGLE, 13) },
  { sid: 'ora-serrata', a: wallPoint(605, HALF_ANGLE, 13), b: wallPoint(605, HALF_ANGLE, 16) },
]
