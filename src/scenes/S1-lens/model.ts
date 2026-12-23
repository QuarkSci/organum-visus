import * as T from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { mulberry32 } from '@/engine/organic'
import { angles, atZ, cells, epitheliumStrip, HALF_ANGLE, outward, polar, range, sampleFace, shell, solid, type Spot, type Surface } from '../S1-uvea/sector'
import { bodyDepth, crestAngles, processDepth, wallPoint } from '../S1-uvea/sections'

// Construction in CX-9b's common 10 µm coordinates; scene units are 0.1 mm.
export const PIVOT = new T.Vector3(-600, -225, 0)
const unit = 0.1
const R = 470,
  H = 200
const EQUATOR = Math.PI / 2
const BOW_START = Math.PI * 0.4,
  BOW_END = Math.PI * 0.56
const grid = [...new Set([...range(0, BOW_START, 28), ...range(BOW_START, EQUATOR, 16), ...range(EQUATOR, BOW_END, 6), ...range(BOW_END, Math.PI, 30)])]
const lensAngles = range(-HALF_ANGLE, HALF_ANGLE, 14)
const anterior = grid.filter((t) => t <= EQUATOR)
const bowGrid = grid.filter((t) => t >= BOW_START && t <= BOW_END)

export const capsuleThickness = (t: number, a: number) => {
  const q = Math.cos(t)
  const base = q >= 0 ? 0.7 + 0.7 * q + 0.25 * Math.sin(t * 2) ** 2 : 0.7 + 0.35 * q
  return base * (1 + 0.045 * Math.sin(t * 11) * Math.cos(a * 18))
}
const epiThickness = (t: number, a: number) => (t >= EQUATOR ? 0 : 1.2 * Math.min(1, (EQUATOR - t) / 0.07) * (1 + 0.06 * Math.sin(t) * Math.sin(t * 17 + a * 9)))
const bowThickness = (t: number, a: number) =>
  t <= BOW_START || t >= BOW_END ? 0 : 26 * Math.sin((Math.PI * (t - BOW_START)) / (BOW_END - BOW_START)) ** 1.5 * (1 + 0.05 * Math.cos(a * 22))
type Depth = (t: number, a: number) => number
const offsetSurface =
  (depth: Depth): Surface =>
  (t, a) => {
    const c = Math.cos(t),
      sin = Math.sin(t),
      r = R * sin
    // Keep CX-9b's complete equatorial attachment zone unchanged. Beyond it
    // shift both poles posteriorly, making the anterior flatter than the back.
    const q = Math.max(0, (Math.abs(c) - 0.53) / 0.47)
    const y = H * c - 30 * q * q * (2 - q)
    const dy = -H * sin + (30 * (4 * q - 3 * q * q) * sin * Math.sign(c)) / 0.47
    const nr = -dy,
      ny = R * c,
      l = Math.hypot(nr, ny)
    const d = depth(t, a)
    return polar(Math.max(0, r - (d * nr) / l), PIVOT.y + y - (d * ny) / l, a)
  }
export const outer = offsetSurface(() => 0)
export const capsuleInner = offsetSurface(capsuleThickness)
export const epiInner = offsetSurface((t, a) => capsuleThickness(t, a) + epiThickness(t, a))
export const cortexOuter = offsetSurface((t, a) => capsuleThickness(t, a) + epiThickness(t, a) + bowThickness(t, a))
export const nuclearSurface: Surface = (t, a) => {
  const wav = 1 + 0.014 * Math.sin(t * 8) * Math.sin(t) ** 2 * Math.cos(a * 13)
  return polar(R * 0.57 * Math.sin(t) * wav, PIVOT.y + H * 0.55 * Math.cos(t) * wav, a)
}
const axisSurface: Surface = (t) => [-600, nuclearSurface(t, 0)[1], 0]

