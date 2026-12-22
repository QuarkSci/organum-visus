import * as T from 'three'
import type { SceneCtx } from '@/contract'
import { mulberry32, scatter2D, wavy } from '@/engine/organic'
import { Builder, centroid, perforatedSheet, shrink, soften, steppedSlab, voronoi, type Pt, type V3 } from './geometry'
import { GRID, HALF_D, HALF_W, LAYERS, NET_NOTCH, NOTCH, bottomOf, front, inNotch, topOf, within, type LayerId } from './layout'
import { choroidVessels, episcleralVessels, surfaceVessels, vesselGeometry } from './vessels'

export type Groups = Record<LayerId, T.Group>

export function add(ctx: SceneCtx, group: T.Object3D, sid: string, geo: T.BufferGeometry, stain = sid, opacity = 1) {
  const mesh = new T.Mesh(geo, ctx.material(stain, opacity < 1 ? { opacity } : undefined))
  mesh.userData.sid = sid
  if (stain !== sid) mesh.userData.stain = stain
  group.add(mesh)
  return mesh
}

/** Irregular positions along a line, `gap` apart on average. */
export function strip(from: number, to: number, gap: number, rnd: () => number) {
  const out: number[] = []
  for (let v = from + rnd() * gap; v < to; v += gap * (0.75 + rnd() * 0.5)) out.push(v)
  return out
}

/** Vertical outer faces of the sclera: main front, the two faces of the cut corner, right side. */
const [nx, nz] = NOTCH['sclera-propria']!
export const SCLERA_FACES: { from: Pt; to: Pt }[] = [
  { from: [-HALF_W, front], to: [nx, front] },
  { from: [nx, front], to: [nx, nz] },
  { from: [nx, nz], to: [HALF_W, nz] },
  { from: [HALF_W, nz], to: [HALF_W, -HALF_D] },
]

/** Interwoven collagen bundles on the cut faces: some run along the face, others end on it. */
function bundles(ctx: SceneCtx, group: T.Group) {
  const lengthwise = new Builder()
  const ends: T.Matrix4[] = []
  const rnd = mulberry32(387)
  const layer = 'sclera-propria' as const
  SCLERA_FACES.forEach(({ from, to }, f) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]),
      ux = (to[0] - from[0]) / len,
      uz = (to[1] - from[1]) / len
    const yaw = Math.atan2(-uz, ux)
    const rows = 17
    for (let r = 0; r < rows; r++) {
      const level = (r + 0.5) / rows
      const sway = wavy(0.05, 0.09, 400 + 31 * f + r)
      const y = (s: number) => {
        const x = from[0] + ux * s,
          z = from[1] + uz * s
        return within(layer, Math.min(0.985, Math.max(0.015, level + sway(s, r))))(x, z)
      }
      // Along every row, bundles seen lengthwise alternate with groups of bundles cut across.
      for (let s = 0.3 - rnd() * 14; s < len - 2;) {
        if (rnd() < 0.7) {
          const l = 20 + rnd() * 28,
            a = Math.max(0.3, s),
            b = Math.min(len - 0.3, s + l)
          if (b - a > 5) {
            const n = Math.ceil((b - a) / 4.5)
            const path = Array.from({ length: n + 1 }, (_, i): V3 => {
              const q = a + ((b - a) * i) / n
              return [from[0] + ux * q, y(q), from[1] + uz * q]
            })
            const w = 1.15 + rnd() * 0.45,
              taper = (t: number) => 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.5
            lengthwise.tube(
              path,
              () => 0.3,
              (t) => w * taper(t),
              4,
            )
          }
          s += l * 0.86
        } else
          for (let k = 2 + Math.floor(rnd() * 3); k > 0; k--) {
            const w = 1.7 + rnd() * 1.5
            s += w
            if (s > 1.2 + w && s < len - w - 0.4)
              ends.push(
                new T.Matrix4().compose(
                  new T.Vector3(from[0] + ux * s, y(s) + (rnd() - 0.5) * 0.5, from[1] + uz * s),
                  new T.Quaternion().setFromEuler(new T.Euler(0, yaw, (rnd() - 0.5) * 0.4, 'YXZ')),
                  new T.Vector3(w, 0.95 + rnd() * 0.45, 0.24),
                ),
              )
            s += w * 0.9
          }
      }
    }
  })
  add(ctx, group, layer, lengthwise.build()).userData.noCap = true
  const oval = new T.InstancedMesh(new T.SphereGeometry(1, 8, 4), ctx.material(layer), ends.length)
  ends.forEach((m, i) => oval.setMatrixAt(i, m))
  Object.assign(oval.userData, { sid: layer, noCap: true })
  group.add(oval)
}

