import * as T from 'three'
import type { SceneCtx } from '@/contract'
import { instanceCells, mulberry32, scatter2D } from '@/engine/organic'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Builder, centroid, shrink, voronoi, type Pt } from './geometry'
import { bottomOf, front, inNotch, NOTCH, topOf, within, type LayerId } from './layout'
import { SCLERA_FACES, add, strip, type Groups } from './tissue'
import { nearVessel } from './vessels'

type Spot = { x: number; y: number; z: number; yaw: number }

function place(ctx: SceneCtx, group: T.Group, sid: string, geo: T.BufferGeometry, spots: Spot[], scale: [number, number, number], seed: number, stain = sid) {
  const mesh = new T.InstancedMesh(geo, ctx.material(stain), Math.max(1, spots.length))
  mesh.count = spots.length
  const rnd = mulberry32(seed),
    size = () => 0.85 + rnd() * 0.3
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler()
  spots.forEach((s, i) => {
    q.setFromEuler(e.set((rnd() - 0.5) * 0.16, s.yaw, (rnd() - 0.5) * 0.16, 'YXZ'))
    mesh.setMatrixAt(i, m.compose(new T.Vector3(s.x, s.y, s.z), q, new T.Vector3(scale[0] * size(), scale[1] * size(), scale[2] * size())))
  })
  Object.assign(mesh.userData, { sid, cellLayer: true })
  if (stain !== sid) mesh.userData.stain = stain
  group.add(mesh)
}

/** Flat cells between the collagen bundles: a row on every cut face and a slab of tissue around the default section. */
function fibroblasts(ctx: SceneCtx, group: T.Group) {
  const rnd = mulberry32(38),
    spots: Spot[] = []
  const y = (x: number, z: number, f: number) => within('sclera-propria', f)(x, z)
  for (const { from, to } of SCLERA_FACES) {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]),
      ux = (to[0] - from[0]) / len,
      uz = (to[1] - from[1]) / len
    // Rows follow the clefts between the bundles (17 rows, tissue.ts).
    for (const [s, v] of scatter2D({ w: len - 3, d: 51, minDist: 5, pad: 0.6, seed: 500 + Math.round(len) })) {
      const x = from[0] + ux * (s + len / 2),
        z = from[1] + uz * (s + len / 2)
      const f = (Math.round((v / 51 + 0.5) * 16) + 0.5) / 17 + 0.5 / 17
      if (f < 0.97) spots.push({ x: x + uz * -0.22, y: y(x, z, f), z: z + ux * 0.22, yaw: Math.atan2(-uz, ux) })
    }
  }
  for (let k = 1; k < 15; k++)
    for (const [x, z] of scatter2D({ w: 110, d: 13, minDist: 8, seed: 540 + k })) {
      spots.push({ x, y: y(x, z, k / 15), z, yaw: rnd() * Math.PI })
    }
  place(ctx, group, 'scleral-fibroblast', new T.SphereGeometry(1, 6, 4), spots, [1.45, 0.16, 0.5], 39)
}

/** Flattened body with tapering processes; closed parts, so its section is filled. */
function melanocyteShape() {
  const parts: T.BufferGeometry[] = [new T.SphereGeometry(0.62, 7, 4).scale(1.2, 0.5, 0.85)]
  for (let i = 0; i < 5; i++) {
    const l = 1.05 + 0.4 * Math.abs(Math.sin(i * 4.1))
    parts.push(
      new T.ConeGeometry(0.21, l, 4)
        .rotateZ(-Math.PI / 2)
        .scale(1, 0.55, 1)
        .translate(0.4 + l / 2, 0, 0)
        .rotateZ(0.12 * Math.cos(i * 2.3))
        .rotateY((i / 5) * Math.PI * 2 + 0.35 * Math.sin(i * 5)),
    )
  }
  const flat = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p
    g.deleteAttribute('uv')
    return g
  })
  const g = mergeGeometries(flat)!
  g.computeVertexNormals()
  return g
}

