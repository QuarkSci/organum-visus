import type { SceneCtx } from '@/contract'
import { instances, mesh, tube, type Instance, type Point } from './geometry'

const gland = 'glandula-lacrimalis'
const drainage = 'lacrimal-ducts'

export function buildLacrimalSystem(ctx: SceneCtx) {
  const { THREE } = ctx
  const serous: Instance[] = []
  const myoepithelial: Instance[] = []
  const acini: [number, number, number][] = [
    [12, 40, 3.5], [20.0, 44, 4.8], [29.7, 45, 4.0], [37.8, 45, 3.8],
    [46, 42.5, 4.6], [54.3, 38.3, 3.8], [61, 33, 3.5], [62, 24.5, 3.7],
    [16, 31, 4.2], [26, 34.5, 4.7], [36, 35, 4.3], [45.7, 32.0, 4.0],
    [54, 28.5, 4.5], [19, 21, 3.5], [29, 23, 4.7], [38.2, 24.3, 4.1],
    [47.0, 22, 3.7], [27, 14, 3.45], [37.4, 14.3, 3.9], [55, 14.8, 3.7],
  ]

  function acinus(x: number, y: number, radius: number, z: number, large = false) {
    const count = large ? 12 : 8
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI * 2 / count
      const c = Math.cos(angle)
      const s = Math.sin(angle)
      const radial = radius * 0.68
      serous.push({ at: [x + c * radial, y + s * radial, z],
        scale: [radius * 0.39, radius * (large ? 0.205 : 0.29), radius * 0.48], angle })
      myoepithelial.push({ at: [x + c * radius * 1.065, y + s * radius * 1.065, z + radius * 0.13],
        scale: [radius * 0.115, radius * (large ? 0.33 : 0.39), radius * 0.15], angle })
    }
  }

  for (const [i, [x, y, radius]] of acini.entries()) {
    const z = 8 + 1.5 * Math.sin(i * 2.31)
    acinus(x, y, radius, z)
    acinus(34 + (x - 34) * 0.89, 30 + (y - 30) * 0.93, radius * 0.89, z - 7)
    if (i % 3 === 0) {
      tube(ctx, gland, [[x, y, z - 3], [21 + (x - 21) * 0.64, y - 7, z - 3],
        [15, 11 + i / 2.0, 2]], 0.78, 12)
    }
  }
  // One enlarged cross-section exposes the central lumen and the surrounding basket cells.
  acinus(68, 1.5, 9.4, 12, true)
  instances(ctx, gland, new THREE.SphereGeometry(1, 8, 5), serous)
  instances(ctx, gland, new THREE.IcosahedronGeometry(1), myoepithelial, 0.60)

  for (const [i, y] of [11, 14, 17].entries()) {
    tube(ctx, gland, [[15, y, 2], [7, y + 9, i - 2], [2, y + 15, i - 2],
      [-6.5, 33.5, i - 2]], 0.54, 20)
  }

  // Medial drainage inset: paired canaliculi unite before the sac and nasolacrimal duct.
  const junction: Point = [39, -24, 10]
  tube(ctx, drainage, [[15, -15, 10], [20, -15, 10], [26, -20, 10], junction], 1.03)
  tube(ctx, drainage, [[15, -32, 10], [21, -32, 10], [28, -27, 10], junction], 1.05)
  tube(ctx, drainage, [junction, [44, -24.5, 10], [46, -26.5, 10]], 1.39, 10)
  const sac = mesh(ctx, drainage, new THREE.SphereGeometry(1, 20, 14))
  sac.position.set(47, -30, 10)
  sac.scale.set(3.4, 7.0, 3.15)
  tube(ctx, drainage, [[47, -34, 10], [49.1, -43, 10], [54.5, -51, 10.2],
    [60, -53, 11]], 1.92, 22)
}