/** Loose, wavy fibres of the episclera on the front face. */
function looseFibres(ctx: SceneCtx, group: T.Group) {
  const b = new Builder()
  const rnd = mulberry32(12)
  for (let i = 0; i < 46; i++) {
    const x0 = -63 + rnd() * 62,
      l = 9 + rnd() * 12,
      f = 0.1 + rnd() * 0.8,
      w = wavy(0.35, 0.2, 700 + i)
    const path = Array.from({ length: 7 }, (_, k): V3 => {
      const x = Math.min(nx - 0.4, x0 + (l * k) / 6)
      return [x, within('episclera', Math.min(0.93, Math.max(0.07, f + w(x, i))))(x, front), front]
    })
    if (path[6][0] - path[5][0] > 0.2)
      b.tube(
        path,
        () => 0.2,
        () => 0.16,
        4,
      )
  }
  add(ctx, group, 'episclera', b.build()).userData.noCap = true
}

/** Choriocapillaris: one flat network of wide capillaries around small tissue pillars. Returns its junctions. */
function capillaryNet(ctx: SceneCtx, group: T.Group): Pt[] {
  const rim = 0.8,
    W = HALF_W - rim,
    D = HALF_D - rim,
    [cx, cz] = NET_NOTCH
  const sites = scatter2D({ w: 2 * W, d: 2 * D, minDist: 4.6, pad: 0.3, seed: 399 })
  const cells = voronoi(sites, [-W + 0.5, -D + 0.5, W - 0.5, D - 0.5], 12)
  const junctions: Pt[] = []
  const holes = cells.flatMap((c, i) => {
    junctions.push(c[0])
    const h = shrink(c, 0.62 + 0.3 * Math.abs(Math.sin(i * 12.9)))
    if (!h || h.some(([x, z]) => inNotch(NET_NOTCH, x, z, 0.6))) return []
    // Rounded where the network lies open; inside the block only its section is ever seen.
    return [inNotch(NOTCH['lamina-vasculosa'], ...centroid(h), 6) ? soften(h) : h]
  })
  const line = (a: Pt, b: Pt): Pt[] => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5))
    return Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])
  }
  const corners: Pt[] = [
    [-W, -D],
    [W, -D],
    [W, cz],
    [cx, cz],
    [cx, D],
    [-W, D],
  ]
  const contour = corners.flatMap((c, i) => line(c, corners[(i + 1) % corners.length]))
  const base = topOf('bruch')
  add(
    ctx,
    group,
    'choriocapillaris',
    perforatedSheet(
      contour,
      holes,
      (x, z) => base(x, z) + 0.84,
      (x, z) => base(x, z) + 0.06,
    ),
  )
  // The network stops just short of the block faces; capillaries that open on them are drawn separately.
  const rnd = mulberry32(8),
    open: T.Matrix4[] = []
  const put = (x: number, z: number, yaw: number) =>
    open.push(
      new T.Matrix4().compose(
        new T.Vector3(x, base(x, z) + 0.45, z),
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw),
        new T.Vector3(0.85 + rnd() * 0.45, 0.34 + rnd() * 0.06, 0.4),
      ),
    )
  for (let x = -63.5; x < cx - 1; x += 2.7 + rnd() * 0.9) if (x < NOTCH.choriocapillaris![0] - 1) put(x, front, 0)
  for (let z = -43.5; z < NOTCH.choriocapillaris![1] - 1; z += 2.7 + rnd() * 0.9) put(HALF_W, z, Math.PI / 2)
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1, 8, 4), ctx.material('choriocapillaris'), open.length)
  open.forEach((m, i) => mesh.setMatrixAt(i, m))
  Object.assign(mesh.userData, { sid: 'choriocapillaris', noCap: true })
  group.add(mesh)
  return junctions.filter(([x, z]) => Math.abs(x) < W - 1.5 && Math.abs(z) < D - 1.5 && !inNotch(NET_NOTCH, x, z, 1.2))
}

