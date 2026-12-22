import { mulberry32, wavy } from '@/engine/organic'
import { Builder, type V3 } from './geometry'
import { HALF_D, HALF_W, topOf, within } from './layout'

export interface Vessel {
  path: V3[]
  rx: number
  ry: number
  wall: number
  seed: number
}

const OUT = 0.35 // ends stand slightly proud of the block, so the lumen shows on its faces
const vasc = 'lamina-vasculosa' as const

/** Vessel through the whole depth of the block at height f of the vascular lamina, meandering around x0. */
function along(x0: number, f: number, rx: number, ry: number, wall: number, seed: number, sway: number): Vessel {
  const dx = wavy(sway, 0.045, seed),
    dy = wavy(0.13, 0.05, seed + 3)
  const y = (x: number, z: number) => within(vasc, f + dy(z, x))(x, z)
  const path: V3[] = []
  for (let i = 0; i <= 14; i++) {
    const z = -HALF_D - OUT + (i / 14) * (2 * HALF_D + 2 * OUT)
    const x = x0 + dx(z, 0)
    path.push([x, y(x, z), z])
  }
  // End squarely on the block faces, so that no face cuts through a slanted end.
  path[0][0] = path[1][0]
  path[14][0] = path[13][0]
  return { path, rx, ry, wall, seed }
}

/** Haller: large, outer; Sattler: medium, inner; short branches join the two. */
export const haller = [-55, -39, -24, -8, 9, 25, 40, 56].map((x, i) =>
  along(x, 0.66, [5.6, 4.6, 5.9, 4.3, 6, 4.8, 5.4, 4.5][i], [3.3, 2.7, 3.5, 2.9, 3.4, 2.7, 3.1, 2.8][i], 0.45, 20 + i, 6),
)
export const sattler = [-60, -50, -43, -33, -26, -17, -9, 0, 8, 15, 24, 32, 40, 48, 59].map((x, i) =>
  along(x, 0.22, 1.5 + (0.9 * ((i * 7) % 5)) / 4, 1.05 + (0.5 * ((i * 3) % 5)) / 4, 0.28, 50 + i, 4),
)
const crossing: Vessel = (() => {
  const path: V3[] = []
  for (let i = 0; i <= 10; i++) {
    const x = 9 + (i / 10) * (HALF_W + OUT - 9),
      z = -24 + 7 * Math.sin(i * 0.5)
    path.push([x, within(vasc, 0.62)(x, z), z])
  }
  path[10][2] = path[9][2]
  return { path, rx: 4.2, ry: 2.7, wall: 0.45, seed: 77 }
})()
const branches: Vessel[] = haller.flatMap((h, i) =>
  [3, 7, 11].map((k, n) => {
    const a = h.path[k],
      t = sattler[Math.min(sattler.length - 1, 2 * i + (n % 2))].path[Math.min(14, k + 2)]
    const path = Array.from({ length: 6 }, (_, j): V3 => {
      const u = j / 5,
        e = u * u * (3 - 2 * u)
      return [a[0] + (t[0] - a[0]) * u, a[1] + (t[1] - a[1]) * e, a[2] + (t[2] - a[2]) * u]
    })
    return { path, rx: 1.3, ry: 1.1, wall: 0.25, seed: 90 + 3 * i + n }
  }),
)
export const choroidVessels = [...haller, ...sattler, crossing, ...branches]

/** Episcleral vessels lie in the loose outer layer and partly on its surface. */
export const episcleralVessels: Vessel[] = [
  ...[-52, -30, -11, 5].map((x, i) => {
    const v = along(x, 0.5, 1.25, 0.8, 0.22, 120 + i, 5)
    v.path = v.path.map(([px, , z]) => [px, within('episclera', 0.45)(px, z), z])
    return v
  }),
]
function surfaceTree() {
  const rnd = mulberry32(4)
  const out: Vessel[] = []
  const grow = (x: number, z: number, dir: number, r: number, depth: number) => {
    const path: V3[] = [[x, topOf('episclera')(x, z) - 0.1, z]]
    for (let i = 0; i < 7; i++) {
      dir += (rnd() - 0.5) * 0.55
      x += Math.cos(dir) * 4.4
      z += Math.sin(dir) * 4.4
      if (x < -61 || x > 61 || z < -41 || z > 41 || (x > 14 && z > 4)) break
      path.push([x, topOf('episclera')(x, z) - 0.1, z])
    }
    if (path.length < 3) return
    out.push({ path, rx: r, ry: r * 0.7, wall: 0, seed: out.length })
    if (depth)
      for (const s of [-1, 1]) {
        const p = path[Math.floor(path.length * (0.45 + 0.5 * rnd()))] ?? path[path.length - 1]
        grow(p[0], p[2], dir + s * (0.45 + 0.4 * rnd()), r * 0.68, depth - 1)
      }
  }
  grow(-61, -22, 0.25, 0.95, 3)
  grow(58, -40, 2.4, 0.85, 3)
  grow(-46, 40, -0.7, 0.7, 2)
  return out
}
export const surfaceVessels = surfaceTree()

/** One closed mesh of all walls and one of all lumens (a little longer, so that the ends show blood inside a wall). */
export function vesselGeometry(list: Vessel[]) {
  const wall = new Builder(),
    lumen = new Builder()
  for (const v of list) {
    const sides = v.rx > 3 ? 16 : 9
    const rough = wavy(0.22, 0.5, v.seed)
    const k = (t: number) => 1 + rough(t * 14, v.seed)
    if (v.wall)
      wall.tube(
        v.path,
        (t) => v.rx * k(t),
        (t) => v.ry * k(t),
        sides,
      )
    const long = v.path.map((p): V3 => [...p])
    if (v.wall)
      for (const [end, near] of [
        [0, 1],
        [long.length - 1, long.length - 2],
      ]) {
        const a = long[end],
          b = long[near],
          l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1
        a[0] += ((a[0] - b[0]) / l) * 0.12
        a[2] += ((a[2] - b[2]) / l) * 0.12
      }
    lumen.tube(
      long,
      (t) => v.rx * k(t) - v.wall,
      (t) => v.ry * k(t) - v.wall,
      sides,
    )
  }
  return { wall: wall.build(), lumen: lumen.build() }
}

/** Is (x, y, z) inside or next to a vessel wall? Used to keep cells in the tissue between vessels. */
export function nearVessel(x: number, y: number, z: number, margin: number) {
  return choroidVessels.some((v) =>
    v.path.some((p, i) => {
      const q = v.path[i + 1]
      if (!q) return false
      const lz = q[2] - p[2],
        lx = q[0] - p[0],
        l2 = lx * lx + lz * lz || 1
      const t = Math.max(0, Math.min(1, ((x - p[0]) * lx + (z - p[2]) * lz) / l2))
      const flat = Math.hypot(x - p[0] - lx * t, z - p[2] - lz * t)
      return (flat / (v.rx * 1.12 + margin)) ** 2 + ((y - p[1] - (q[1] - p[1]) * t) / (v.ry * 1.12 + margin * 0.6)) ** 2 < 1
    }),
  )
}
