import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { SceneCtx } from '@/contract'
import { Builder, type V3 } from '../S1-wall/geometry'
import { mulberry32 } from '@/engine/organic'

// The optical axis is x = -600. All coordinates are in 10 µm units.
export const HALF_ANGLE = (12.5 * Math.PI) / 180
export const REST_PUPIL = 180
export const polar = (r: number, y: number, a: number): V3 => [r * Math.cos(a) - 600, y, r * Math.sin(a)]
export const range = (a: number, b: number, count: number) => Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count)
export const angles = range(-HALF_ANGLE, HALF_ANGLE, 30)
export type Surface = (s: number, a: number) => V3

/** Orient each closed solid outwards, including the meridional end faces. */
export function outward(g: T.BufferGeometry) {
  const p = g.attributes.position,
    id = g.index!
  let v = 0
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  for (let i = 0; i < id.count; i += 3) {
    a.fromBufferAttribute(p, id.getX(i))
    b.fromBufferAttribute(p, id.getX(i + 1))
    c.fromBufferAttribute(p, id.getX(i + 2))
    v += a.dot(b.cross(c))
  }
  if (v < 0)
    for (let i = 0; i < id.count; i += 3) {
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
    const next = grid.findIndex((x) => x > value)
    return next < 0 ? grid.length - 2 : Math.max(0, next - 1)
  }
  const i = locate(ss, s),
    j = locate(aa, a)
  const u = T.MathUtils.clamp((s - ss[i]) / (ss[i + 1] - ss[i]), 0, 1)
  const v = T.MathUtils.clamp((a - aa[j]) / (aa[j + 1] - aa[j]), 0, 1)
  const p = fn(ss[i], aa[j]),
    q = fn(ss[i + 1], aa[j + 1])
  const r = u >= v ? fn(ss[i + 1], aa[j]) : fn(ss[i], aa[j + 1])
  return [0, 1, 2].map((k) => p[k] * (1 - Math.max(u, v)) + q[k] * Math.min(u, v) + r[k] * Math.abs(u - v)) as V3
}

/** Shared sample grid on both interfaces; neighbouring volumes use the exact same surface function. */
export function shell(ss: number[], aa: number[], outer: Surface, inner: Surface) {
  const b = new Builder()
  const grid = (fn: Surface) => ss.map((s) => aa.map((a) => b.vertex(...fn(s, a))))
  const hi = grid(outer),
    lo = grid(inner),
    n = ss.length - 1,
    m = aa.length - 1
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      b.quad(hi[i][j], hi[i + 1][j], hi[i + 1][j + 1], hi[i][j + 1])
      // Reverse winding, not the diagonal: interfaces of neighbouring layers must be identical.
      b.quad(lo[i][j], lo[i][j + 1], lo[i + 1][j + 1], lo[i + 1][j])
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
  rotation?: T.Quaternion
  packed?: boolean
}

// Low-poly closed stellate body: the lobes are continuous with the cell soma.
function stellate() {
  const b = new Builder()
  const top = b.vertex(0, 0.5, 0),
    bottom = b.vertex(0, -0.5, 0)
  const ring = range(0, 2 * Math.PI, 10)
    .slice(0, -1)
    .map((a, i) => b.vertex(Math.cos(a) * (i % 2 ? 0.3 : 1), 0, Math.sin(a) * (i % 2 ? 0.3 : 1)))
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length
    b.tri(top, ring[i], ring[j])
    b.tri(bottom, ring[j], ring[i])
  }
  return outward(b.build())
}