// Remove collapsed triangles at the optical axis and tapered layer tips;
// welded topology remains closed and the caps see no zero-area faces.
function closed(ss: number[], aa: number[], hi: Surface, lo: Surface) {
  const g = shell(ss, aa, hi, lo),
    p = g.attributes.position,
    idx = g.index!
  const A = new T.Vector3(),
    B = new T.Vector3(),
    C = new T.Vector3(),
    keep: number[] = []
  for (let i = 0; i < idx.count; i += 3) {
    const u = idx.getX(i),
      v = idx.getX(i + 1),
      w = idx.getX(i + 2)
    A.fromBufferAttribute(p, u)
    B.fromBufferAttribute(p, v).sub(A)
    C.fromBufferAttribute(p, w).sub(A)
    if (B.cross(C).lengthSq() > 1e-16) keep.push(u, v, w)
  }
  g.setIndex(keep)
  return outward(g)
}
const scenePoint = (p: number[]): [number, number, number] => [p[0] * unit, p[1] * unit, p[2] * unit]
const bracket = (sid: string, t: number, hi: Surface, lo: Surface) => ({ sid, a: scenePoint(hi(t, HALF_ANGLE)), b: scenePoint(lo(t, HALF_ANGLE)) })
export const lensLayers: NonNullable<SceneModule['layers']> = [
  bracket('lens-capsule', 0.72, outer, capsuleInner),
  bracket('lens-epi', 0.82, capsuleInner, epiInner),
  bracket('lens-bow', 1.48, epiInner, cortexOuter),
  bracket('lens-fibers', 1.04, cortexOuter, nuclearSurface),
  bracket('lens-nucleus', 1.8, nuclearSurface, axisSurface),
]
const radialScale = (v: number) => 1 - 0.0468 * v
const axialScale = (v: number) => 1 + 0.115 * v
const ringScale = (v: number) => 1 - 0.08 * v

// Same lens origin for every layer and instance. Meshes are direct children
// of the root, allowing independent selection and explode offsets.
function localize(mesh: T.Mesh) {
  if (mesh instanceof T.InstancedMesh) {
    const matrix = new T.Matrix4(),
      convert = new T.Matrix4().makeScale(unit, unit, unit)
    convert.setPosition(-PIVOT.x * unit, -PIVOT.y * unit, 0)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      mesh.setMatrixAt(i, matrix.premultiply(convert))
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
  } else {
    mesh.geometry.translate(-PIVOT.x, -PIVOT.y, 0).scale(unit, unit, unit)
    mesh.geometry.computeBoundingBox()
    mesh.geometry.computeBoundingSphere()
  }
  mesh.position.copy(PIVOT).multiplyScalar(unit)
  return mesh
}