/** Outer segments of rods and cones hang from the pigment epithelium along the two visible faces. */
function outerSegments(ctx: SceneCtx, group: T.Group) {
  const layer = 'r02-photoreceptor-layer' as const
  const pts: Pt[] = []
  const rnd = mulberry32(402),
    m = new T.Matrix4()
  for (let row = 0; row < 2; row++) {
    for (const v of strip(-HALF_W + 0.3, HALF_W - 0.3, 0.42, rnd)) pts.push([v, front - 0.05 - row * 0.45 - rnd() * 0.3])
    if (!row) for (const v of strip(-HALF_D + 0.3, HALF_D - 0.3, 0.42, rnd)) pts.push([HALF_W - 0.05 - row * 0.45 - rnd() * 0.3, v])
  }
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(0.13, 0.15, 1, 5, 1, true), ctx.material(layer), pts.length)
  pts.forEach(([x, z], i) => {
    const top = topOf(layer)(x, z),
      h = (top - bottomOf(layer)(x, z)) * (0.86 + rnd() * 0.13)
    mesh.setMatrixAt(i, m.makeScale(1, h, 1).setPosition(x, top - h / 2, z))
  })
  Object.assign(mesh.userData, { sid: layer, noCap: true })
  group.add(mesh)
}

export function buildTissue(ctx: SceneCtx): { groups: Groups; junctions: Pt[] } {
  const groups = {} as Groups
  for (const id of LAYERS) {
    const g = (groups[id] = new T.Group())
    g.userData.sid = id
    ctx.root.add(g)
    const chamfer = { choriocapillaris: 0.08, bruch: 0.03, 'r01-rpe': 0.1 }[id as string] ?? 0.22
    const geo = steppedSlab(GRID, NOTCH[id] ?? null, topOf(id), bottomOf(id), chamfer)
    // Between the capillaries the choriocapillaris is the same pigmented tissue as the lamina above it.
    add(ctx, g, id, geo, id === 'choriocapillaris' ? 'lamina-vasculosa' : id, id === 'r02-photoreceptor-layer' ? 0.32 : 1)
  }
  bundles(ctx, groups['sclera-propria'])
  looseFibres(ctx, groups.episclera)
  const choroid = vesselGeometry(choroidVessels)
  add(ctx, groups['lamina-vasculosa'], 'lamina-vasculosa', choroid.wall, 'choriocap-endo')
  add(ctx, groups['lamina-vasculosa'], 'lamina-vasculosa', choroid.lumen, 'retinal-vessels')
  const outer = vesselGeometry(episcleralVessels)
  add(ctx, groups.episclera, 'episclera', outer.wall, 'choriocap-endo')
  add(ctx, groups.episclera, 'episclera', outer.lumen, 'retinal-vessels')
  add(ctx, groups.episclera, 'episclera', vesselGeometry(surfaceVessels).lumen, 'retinal-vessels')
  const junctions = capillaryNet(ctx, groups.choriocapillaris)
  outerSegments(ctx, groups['r02-photoreceptor-layer'])
  return { groups, junctions }
}
