import * as T from 'three'
import { Builder } from '../S1-wall/geometry'
import type { SceneCtx, SceneModule } from '@/contract'
import { wavy } from '@/engine/organic'
import { HALF_ANGLE, angles, atZ, sectionZ, epitheliumStrip, outward, polar, range, sampleFace, shell, solid, cells, vessels, type Spot, type Surface } from './sector'

// Globe radius and arc length are in 10 µm units; s = 0 at the iris root.
// The wall turns continuously from limbus toward ora serrata.
const R = 1200
export const ORA = 600
export const PROCESS_END = 200
export const angleAt = (s: number) => Math.PI / 3 - s / R
const wallWave = wavy(1.1, 0.025, 396)
export function wallPoint(s: number, a: number, depth: number) {
  // Anterior retinal margin is serrated, without detaching its neighbours.
  const tooth = 8 * Math.cos((a * Math.PI * 12) / (2 * HALF_ANGLE)) * Math.max(0, 1 - Math.abs(s - ORA) / 75)
  const angle = angleAt(s + tooth)
  const relief = wallWave(s, 600 * a) * Math.min(1, Math.abs(s) / 25)
  return polar(600 + R * (Math.cos(angle) - 0.5) - (depth + relief) * Math.cos(angle), R * (Math.sin(angle) - Math.sqrt(3) / 2) - (depth + relief) * Math.sin(angle), a)
}
// Ciliary body thickness measured normal to the wall: 460 µm at root,
// 700 µm maximum in the anterior body, tapering into the pars plana.
export function bodyDepth(s: number, a: number) {
  const base = s <= 60 ? 46 + 24 * Math.sin((Math.PI * s) / 120) : s <= 300 ? 13 + 57 * Math.cos(((Math.PI / 2) * (s - 60)) / 240) ** 2 : 13
  return base + 0.65 * Math.sin(s * 0.055) * Math.cos(a * 24) * Math.sin((Math.PI * s) / ORA)
}
const supra = () => 3
const taperMuscle = (s: number) => (s < 180 ? 1 : 0.04 + 0.96 * Math.cos(((Math.PI / 2) * (s - 180)) / (ORA - 180)) ** 2)
const merid = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * 0.34 * taperMuscle(s)
const radial = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * 0.6 * taperMuscle(s)
const circ = (s: number, a: number) => 3 + (bodyDepth(s, a) - 6) * 0.8 * taperMuscle(s)
// All interfaces are generated once and reused by the two adjacent solids.
const core = (s: number, a: number) => bodyDepth(s, a) - 2.7 - 0.35
const basal = (s: number, a: number) => bodyDepth(s, a) - 2.4

// Five full ridges in this 25° sector (~72 in the complete circumference).
// The length and height of the folds are respectively 2.0 mm and 0.8 mm.
export const crestAngles = [-2, -1, 0, 1, 2].map((i) => (i * 2 * HALF_ANGLE) / 5)
export function fold(s: number, a: number) {
  if (s <= 0 || s >= PROCESS_END) return 0
  const f = Math.sin((Math.PI * s) / PROCESS_END) ** 1.5
  // Small rounded valleys make a continuous corrugated epithelium.
  return 80 * f * Math.cos((Math.PI * a) / ((2 * HALF_ANGLE) / 5)) ** 6
}
export const processDepth = (s: number, a: number) => basal(s, a) + fold(s, a)
const processCore = (s: number, a: number) => processDepth(s, a) - 0.3
const pig = (s: number, a: number) => processDepth(s, a) + 1.2
const npe = (s: number, a: number) => processDepth(s, a) + 2.4

type Depth = (s: number, a: number) => number
const face =
  (fn: Depth): Surface =>
  (s, a) =>
    wallPoint(s, a, fn(s, a))
const constant = (x: number) => () => x
// Dense angular samples capture the 5 radial ridges, including the zero section.
const foldAngles = angles
const anterior = range(0, PROCESS_END, 20)
const posterior = range(PROCESS_END, ORA, 12)
const all = [...anterior, ...posterior.slice(1)]
const muscleBands = [
  { sid: 'm-ciliaris-merid', lo: supra, hi: merid },
  { sid: 'm-ciliaris-radial', lo: merid, hi: radial },
  { sid: 'm-ciliaris-circ', lo: radial, hi: circ },
] as const
const band = (ctx: SceneCtx, sid: string, lo: Depth, hi: Depth, ss = all, aa = foldAngles) => solid(ctx, sid, shell(ss, aa, face(lo), face(hi)))