/** Paired closed cell and nuclear instances, sharing position, orientation and size jitter. */
export function cells(ctx: SceneCtx, sid: string, spots: Spot[], seed: number, bodyStain = sid) {
  const rng = mulberry32(seed)
  const bodyGeo = spots[0]?.packed
    ? new T.BoxGeometry(2, 2, 2)
    : sid === 'melanocyte-iris'
      ? stellate()
      : sid === 'm-sphincter-pupillae' || sid === 'm-dilatator-pupillae'
        ? new T.SphereGeometry(1, 5, 3)
        : new T.OctahedronGeometry(1)
  const body = new T.InstancedMesh(bodyGeo, ctx.material(bodyStain), spots.length)
  const nucleus = new T.InstancedMesh(new T.OctahedronGeometry(1), ctx.material('keratocyte'), spots.length)
  const q = new T.Quaternion(),
    x = new T.Vector3(1, 0, 0),
    d = new T.Vector3(),
    p = new T.Vector3(),
    scale = new T.Vector3(),
    matrix = new T.Matrix4()
  spots.forEach((spot, i) => {
    if (spot.rotation) q.copy(spot.rotation)
    else q.setFromUnitVectors(x, d.fromArray(spot.axis).normalize())
    p.fromArray(spot.p)
    scale.fromArray(spot.size).multiplyScalar(spot.packed ? 1 : 0.85 + rng() * 0.3)
    matrix.compose(p, q, scale)
    body.setMatrixAt(i, matrix)
    scale.multiply(new T.Vector3(0.49, 0.64, 0.64))
    nucleus.setMatrixAt(i, matrix.compose(p, q, scale))
  })
  body.userData.cellBody = true
  nucleus.userData.nucleus = true
  for (const [mesh, stain] of [
    [body, bodyStain],
    [nucleus, 'keratocyte'],
  ] as const) {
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
  const b = new Builder(),
    l = new Builder()
  for (const path of paths) {
    b.tube(
      path,
      () => rx,
      () => ry,
      8,
    )
    l.tube(
      path,
      () => rx * 0.78,
      () => ry * 0.78,
      8,
    )
  }
  const out = [solid(ctx, sid, outward(b.build())), solid(ctx, sid, outward(l.build()), 'retinal-vessels')]
  out.forEach((m) => (m.userData.vessel = true))
  return out
}

// Solve for a world-space Z coordinate on the actual triangulated surface.
export function atZ(s: number, z: number, fn: Surface): V3 {
  let low = -HALF_ANGLE,
    high = HALF_ANGLE
  for (let i = 0; i < 25; i++) {
    const a = (low + high) / 2
    if (fn(s, a)[2] < z) low = a
    else high = a
  }
  return fn(s, (low + high) / 2)
}
// Windows cover the central ±0.1 of the 25° sector's Z extent (~±24.5 units).
export const sectionZ = [-24.525, -12.26, 0, 12.26, 24.525]
export const cellZ = sectionZ.flatMap((z, i) => (i === 0 ? [z] : range(sectionZ[i - 1], z, 3).slice(1)))

// A contiguous epithelial strip sampled on both actual boundary surfaces. In the thin
// layer local X is the surface normal, local Y/ Z lie in the sheet. The row is packed
// (size jitter is applied to the meridional spacing, not to the layer thickness).
export function epitheliumStrip(center: number, step: number, lo: Surface, hi: Surface, seed: number, geometry: T.BufferGeometry): Spot[] {
  const random = mulberry32(seed),
    out: Spot[] = []
  const bvh = new MeshBVH(geometry, { indirect: true })
  const mid: Surface = (s, a) => lo(s, a).map((v, k) => (v + hi(s, a)[k]) / 2) as V3
  const vec = (p: V3) => new T.Vector3(...p)
  for (const z of cellZ) {
    const dz0 = 0.65,
      dz1 = 0.65
    let s = center - 15 * step
    for (let i = 0; i < 30; i++) {
      const width = step * (0.85 + random() * 0.3)
      const u = s + width / 2
      const p = vec(atZ(u, z, mid))
      const along = vec(atZ(u + width / 2, z, mid)).sub(vec(atZ(u - width / 2, z, mid)))
      const across = vec(atZ(u, z + dz1, mid)).sub(vec(atZ(u, z - dz0, mid)))
      const tangent = along.clone().normalize()
      const normal = tangent.clone().cross(across).normalize()
      const thickness = vec(atZ(u, z, hi)).sub(vec(atZ(u, z, lo)))
      if (normal.dot(thickness) < 0) normal.negate()
      const lateral = normal.clone().cross(tangent).normalize()
      const rotation = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(normal, tangent, lateral))
      // Fit the whole box to its layer, preserving the packed footprint wherever possible.
      // The common normal interval is the intersection of the four corner ray intervals.
      const original = p.clone()
      let sy = along.length() * 0.5,
        sz = Math.abs(across.dot(lateral)) * 0.5,
        low = 0,
        high = 0
      for (let attempt = 0; attempt < 12; attempt++) {
        low = -Infinity
        high = Infinity
        for (const y of [-sy, sy])
          for (const z of [-sz, sz]) {
            const origin = p.clone().addScaledVector(tangent, y).addScaledVector(lateral, z).addScaledVector(normal, -6)
            const hits = bvh
              .raycast(new T.Ray(origin, normal), T.DoubleSide)
              .map((h) => h.distance - 6)
              .sort((a, b) => a - b)
            const unique = hits.filter((h, i) => i === 0 || h - hits[i - 1] > 1e-5)
            let best: [number, number] | undefined
            for (let k = 0; k + 1 < unique.length; k += 2) {
              const pair: [number, number] = [unique[k], unique[k + 1]]
              if (!best || Math.abs(pair[0] + pair[1]) < Math.abs(best[0] + best[1])) best = pair
            }
            if (!best) {
              low = 1
              high = 0
              continue
            }
            low = Math.max(low, best[0])
            high = Math.min(high, best[1])
          }
        if (high - low > 0.16) break
        sy *= 0.9
        sz *= 0.9
      }
      let half = Math.max(0.03, (high - low) * 0.43)
      if (high - low > 0.16) p.addScaledVector(normal, (low + high) / 2)
      else {
        p.copy(original)
        sy = along.length() * 0.49
        sz = Math.abs(across.dot(lateral)) * 0.49
        half = Math.abs(thickness.dot(normal)) * 0.32
      }
      // At a grid crease the affine cell may straddle two different tangent
      // planes. Verify all eight corners and only shrink these exceptional cells.
      const dir = new T.Vector3(0.712, 0.347, 0.61).normalize()
      const contained = (v: T.Vector3) => {
        const hits = bvh
          .raycast(new T.Ray(v, dir), T.DoubleSide)
          .map((h) => h.distance)
          .sort((a, b) => a - b)
        return hits.filter((h, i) => i === 0 || h - hits[i - 1] > 1e-5).length % 2 === 1
      }
      const fits = () =>
        [-1, 1].every((x) =>
          [-1, 1].every((y) =>
            [-1, 1].every((z) =>
              contained(
                p
                  .clone()
                  .addScaledVector(normal, x * half)
                  .addScaledVector(tangent, y * sy)
                  .addScaledVector(lateral, z * sz),
              ),
            ),
          ),
        )
      if (!fits()) {
        p.copy(original)
        sy = along.length() * 0.49
        sz = Math.abs(across.dot(lateral)) * 0.49
        half = Math.abs(thickness.dot(normal)) * 0.3
        for (let k = 0; k < 18 && !fits(); k++) {
          sy *= 0.88
          sz *= 0.88
          half *= 0.88
        }
      }
      out.push({ p: p.toArray(), axis: normal.toArray(), rotation, packed: true, size: [half, sy, sz] })
      s += width
    }
  }
  return out
}
