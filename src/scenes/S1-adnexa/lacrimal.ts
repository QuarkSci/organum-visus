import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneCtx } from '@/contract'
import { mulberry32 } from '@/engine/organic'
import { addMesh, closedTube, type Point3 } from './geometry'

const GLAND = 'glandula-lacrimalis'
const DRAINAGE = 'lacrimal-ducts'

/**
 * Lacrimal gland (compound tubulo-alveolar serous acini + basket myoepithelial cells + 6 excretory ducts
 * to superior conjunctival fornix) and medial lacrimal drainage (puncta, canaliculi, sac, nasolacrimal duct).
 * Sources: To'xtayev s. 415, dimensions.md (puncta ~0.5 mm, canaliculi ~1 mm diam × 8 mm).
 */
export function buildLacrimalSystem(ctx: SceneCtx) {
  const rnd = mulberry32(415)
  const serousMats: THREE.Matrix4[] = []
  const myoMats: THREE.Matrix4[] = []
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()

  // Lobule centers of the orbital & palpebral lacrimal gland
  const acini: [number, number, number][] = [
    [15, 40, 3.6], [23, 44, 4.7], [32, 45, 4.1], [40, 44.5, 3.9],
    [48, 42, 4.6], [56, 38, 3.9], [62, 32, 3.6], [63, 24, 3.8],
    [18, 31, 4.3], [28, 34, 4.8], [38, 35, 4.4], [47, 32, 4.1],
    [55, 28, 4.4], [21, 21, 3.6], [31, 23, 4.6], [40, 24, 4.2],
    [49, 21.5, 3.8], [29, 14, 3.5], [39, 14.5, 4.0], [55, 15, 3.7],
  ]

  function addAcinus(x: number, y: number, radius: number, z: number, large = false) {
    const count = large ? 12 : 8
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count + (rnd() - 0.5) * 0.12
      const c = Math.cos(angle)
      const s = Math.sin(angle)
      const j = 0.88 + rnd() * 0.24
      const radial = radius * 0.66
      q.setFromEuler(e.set(0, 0, angle))
      m4.compose(
        new THREE.Vector3(x + c * radial, y + s * radial, z),
        q,
        new THREE.Vector3(radius * 0.38 * j, radius * (large ? 0.22 : 0.30) * j, radius * 0.46),
      )
      serousMats.push(m4.clone())

      // Flattened stellate myoepithelial basket cell hugging the basal surface of the acinus
      m4.compose(
        new THREE.Vector3(x + c * radius * 1.04, y + s * radius * 1.04, z + radius * 0.1),
        q,
        new THREE.Vector3(radius * 0.11, radius * (large ? 0.34 : 0.40), radius * 0.16),
      )
      myoMats.push(m4.clone())
    }
  }

  const intralobularDucts: THREE.BufferGeometry[] = []
  for (const [i, [x, y, radius]] of acini.entries()) {
    const z = 7.5 + 1.6 * Math.sin(i * 2.31)
    addAcinus(x, y, radius, z)
    addAcinus(36 + (x - 36) * 0.88, 30 + (y - 30) * 0.92, radius * 0.88, z - 7.5)
    if (i % 3 === 0) {
      intralobularDucts.push(
        closedTube(
          [
            [x, y, z - 3],
            [22 + (x - 22) * 0.62, y - 6.5, z - 2.5],
            [16, 12 + i * 0.6, 2],
          ],
          0.76,
          10,
          6,
        ),
      )
    }
  }

  // Enlarged cross-sectioned serous acinus inset exposing central lumen, pyramidal cells, and basket cells
  addAcinus(66, 2, 9.2, 10, true)

  const serousMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6), ctx.material(GLAND), serousMats.length)
  serousMats.forEach((mat, i) => serousMesh.setMatrixAt(i, mat))
  serousMesh.instanceMatrix.needsUpdate = true
  serousMesh.userData.sid = GLAND
  ctx.root.add(serousMesh)

  const myoMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    ctx.material(GLAND, { opacity: 0.7 }),
    myoMats.length,
  )
  myoMats.forEach((mat, i) => myoMesh.setMatrixAt(i, mat))
  myoMesh.instanceMatrix.needsUpdate = true
  myoMesh.userData.sid = GLAND
  myoMesh.userData.noCap = true
  ctx.root.add(myoMesh)

  // 6 excretory ducts (To'xtayev s. 415: 6–12 ducts) arching to the superior conjunctival fornix
  const excretoryDucts: THREE.BufferGeometry[] = [...intralobularDucts]
  for (let i = 0; i < 6; i++) {
    const y0 = 13 + i * 3.4
    const z0 = -5 + i * 2.4
    excretoryDucts.push(
      closedTube(
        [
          [17, y0, z0],
          [8, y0 + 10, z0 * 0.8],
          [0, y0 + 17, z0 * 0.6],
          [-8, 37 + (i % 3) * 2.2, z0 * 0.5],
        ],
        0.52,
        16,
        6,
      ),
    )
  }
  const ductMerged = mergeGeometries(excretoryDucts, false)
  excretoryDucts.forEach((g) => g.dispose())
  if (ductMerged) addMesh(ctx, GLAND, ductMerged)

  // Medial drainage apparatus: superior & inferior puncta/canaliculi → common canaliculus → lacrimal sac → nasolacrimal duct
  const drainParts: THREE.BufferGeometry[] = []
  const junction: Point3 = [40, -24, 9]
  // Superior canaliculus (diam ~1 mm = 10 units -> radius ~1.05 schematic, punctum ~0.5 mm)
  drainParts.push(
    closedTube(
      [
        [16, -15, 9],
        [22, -15, 9],
        [29, -19.5, 9],
        junction,
      ],
      (t) => (t < 0.15 ? 0.65 : 1.05),
      16,
      8,
    ),
  )
  // Inferior canaliculus
  drainParts.push(
    closedTube(
      [
        [16, -33, 9],
        [22, -33, 9],
        [29, -28.5, 9],
        junction,
      ],
      (t) => (t < 0.15 ? 0.65 : 1.05),
      16,
      8,
    ),
  )
  // Common canaliculus
  drainParts.push(
    closedTube(
      [
        junction,
        [44.5, -24.5, 9],
        [47, -26.5, 9],
      ],
      1.35,
      10,
      8,
    ),
  )
  // Nasolacrimal duct descending from lacrimal sac
  drainParts.push(
    closedTube(
      [
        [48, -34, 9],
        [50.2, -43, 9],
        [55.2, -50.5, 9.4],
        [61, -53, 10],
      ],
      (t) => 1.95 * (1 - 0.12 * t),
      18,
      10,
    ),
  )
  const drainMerged = mergeGeometries(drainParts, false)
  drainParts.forEach((g) => g.dispose())
  if (drainMerged) addMesh(ctx, DRAINAGE, drainMerged)

  // Lacrimal sac (watertight ovoid)
  const sac = addMesh(ctx, DRAINAGE, new THREE.SphereGeometry(1, 20, 14))
  sac.position.set(48, -30, 9)
  sac.scale.set(3.5, 7.2, 3.2)
}