export const ciliaryLayers: NonNullable<SceneModule['layers']> = [
  { sid: 'ciliary-supra', lo: constant(0), hi: supra },
  ...muscleBands,
  { sid: 'ciliary-stroma', lo: circ, hi: core },
  { sid: 'processus-ciliares', lo: core, hi: processCore },
  { sid: 'ciliary-basal', lo: processCore, hi: processDepth },
  { sid: 'ciliary-pig-epi', lo: processDepth, hi: pig },
  { sid: 'ciliary-npe', lo: pig, hi: npe },
].map(({ sid, lo, hi }) => ({
  sid,
  a: wallPoint(80, crestAngles[2], lo(80, crestAngles[2])),
  b: wallPoint(80, crestAngles[2], hi(80, crestAngles[2])),
}))

// The connective tissue is the background of each directional zone. Rounded
// bundle profiles tile its meridional cross-section; all cell positions are
// interpolated inside the same closed bundle, not scattered into the background.
function muscleCells(ctx: SceneCtx) {
  muscleBands.forEach(({ sid, lo, hi }, n) => {
    const b = new Builder(),
      spots: Spot[] = []
    const point = (s: number, f: number, z: number) => atZ(s, z, (u, a) => sampleFace(all, foldAngles, u, a, (v, w) => wallPoint(v, w, lo(v, w) + (hi(v, w) - lo(v, w)) * f)))
    const step = [27, 14, 6][n]
    const count = Math.ceil(300 / step)
    for (let k = 0; k < count; k++) {
      const s0 = (k * 300) / count,
        s1 = ((k + 1) * 300) / count,
        center = (s0 + s1) / 2
      const thickness = hi(center, 0) - lo(center, 0)
      const rows = Math.max(1, Math.floor(thickness / [4, 5.8, 5][n]))
      for (let j = 0; j < rows; j++) {
        const f = (j + 0.5) / rows
        const coords =
          n === 1
            ? [
                [-0.46, -0.32],
                [-0.28, -0.48],
                [0.1, -0.48],
                [0.46, -0.12],
                [0.46, 0.32],
                [0.28, 0.48],
                [-0.1, 0.48],
                [-0.46, 0.12],
              ]
            : [
                [-0.46, -0.3],
                [-0.32, -0.46],
                [0.32, -0.46],
                [0.46, -0.3],
                [0.46, 0.3],
                [0.32, 0.46],
                [-0.32, 0.46],
                [-0.46, 0.3],
              ]
        const zs = [-31, 0, 31]
        const rings = zs.map((z) => coords.map(([u, v]) => b.vertex(...point(center + u * (s1 - s0), f + v / rows, z))))
        for (let p = 0; p < 2; p++)
          for (let i = 0; i < 8; i++) {
            const m = (i + 1) % 8
            b.quad(rings[p][i], rings[p][m], rings[p + 1][m], rings[p + 1][i])
          }
        for (let i = 1; i < 7; i++) {
          b.tri(rings[0][0], rings[0][i + 1], rings[0][i])
          b.tri(rings[2][0], rings[2][i], rings[2][i + 1])
        }
        // Sample a subset of the bundles in the detail window. Each cell is
        // concentric with its bundle and aligned with its long direction.
        if (k % Math.max(1, Math.round(count / 3)) === 1 && j === Math.floor(rows / 2)) {
          const p0 = new T.Vector3(...point(center, f, -31)),
            p1 = new T.Vector3(...point(center, f, 0)),
            p2 = new T.Vector3(...point(center, f, 31))
          for (const z of [...sectionZ, -18.4, -6.13, 6.13, 18.4]) {
            const p = z < 0 ? p1.clone().lerp(p0, -z / 31) : p1.clone().lerp(p2, z / 31)
            const h = angleAt(center)
            const axis: Spot['axis'] = n === 0 ? [Math.sin(h), -Math.cos(h), 0] : n === 1 ? [Math.sin(h - 0.8), -Math.cos(h - 0.8), 0] : [0, 0, 1]
            const width = Math.max(0.08, Math.min(0.3, (thickness / rows) * 0.12))
            spots.push({ p: p.toArray(), axis, size: [n === 2 ? 1.6 : Math.min(1.3, (thickness / rows) * 0.28), width, width] })
          }
        }
      }
    }
    const mesh = solid(ctx, sid, outward(b.build()), 'm-ciliaris')
    mesh.userData.bundle = true
    const pairs = cells(ctx, 'm-ciliaris', spots, 185 + n, sid)
    pairs.forEach((m) => (m.userData.bundleSid = sid))
  })
}

