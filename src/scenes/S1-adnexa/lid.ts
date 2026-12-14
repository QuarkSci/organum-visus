import type { SceneCtx } from '@/contract'
import { instances, section, tube, type Instance } from './geometry'

export function buildLid(ctx: SceneCtx) {
  const { THREE } = ctx
  // Anterior (skin) lies left; posterior (conjunctiva) lies right.
  section(ctx, 'palpebra', [
    [-65, 49], [-51, 48], [-36, 41], [-28, 33], [-30, 8], [-35, -22],
    [-34, -38], [-27, -47], [-37, -52], [-50, -50], [-54, -41], [-56, -18],
    [-54, 8], [-58, 31],
  ], -16, 10)
  section(ctx, 'palpebra-skin', [
    [-68, 50], [-65, 51], [-57, 34], [-54, 13], [-57, -10], [-56, -31],
    [-53, -45], [-46, -50], [-34, -50], [-31, -47], [-31, -49],
    [-37, -53], [-49, -54], [-55, -48], [-59, -31], [-60, -10], [-57, 13], [-61, 33],
  ], -16, 11.5)
  section(ctx, 'tarsus', [
    [-35, 29], [-24, 32], [-19, 23], [-23, 9], [-27, -9], [-28, -24],
    [-27, -37], [-24, -43], [-28, -49], [-35, -46], [-39, -38],
    [-40, -24], [-39, -8], [-36, 9],
  ], -15, 11)
  section(ctx, 'conjunctiva', [
    [-28, -48], [-25, -44], [-26, -38], [-29, -24], [-27, -8], [-23, 10],
    [-19, 26], [-17, 36], [-11, 39], [-6, 37], [-5, 32], [-8, 26],
    [-7, 19], [-9, 18], [-11, 26], [-7, 33], [-8, 35], [-13, 37],
    [-16, 32], [-17, 24], [-21, 9], [-25, -8], [-27, -24],
    [-24, -38], [-23, -44], [-26, -50],
  ], -14, 12.1)
  section(ctx, 'm-levator', [
    [-38, 61], [-30, 61], [-28, 54], [-32, 43], [-29, 33],
    [-25, 30], [-28, 28], [-35, 34], [-37, 43], [-36, 52],
  ], -14, 12)
  for (let i = 0; i < 5; i++) {
    tube(ctx, 'm-levator', [[-36 + i, 59, 12.5], [-35 + i * 0.9, 45, 12.5],
      [-31 + i * 0.8, 33, 12.2]], 0.24, 10)
  }

  const muscle: Instance[] = []
  for (let row = 0; row < 17; row++) {
    const y = 39 - row * 4.35
    const x = -50.8 + 1.7 * Math.cos((row + 1) * 0.55)
    for (let fiber = 0; fiber < 5; fiber++) {
      muscle.push({ at: [x + (fiber % 3) * 1.45, y + Math.floor(fiber / 3) * 1.34, -1.35 + (fiber % 2) * 0.24],
        scale: [1.20, 0.92, 25.0] })
    }
  }
  const crossFiber = new THREE.CylinderGeometry(1, 0.9, 1, 7).rotateX(Math.PI / 2)
  instances(ctx, 'm-orbicularis', crossFiber, muscle)

  const meibomian: Instance[] = []
  for (const z of [-9, 0.85, 10.9]) {
    const ductX = (y: number) => -32.9 + 6.9 * ((y + 12) / 60) ** 2
    tube(ctx, 'meibomian', [[ductX(-44), -44, z], [ductX(-22), -22, z], [ductX(3), 3, z],
      [ductX(25), 25, z]], 0.90, 19)
    for (let row = 0; row < 10; row++) {
      const y = -37 + row * 6.7
      for (const side of [-1, 1]) {
        meibomian.push({ at: [ductX(y) + side * 2.55, y + side * 0.5, z], scale: [3.13, 2.1, 2.4],
          angle: side * 0.42 })
        meibomian.push({ at: [ductX(y) + side * 3.3, y + side * 1.5, z - 0.75], scale: [1.63, 1.50, 1.9] })
      }
    }
  }
  instances(ctx, 'meibomian', new THREE.IcosahedronGeometry(1, 1), meibomian)

  for (const [i, z] of [-13, -8, -2.5, 3.25, 9.6, 13.1].entries()) {
    const shift = Math.sin(i * 1.65) * 1.4
    tube(ctx, 'cilia', [[-44, -39, z], [-46.5, -46, z], [-50.5, -52, z],
      [-57.0, -58.4 + shift, z + 0.4], [-65.7, -63.4 + shift, z + 0.8]], 0.44, 26)
  }
  const sebum: Instance[] = []
  for (let i = 0; i < 12; i++) {
    const theta = i * 2.39996
    sebum.push({ at: [-49.2 + 2.25 * Math.cos(theta), -39 + 3.6 * Math.sin(theta), 12.4 + Math.sin(i) * 0.8],
      scale: [1.56, 1.32, 1.18] })
  }
  instances(ctx, 'zeis', new THREE.IcosahedronGeometry(1, 1), sebum)
  tube(ctx, 'zeis', [[-49.0, -40.3, 12.8], [-46.4, -42.4, 12.8], [-45.0, -43.8, 12.8]], 0.68, 10)

  const coil = Array.from({ length: 36 }, (_, i): [number, number, number] => {
    const t = i / 35
    const theta = t * Math.PI * 7.3
    return [-39.9 + 2.16 * Math.cos(theta), -45.6 + 2.9 * (t - 0.5) + 1.2 * Math.sin(theta),
      12.5 + 1.1 * Math.sin(theta)]
  })
  tube(ctx, 'moll', coil, 0.59, 56)
  tube(ctx, 'moll', [coil[0], [-42.5, -46.7, 12.9], [-46.0, -46.1, 13]], 0.49, 12)
}
