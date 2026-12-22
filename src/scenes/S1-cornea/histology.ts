import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { organicSlab, instanceCells, scatter2D, type SurfaceFn } from '@/engine/organic'
import type { SceneCtx } from '@/contract'
import { bounds, endoTop, epithelialBase, front, junction, lamella, layers, left, posterior, right, stromalBase, stromalTop, surface } from './surfaces'
import { wingProcess } from './wing'

const windowLeft = 2, windowRight = 38, windowBack = 9

function joined(parts: T.BufferGeometry[]) {
  const flat = parts.map(g => {
    const f = g.index ? g.toNonIndexed() : g
    f.deleteAttribute('uv')
    if (f !== g) g.dispose()
    return f
  })
  const result = mergeGeometries(flat)!
  flat.forEach(g => g.dispose())
  return result
}

function slab(x0: number, x1: number, z0: number, z1: number, top: SurfaceFn, bottom: SurfaceFn) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2
  return organicSlab({ w: x1 - x0, d: z1 - z0, bevel: 0.12,
    segX: Math.max(3, Math.ceil((x1 - x0) / 3)), segZ: Math.max(3, Math.ceil((z1 - z0) / 4)),
    top: (u, v) => top(x + u, z + v), bottom: (u, v) => bottom(x + u, z + v),
  }).translate(x, 0, z)
}

function tissue(ctx: SceneCtx, sid: string, g: T.BufferGeometry, pigment = sid) {
  const mesh = new T.Mesh(g, ctx.material(pigment))
  mesh.userData.sid = sid
  ctx.root.add(mesh)
  return mesh
}

function sheetWithWindow(ctx: SceneCtx, sid: string, top: SurfaceFn, bottom: SurfaceFn, end: number) {
  const edge = Math.min(windowRight, end)
  const pieces = [slab(left, end, -front, windowBack, top, bottom), slab(left, windowLeft, windowBack, front, top, bottom)]
  if (end > edge) pieces.push(slab(edge, end, windowBack, front, top, bottom))
  tissue(ctx, sid, joined(pieces))
  return tissue(ctx, sid, slab(windowLeft, edge, windowBack, front, top, bottom))
}

function lamellae(ctx: SceneCtx) {
  const ribbons: T.BufferGeometry[] = []
  const plates: T.BufferGeometry[] = []
  // Tangential bundles run along the cut. Orthogonal bundles present their narrow ends.
  for (let k = 0; k < 30; k++) {
    const centerX = (junction + left) / 2
    const mid = (x: number, z: number) => lamella(x + centerX, z, k + 0.52)
    plates.push(organicSlab({
      w: junction - left, d: 2 * front, segX: 19, segZ: 4, bevel: 0.03,
      top: (x, z) => mid(x, z) + 0.10, bottom: (x, z) => mid(x, z) - 0.10,
    }).translate(centerX, 0, 0))
    const xAligned = k % 2 === 0
    for (let i = 0; i < (xAligned ? 4 : 52); i++) {
      const x0 = xAligned ? left : left + (i + 0.5) * (junction - left) / 52
      const z0 = xAligned ? front - i * 9.8 : -front
      const length = xAligned ? junction - left : 2 * front
      const points = Array.from({ length: xAligned ? 21 : 6 }, (_, j) => {
        const u = length * j / (xAligned ? 20 : 5)
        const x = x0 + (xAligned ? u : 0.13 * Math.sin(u * 0.3 + i))
        const z = z0 + (xAligned ? 0.17 * Math.sin(u * 0.19 + k) : u)
        return new T.Vector3(x, lamella(x, z, k + 0.52), z)
      })
      const curve = new T.CatmullRomCurve3(points)
      ribbons.push(new T.TubeGeometry(curve, points.length - 1, xAligned ? 0.21 : 0.27, 5, false))
    }
  }
  tissue(ctx, 'stroma-lamella', joined(plates))
  const mesh = tissue(ctx, 'stroma-lamella', joined(ribbons), 'cornea-stroma')
  mesh.userData.noCap = true
}