function epithelialCells(ctx: SceneCtx, layers: T.Mesh[]) {
  for (const [sid, lo, hi, seed] of [
    ['ciliary-pig-epi', processDepth, pig, 101],
    ['ciliary-npe', pig, npe, 102],
  ] as const) {
    const surface =
      (fn: Depth): Surface =>
      (s, a) =>
        sampleFace(all, foldAngles, s, a, face(fn))
    cells(ctx, sid, epitheliumStrip(106, 1.05, surface(lo), surface(hi), seed, layers.find((m) => m.userData.sid === sid)!.geometry), seed)
  }
}

export function buildCiliaryBody(ctx: SceneCtx) {
  band(ctx, 'ciliary-supra', constant(0), supra)
  for (const { sid, lo, hi } of muscleBands) {
    const mesh = solid(ctx, sid, shell(all, foldAngles, face(lo), face(hi)), 'ciliary-stroma')
    mesh.userData.muscleMatrix = true
  }
  band(ctx, 'ciliary-stroma', circ, core, anterior)
  band(ctx, 'corpus-ciliare', circ, core, posterior)
  // The corrugated stromal core starts exactly on the base surface.
  // A small positive base thickness avoids zero-volume endpoints and valley creases.
  // The base stroma already ends at core; the folded layer is placed on the next shared interface.
  // A thin 0.3 unit basal lamina follows the full folded top.
  band(ctx, 'processus-ciliares', core, processCore, anterior)
  band(ctx, 'ciliary-stroma', core, processCore, posterior)
  band(ctx, 'ciliary-basal', processCore, processDepth)
  const epiLayers = [band(ctx, 'ciliary-pig-epi', processDepth, pig), band(ctx, 'ciliary-npe', pig, npe)]
  // Fenestrated capillaries are schematically represented as closed blood-filled vascular cores.
  // Each crest contains a central trunk and two curved tributaries.
  // The central crest has transverse loops crossing the actual Z=0 plane.
  const paths = crestAngles.flatMap((a, i) => [
    range(24, 176, 12).map((s) => wallPoint(s, a, basal(s, a) + fold(s, a) * 0.52)),
    ...[0.34, 0.7].map((f, j) =>
      range(-0.01, 0.01, 8).map((delta) => {
        const s = 75 + j * 48 + 8 * Math.cos(delta * 130 + i)
        return wallPoint(s, a + delta, basal(s, a + delta) + fold(s, a + delta) * (0.52 + ((f - 0.52) * Math.abs(delta)) / 0.01))
      }),
    ),
  ])
  vessels(ctx, 'process-capillary', paths, 0.72, 0.8)
  muscleCells(ctx)
  epithelialCells(ctx, epiLayers)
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
  const lensSurface =
    (off: number): Surface =>
    (y, a) =>
      polar(lensR(y) - off, y, a)
  const yy = range(lensY - 106, lensY + 106, 22)
  solid(
    ctx,
    'lens',
    shell(yy, foldAngles, lensSurface(0.7), (y, a) => polar(390, y, a)),
  )
  solid(ctx, 'lens-capsule', shell(yy, foldAngles, lensSurface(0), lensSurface(0.7)))
  const fibers = new T.InstancedMesh(new T.CylinderGeometry(0.24, 0.24, 1, 6), ctx.material('zonula', { opacity: 0.72 }), crestAngles.length * 12)
  const o = new T.Object3D(),
    up = new T.Vector3(0, 1, 0)
  let n = 0
  for (const a of crestAngles)
    for (let i = 0; i < 12; i++) {
      const s = 62 + (i % 6) * 14,
        az = a + (i - 5.5) * 0.0018
      const start = new T.Vector3(...wallPoint(s, az, npe(s, az)))
      const y = lensY + (i < 6 ? 1 : -1) * (20 + (i % 6) * 12)
      const end = new T.Vector3(...lensSurface(0)(y, az * 0.94))
      const d = end.clone().sub(start)
      o.position.copy(start).lerp(end, 0.5)
      o.quaternion.setFromUnitVectors(up, d.clone().normalize())
      o.scale.set(1, d.length(), 1)
      o.updateMatrix()
      fibers.setMatrixAt(n++, o.matrix)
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