function lensTissue(ctx: SceneCtx) {
  const result: T.Mesh[] = []
  const layer = (sid: string, ss: number[], hi: Surface, lo: Surface, stain = sid) => {
    const mesh = solid(ctx, sid, closed(ss, lensAngles, hi, lo), stain)
    result.push(mesh)
    return mesh
  }
  layer('lens-capsule', grid, outer, capsuleInner)
  const epi = layer('lens-epi', anterior, capsuleInner, epiInner)
  layer('lens-bow', bowGrid, epiInner, cortexOuter, 'lens-fibers')
  // Broad concentric growth shells, with a single shared interface between
  // each pair. These summarize many microscopic fibre layers.
  const lamella =
    (f: number): Surface =>
    (t, a) => {
      const p = cortexOuter(t, a),
        q = nuclearSurface(t, a)
      const k = f + 0.007 * Math.sin(t * 14) * Math.sin(a * 17) * Math.sin(Math.PI * f)
      return p.map((x, j) => x + (q[j] - x) * k) as Spot['p']
    }
  const shells = [cortexOuter, lamella(0.13), lamella(0.32), lamella(0.57), lamella(0.79), nuclearSurface]
  for (let i = 0; i < shells.length - 1; i++) layer('lens-fibers', grid, shells[i], shells[i + 1], i % 2 ? 'lens' : 'lens-fibers')
  layer('lens-nucleus', grid, nuclearSurface, axisSurface)
  // Use the actual triangle faces so micron-scale cells remain inside epithelium.
  const sampled =
    (fn: Surface): Surface =>
    (t, a) =>
      sampleFace(anterior, lensAngles, t, a, fn)
  // Three adjoining 30-cell strips. Retain three Z rows in the detail
  // window, rather than spending the triangle budget on the distant rows.
  const epithelium: Spot[] = []
  const epiRng = mulberry32(392)
  const step = 0.005
  let width = 0
  for (let i = 0; i < 210; i++) {
    const w = step * (0.85 + epiRng() * 0.3)
    if (i >= 180) width += w
  }
  for (let strip = -1; strip <= 1; strip++) {
    const spots = epitheliumStrip(1.305 + strip * width, step, sampled(capsuleInner), sampled(epiInner), 392, epi.geometry)
    epithelium.push(...spots.filter((_, i) => Math.abs(Math.floor(i / 30) - 6) <= 1))
  }
  // Pink cell interiors against the purple epithelial layer; the small gaps
  // between packed cuboidal bodies outline each cell in Real and H&E.
  result.push(...cells(ctx, 'lens-epi', epithelium, 392, 'lens-fibers'))

  // The nuclear bow runs from the anterior equatorial epithelium inward,
  // through the pink growth zone and cortical lamellae. Each batch is wholly
  // inside one closed substrate; the picking ID remains lens-bow.
  const rng = mulberry32(393)
  const rows = [10, 8, 7, 5, 4]
  const hosts = [epiInner, ...shells]
  const orientation = new T.Quaternion()
  const axis = new T.Vector3(1, 0, 0)
  const matrix = new T.Matrix4()
  const position = new T.Vector3()
  const scale = new T.Vector3()
  for (let h = 0; h < rows.length; h++) {
    const n = rows[h]
    const count = n * 3 * 3
    const body = new T.InstancedMesh(new T.OctahedronGeometry(1), ctx.material('lens-fibers'), count)
    const nucleus = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), ctx.material('lens-bow'), count)
    let i = 0
    for (const z of [-1.6, 0, 1.6])
      for (let row = 0; row < 3; row++)
        for (let j = 0; j < n; j++) {
          // Stagger individual rows radially, gradually spacing nuclei out.
          const f = (j + 0.55 + (row - 1) * 0.2) / n
          const k = 0.07 + 0.86 * f
          const depth = (h + k) / rows.length
          const t = 1.545 + 0.025 * depth - 0.11 * depth ** 2 + (row - 1) * 0.019 + (rng() - 0.5) * 0.004
          const mid: Surface = (u, a) => {
            const p = sampleFace(grid, lensAngles, u, a, hosts[h])
            const q = sampleFace(grid, lensAngles, u, a, hosts[h + 1])
            return p.map((x, l) => x + (q[l] - x) * k) as Spot['p']
          }
          position.fromArray(atZ(t, z, mid))
          orientation.setFromUnitVectors(axis, new T.Vector3(R * Math.cos(t), -H * Math.sin(t), 0).normalize())
          const shrink = 1 - 0.46 * depth
          scale.set(2.25, 0.78, 0.66).multiplyScalar(shrink * (0.85 + 0.3 * rng()))
          body.setMatrixAt(i, matrix.compose(position, orientation, scale))
          // Oval nuclei are enclosed in their elongated octahedral cell bodies.
          scale.multiply(new T.Vector3(0.7, 0.49, 0.49))
          nucleus.setMatrixAt(i++, matrix.compose(position, orientation, scale))
        }
    for (const [mesh, stain, part] of [
      [body, 'lens-fibers', 'cellBody'],
      [nucleus, 'lens-bow', 'nucleus'],
    ] as const) {
      Object.assign(mesh.userData, { sid: 'lens-bow', stain, cellLayer: true, bowHost: h, [part]: true })
      mesh.instanceMatrix.needsUpdate = true
      ctx.root.add(mesh)
      result.push(mesh)
    }
  }
  // At the equator the long axis is meridional (Y). Hexagons are visible
  // in a transverse Y slice; a Z slice shows the same fibres lengthwise.
  const shape = new T.Shape()
  ;[
    [0, 0.45],
    [0.1, 0.225],
    [0.1, -0.225],
    [0, -0.45],
    [-0.1, -0.225],
    [-0.1, 0.225],
  ].forEach(([x, z], i) => (i ? shape.lineTo(x, z) : shape.moveTo(x, z)))
  shape.closePath()
  const prism = new T.ExtrudeGeometry(shape, { depth: 36, bevelEnabled: false })
  prism.translate(0, 0, -18)
  prism.rotateX(Math.PI / 2)
  const count = 30 * 25
  // A narrow membrane rim makes the packed hexagonal profiles legible
  // even when the surrounding H&E fibre tissue has the same stain.
  const membrane = new T.InstancedMesh(prism, ctx.material('keratocyte'), count)
  Object.assign(membrane.userData, { sid: 'lens-fibers', stain: 'keratocyte', cellLayer: true, hexMembrane: true })
  const fibres = new T.InstancedMesh(prism.clone().scale(0.83, 0.999, 0.83), ctx.material('lens-fibers'), count)
  Object.assign(fibres.userData, { sid: 'lens-fibers', cellLayer: true, hexWindow: true })
  const o = new T.Object3D()
  for (let j = 0; j < 25; j++)
    for (let i = 0; i < 30; i++) {
      // 0.4 mm off the default Z cut, where the bundle would cross the nuclear bow as a stray bar.
      const z = 40 + (j - 12) * 0.675
      o.position.set(-600 + 410 + (i - 14.5) * 0.2 + (j % 2) * 0.1, -225, z)
      o.scale.set(0.98, 1 + 0.12 * (rng() - 0.5), 0.98)
      o.updateMatrix()
      fibres.setMatrixAt(j * 30 + i, o.matrix)
      membrane.setMatrixAt(j * 30 + i, o.matrix)
    }
  fibres.instanceMatrix.needsUpdate = true
  membrane.instanceMatrix.needsUpdate = true
  ctx.root.add(membrane, fibres)
  result.push(membrane, fibres)
  return result.map(localize)
}
function ciliaryTissue(ctx: SceneCtx) {
  const ss = range(0, 200, 20)
  const upper: Depth = (s, a) => 3 + (bodyDepth(s, a) - 6) * 0.8
  const base: Depth = (s, a) => bodyDepth(s, a) - 3.05
  const surface =
    (d: Depth): Surface =>
    (s, a) =>
      wallPoint(s, a, d(s, a))
  const result: T.Mesh[] = []
  const add = (sid: string, lo: Depth, hi: Depth) => result.push(solid(ctx, sid, closed(ss, angles, surface(lo), surface(hi))))
  add(
    'corpus-ciliare',
    () => 0,
    () => 3,
  )
  add('m-ciliaris', () => 3, upper)
  add('corpus-ciliare', upper, base)
  add('processus-ciliares', base, (s, a) => processDepth(s, a) - 0.3)
  add('ciliary-basal', (s, a) => processDepth(s, a) - 0.3, processDepth)
  add('ciliary-pig-epi', processDepth, (s, a) => processDepth(s, a) + 1.2)
  add(
    'ciliary-npe',
    (s, a) => processDepth(s, a) + 1.2,
    (s, a) => processDepth(s, a) + 2.4,
  )
  return result.map(localize)
}
export interface Strand {
  start: T.Vector3
  end: T.Vector3
}
export const strands: Strand[] = crestAngles.flatMap((a) =>
  range(0, 11, 11).map((i) => {
    const s = 62 + (i % 6) * 14,
      az = a + (i - 5.5) * 0.0018
    const y = PIVOT.y + (i < 6 ? 1 : -1) * (20 + (i % 6) * 12)
    return {
      start: new T.Vector3(...sampleFace(range(0, 200, 20), angles, s, az, (u, v) => wallPoint(u, v, processDepth(u, v) + 2.4))),
      end: new T.Vector3(...sampleFace(grid, lensAngles, Math.acos((y - PIVOT.y) / H), az * 0.94, outer)),
    }
  }),
)
const ciliaryBracket = (sid: string, lo: number, hi: number, a = crestAngles[4]) => ({
  sid,
  a: scenePoint(wallPoint(80, a, lo)),
  b: scenePoint(wallPoint(80, a, hi)),
})
const depth = bodyDepth(80, crestAngles[4])
lensLayers.push(
  ciliaryBracket('m-ciliaris', 3, 3 + (depth - 6) * 0.8),
  ciliaryBracket('corpus-ciliare', 3 + (depth - 6) * 0.8, depth - 3.05),
  ciliaryBracket('processus-ciliares', depth - 3.05, processDepth(80, crestAngles[4]) - 0.3),
  { sid: 'zonula', a: scenePoint(strands.at(-1)!.start.toArray()), b: scenePoint(strands.at(-1)!.end.toArray()) },
)
const originalLayers = lensLayers.map((l) => ({ a: [...l.a], b: [...l.b] }))
export function buildLens(ctx: SceneCtx) {
  const lens = lensTissue(ctx),
    ciliary = ciliaryTissue(ctx)
  const SEG = 6
  const fibers = new T.InstancedMesh(new T.CylinderGeometry(0.024, 0.024, 1, 6), ctx.material('zonula', { opacity: 0.72 }), strands.length * SEG)
  Object.assign(fibers.userData, { sid: 'zonula', noCap: true })
  ctx.root.add(fibers)
  const o = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    a = new T.Vector3(),
    b = new T.Vector3(),
    d = new T.Vector3()
  const point = (out: T.Vector3, s: Strand, t: number, v: number) => {
    a.copy(s.start)
      .sub(PIVOT)
      .multiply(new T.Vector3(ringScale(v), 1, ringScale(v)))
      .add(PIVOT)
    b.copy(s.end)
      .sub(PIVOT)
      .multiply(new T.Vector3(radialScale(v), axialScale(v), radialScale(v)))
      .add(PIVOT)
    out.copy(a).lerp(b, t)
    out.y -= Math.sin(Math.PI * t) * 14 * v
    return out.multiplyScalar(unit)
  }
  const p = new T.Vector3(),
    q = new T.Vector3()
  const apply = (v: number) => {
    lens.forEach((m) => m.scale.set(radialScale(v), axialScale(v), radialScale(v)))
    ciliary.forEach((m) => m.scale.set(ringScale(v), 1, ringScale(v)))
    lensLayers.forEach((l, i) => {
      for (const k of ['a', 'b'] as const) {
        const orig = originalLayers[i][k]
        const isRing = i >= 5 && (l.sid !== 'zonula' || k === 'a')
        const rs = isRing ? ringScale(v) : radialScale(v),
          ys = isRing ? 1 : axialScale(v)
        l[k][0] = PIVOT.x * unit + (orig[0] - PIVOT.x * unit) * rs
        l[k][1] = PIVOT.y * unit + (orig[1] - PIVOT.y * unit) * ys
        l[k][2] = orig[2] * rs
      }
    })
    strands.forEach((s, i) => {
      point(p, s, 0, v)
      for (let j = 0; j < SEG; j++) {
        point(q, s, (j + 1) / SEG, v)
        d.subVectors(q, p)
        o.position.copy(p).lerp(q, 0.5)
        o.quaternion.setFromUnitVectors(up, d.clone().normalize())
        o.scale.set(1, d.length(), 1)
        o.updateMatrix()
        fibers.setMatrixAt(i * SEG + j, o.matrix)
        p.copy(q)
      }
    })
    fibers.instanceMatrix.needsUpdate = true
    fibers.computeBoundingBox()
    fibers.computeBoundingSphere()
  }
  apply(0)
  return apply
}
