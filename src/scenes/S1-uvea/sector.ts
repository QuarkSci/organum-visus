import * as T from 'three'
import type { SceneCtx } from '@/contract'
import { Builder, type V3 } from '../S1-wall/geometry'
import { mulberry32 } from '@/engine/organic'

// The optical axis is x = -600. All coordinates are in 10 µm units.
export const HALF_ANGLE = 12.5 * Math.PI / 180
export const REST_PUPIL = 180
export const polar = (r: number, y: number, a: number): V3 => [r * Math.cos(a) - 600, y, r * Math.sin(a)]
export const range = (a: number, b: number, count: number) => Array.from({ length: count + 1 }, (_, i) => a + (b - a) * i / count)
export const angles = range(-HALF_ANGLE, HALF_ANGLE, 40)
export type Surface = (s: number, a: number) => V3

/** Orient each closed solid outwards, including the meridional end faces. */
export function outward(g: T.BufferGeometry) {
  const p = g.attributes.position, id = g.index!
  let v = 0
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < id.count; i += 3) {
    a.fromBufferAttribute(p, id.getX(i))
    b.fromBufferAttribute(p, id.getX(i + 1))
    c.fromBufferAttribute(p, id.getX(i + 2))
    v += a.dot(b.cross(c))
  }
  if (v < 0) for (let i = 0; i < id.count; i += 3) {
    const k = id.getX(i + 1)
    id.setX(i + 1, id.getX(i + 2))
    id.setX(i + 2, k)
  }
  g.computeVertexNormals()
  return g
}

// Sample the same triangulation as shell(): a point lies on the actual faceted surface,
// not on the theoretical curve between vertices (essential for micron-scale epithelium).
export function sampleFace(ss: number[], aa: number[], s: number, a: number, fn: Surface): V3 {
  const locate = (grid: number[], value: number) => {
    const next = grid.findIndex(x => x > value)
    return next < 0 ? grid.length - 2 : Math.max(0, next - 1)
  }
  const i = locate(ss, s), j = locate(aa, a)
  const u = T.MathUtils.clamp((s - ss[i]) / (ss[i + 1] - ss[i]), 0, 1)
  const v = T.MathUtils.clamp((a - aa[j]) / (aa[j + 1] - aa[j]), 0, 1)
  const p = fn(ss[i], aa[j]), q = fn(ss[i + 1], aa[j + 1])
  const r = u >= v ? fn(ss[i + 1], aa[j]) : fn(ss[i], aa[j + 1])
  return [0,1,2].map(k => p[k] * (1 - Math.max(u,v)) + q[k] * Math.min(u,v) + r[k] * Math.abs(u-v)) as V3
}

/** Shared sample grid on both interfaces; neighbouring volumes use the exact same surface function. */
export function shell(ss: number[], aa: number[], outer: Surface, inner: Surface) {
  const b = new Builder()
  const grid = (fn: Surface) => ss.map(s => aa.map(a => b.vertex(...fn(s, a))))
  const hi = grid(outer), lo = grid(inner), n = ss.length - 1, m = aa.length - 1
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    b.quad(hi[i][j], hi[i + 1][j], hi[i + 1][j + 1], hi[i][j + 1])
    b.quad(lo[i][j + 1], lo[i + 1][j + 1], lo[i + 1][j], lo[i][j])
  }
  for (let i = 0; i < n; i++) {
    b.quad(hi[i + 1][0], hi[i][0], lo[i][0], lo[i + 1][0])
    b.quad(hi[i][m], hi[i + 1][m], lo[i + 1][m], lo[i][m])
  }
  for (let j = 0; j < m; j++) {
    b.quad(hi[0][j], hi[0][j + 1], lo[0][j + 1], lo[0][j])
    b.quad(hi[n][j + 1], hi[n][j], lo[n][j], lo[n][j + 1])
  }
  return outward(b.build())
}

export function solid(ctx: SceneCtx, sid: string, g: T.BufferGeometry, stain = sid, noCap = false) {
  const mesh = new T.Mesh(g, ctx.material(stain))
  Object.assign(mesh.userData, { sid, ...(stain !== sid ? { stain } : {}), ...(noCap ? { noCap } : {}) })
  ctx.root.add(mesh)
  return mesh
}

export interface Spot {
  p: V3
  axis: V3
  size: V3 // radii; the long axis is local X
}

/** Paired closed cell and nuclear instances, sharing position, orientation and size jitter. */
export function cells(ctx: SceneCtx, sid: string, spots: Spot[], seed: number, bodyStain = sid) {
  const rng = mulberry32(seed)
  const bodyGeo = sid === 'ciliary-pig-epi' || sid === 'ciliary-npe'
    ? new T.CylinderGeometry(.87, 1, 2, 6).rotateZ(-Math.PI / 2) : new T.SphereGeometry(1, 6, 4)
  const body = new T.InstancedMesh(bodyGeo, ctx.material(bodyStain), spots.length)
  const nucleus = new T.InstancedMesh(new T.SphereGeometry(1, 6, 3), ctx.material('keratocyte'), spots.length)
  const q = new T.Quaternion(), x = new T.Vector3(1, 0, 0), d = new T.Vector3(), p = new T.Vector3(), scale = new T.Vector3(), matrix = new T.Matrix4()
  spots.forEach((spot, i) => {
    q.setFromUnitVectors(x, d.fromArray(spot.axis).normalize())
    p.fromArray(spot.p)
    scale.fromArray(spot.size).multiplyScalar(0.85 + rng() * 0.3)
    matrix.compose(p, q, scale)
    body.setMatrixAt(i, matrix)
    scale.multiply(new T.Vector3(0.49, 0.64, 0.64))
    nucleus.setMatrixAt(i, matrix.compose(p, q, scale))
  })
  for (const [mesh, stain] of [[body, bodyStain], [nucleus, 'keratocyte']] as const) {
    Object.assign(mesh.userData, { sid, stain, cellLayer: true })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
    ctx.root.add(mesh)
  }
  return [body, nucleus]
}

/** Closed smooth tubular profiles (wall + nested blood), built with the wall scene's geometry helper. */
export function vessels(ctx: SceneCtx, sid: string, paths: V3[][], rx: number, ry: number) {
  const b = new Builder(), l = new Builder()
  for (const path of paths) {
    b.tube(path, () => rx, () => ry, 8)
    l.tube(path, () => rx * 0.78, () => ry * 0.78, 8)
  }
  return [solid(ctx, sid, outward(b.build())), solid(ctx, sid, outward(l.build()), 'retinal-vessels')]
}