function melanocytes(ctx: SceneCtx, groups: Groups) {
  const body = melanocyteShape(),
    nucleus = new T.SphereGeometry(0.33, 6, 3).scale(1.2, 0.72, 1)
  const strata: [LayerId, number[], number, number][] = [
    ['lamina-fusca', [0.5], 5.4, 1],
    ['suprachoroid', [0.3, 0.7], 3.9, 1],
    ['lamina-vasculosa', [0.05, 0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.88, 0.96], 3.6, 1.1],
  ]
  strata.forEach(([layer, levels, gap, size], n) => {
    const spots: Spot[] = [],
      rnd = mulberry32(600 + n)
    const [cx, cz] = NOTCH[layer]!
    const test = (x: number, z: number, f: number) => {
      const y = within(layer, f)(x, z)
      if (layer !== 'lamina-vasculosa' || !nearVessel(x, y, z, 0.5)) spots.push({ x, y, z, yaw: rnd() * Math.PI * 2 })
    }
    levels.forEach((f, k) => {
      for (const x of strip(-64, cx - 1, gap * 1.1, rnd)) test(x, front - 0.05, f)
      for (const z of strip(-44, cz - 1, gap * 1.1, rnd)) test(64.95, z, f)
      for (const [x, z] of scatter2D({ w: 124, d: 8, minDist: gap * 1.65, seed: 710 + 20 * n + k })) test(x, z, f)
    })
    place(ctx, groups[layer], 'melanocyte-choroid', body, spots, [size, size, size], 750 + n)
    place(ctx, groups[layer], 'melanocyte-choroid', nucleus, spots, [size, size, size], 750 + n, 'keratocyte')
  })
}

/** Pigment epithelium: a closed mosaic of (mostly hexagonal) cells, ~16 µm wide, each with a nucleus near its base. */
function pigmentEpithelium(ctx: SceneCtx, group: T.Group) {
  const layer = 'r01-rpe' as const
  const windows: [number, number, number, number][] = [
    [-26, -5, -8, front + 0.12],
    [NOTCH.bruch![0] + 0.2, NOTCH.bruch![1] + 0.2, 65.1, front + 0.12],
  ]
  const mosaic = new Builder(),
    nuclei: Pt[] = []
  windows.forEach((rect, w) => {
    const [x0, z0, x1, z1] = rect,
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2
    // Two relaxation passes turn the random sites into the even mosaic of an epithelium.
    let sites = scatter2D({ w: x1 - x0, d: z1 - z0, minDist: 1.32, pad: 0.2, seed: 800 + w }).map(([x, z]): Pt => [x + cx, z + cz])
    for (let i = 0; i < 2; i++) sites = voronoi(sites, rect, 5).map(centroid)
    voronoi(sites, rect, 5).forEach((cell) => {
      const p = shrink(cell, 0.045)
      if (!p) return
      mosaic.prism(
        p,
        (x, z) => topOf(layer)(x, z) + (w ? 0.05 : -0.04),
        (x, z) => bottomOf(layer)(x, z) + 0.06,
      )
      nuclei.push(centroid(p))
    })
  })
  add(ctx, group, 'rpe-cell', mosaic.build()).userData.cellLayer = true
  const mesh = instanceCells(new T.SphereGeometry(0.42, 6, 4).scale(1, 0.72, 1), ctx.material('keratocyte'), nuclei, {
    sid: 'rpe-cell',
    y: (x, z) => within(layer, 0.6)(x, z),
    seed: 820,
  })
  mesh.userData.stain = 'keratocyte'
  group.add(mesh)
}

export function buildCells(ctx: SceneCtx, groups: Groups, junctions: Pt[]) {
  fibroblasts(ctx, groups['sclera-propria'])
  melanocytes(ctx, groups)
  pigmentEpithelium(ctx, groups['r01-rpe'])
  // Endothelial nuclei bulge from the scleral side of the capillary wall; the side facing Bruch's membrane is fenestrated.
  const near = junctions.filter(([x, z]) => Math.abs(z) < 8 || (x > NOTCH['lamina-vasculosa']![0] - 4 && z > NOTCH['lamina-vasculosa']![1] - 4))
  const endo = instanceCells(
    new T.SphereGeometry(0.42, 6, 4),
    ctx.material('choriocap-endo'),
    near.filter(([x, z]) => !inNotch(NOTCH.bruch, x, z)),
    {
      sid: 'choriocap-endo',
      scale: [1.3, 0.3, 0.8],
      seed: 830,
      y: (x, z) => topOf('bruch')(x, z) + 0.86,
    },
  )
  endo.userData.stain = 'keratocyte'
  groups.choriocapillaris.add(endo)
}