function cellBody(sid: string) {
  if (sid === 'cornea-epi-wing') {
    return joined([new T.SphereGeometry(0.58, 8, 4).scale(1, 0.68, 1),
      wingProcess(-1, 3, 5), wingProcess(1, 3, 5)])
  }
  if (sid === 'keratocyte') {
    const parts: T.BufferGeometry[] = [new T.IcosahedronGeometry(0.48).scale(1, 0.7, 0.74)]
    for (let i = 0; i < 5; i++) {
      parts.push(new T.ConeGeometry(0.16, 0.75, 4).rotateZ(-Math.PI / 2)
        .translate(0.56, 0, 0).rotateY(i * 1.26))
    }
    return joined(parts)
  }
  const body = new T.CylinderGeometry(0.52, 0.45, 1, sid === 'cornea-endo' ? 6 : 7)
  if (sid !== 'cornea-epi-squam') return body
  const villi = [[0.16, 0], [-0.13, 0.17], [-0.12, -0.16]].map(([x,z]) =>
    new T.CylinderGeometry(0.014, 0.023, 0.19, 4).translate(x, 0.57, z))
  return joined([body, ...villi])
}

function cellField(ctx: SceneCtx, sid: string, spacing: number, scale: [number, number, number],
  strata: number[], height: (x: number, z: number, stratum: number) => number, seed: number,
  start = windowLeft, end = windowRight) {
  const points: [number, number][] = [], heights: number[] = []
  for (const [i, level] of strata.entries()) {
    const sample = scatter2D({ w: end - start, d: front - windowBack, minDist: spacing, seed: seed + i, pad: spacing * 0.35 })
    for (const [u, v] of sample) {
      const x = u + (start + end) / 2, z = v + (windowBack + front) / 2
      points.push([x, z])
      heights.push(height(x, z, level))
    }
  }
  const opts = { sid, scale, seed, jitter: 0.15, tilt: 0.045, noCap: true, y: (_x: number, _z: number, i: number) => heights[i] }
  const body = instanceCells(cellBody(sid), ctx.material(sid, { opacity: 0.68 }), points, opts)
  const nucleusShape = new T.IcosahedronGeometry(0.27).scale(1, 0.86, 1)
  if (sid === 'cornea-epi-basal') nucleusShape.translate(0, 0.18, 0)
  const nucleus = instanceCells(nucleusShape, ctx.material('keratocyte'), points, { ...opts, noCap: false })
  ctx.root.add(body, nucleus)
}

export function histology(ctx: SceneCtx) {
  const plugs = [sheetWithWindow(ctx, layers[0], surface, epithelialBase, right),
    sheetWithWindow(ctx, layers[4], endoTop, posterior, junction)]
  tissue(ctx, 'bowman', slab(left, junction, -front, front, epithelialBase, stromalTop))
  // Fine, cell-free collagen at the exposed edge; stop before Bowman's taper.
  const fibrils = scatter2D({ w: junction - left - 9, d: 0.65, minDist: 0.48, pad: 0.1, seed: 389 })
  const fibers = instanceCells(new T.IcosahedronGeometry(0.5), ctx.material('bowman'), fibrils, {
    sid: 'bowman', cellLayer: false, noCap: true, scale: [1.55, 0.07, 0.12],
    y: (u, v) => epithelialBase(u + (junction + left - 9) / 2, front) - 0.55 + v,
  })
  fibers.position.set((junction + left - 9) / 2, 0, front - 0.05)
  ctx.root.add(fibers)
  tissue(ctx, 'descemet', slab(left, junction, -front, front, stromalBase, endoTop))
  plugs.push(sheetWithWindow(ctx, layers[2], stromalTop, stromalBase, junction))
  lamellae(ctx)
  const epi = (x: number, z: number, t: number) => epithelialBase(x, z) * (1 - t) + surface(x, z) * t
  cellField(ctx, 'cornea-epi-basal', 1.35, [1.55, 1.8, 1.6], [0.17], epi, 301)
  cellField(ctx, 'cornea-epi-wing', 2.25, [1.8, 1.58, 2.5], [0.44, 0.66], epi, 317)
  cellField(ctx, 'cornea-epi-squam', 3.25, [3.9, 0.52, 3.9], [0.84, 0.95], epi, 340)
  cellField(ctx, 'limbal-stem', 1.8, [1.05, 1.14, 1.05], [0.08], epi, 350, junction + 2)
  cellField(ctx, 'keratocyte', 3.4, [2.65, 0.29, 2.6],
    Array.from({ length: 29 }, (_, i) => i + 1), lamella, 360, windowLeft, junction)
  cellField(ctx, 'cornea-endo', 1.65, [2.05, 0.5, 2.05], [0],
    (x, z) => (bounds[4](x, z) + posterior(x, z)) / 2, 401, windowLeft, junction)
  return ctx.onCells(on => plugs.forEach(mesh => { mesh.visible = !on }))
}
