import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneCtx } from '@/contract'
import { mulberry32 } from '@/engine/organic'
import { TARSUS_Y_MAX, addMesh, closedTube, xConjPost, type Point3 } from './geometry'

const GLAND = 'glandula-lacrimalis'
const DRAINAGE = 'lacrimal-ducts'

export interface LacrimalAcinusCell {
  x: number
  y: number
  z: number
  angle: number
  r: number
}

/**
 * Lacrimal gland (compound tubulo-alveolar serous acini embedded in lobular CT stroma,
 * tightly adherent basket myoepithelial cells, 6 hollow excretory ducts continuously reaching
 * the superior conjunctival fornix) + hollow medial lacrimal drainage (canaliculi, sac, nasolacrimal duct).
 */
export function buildLacrimalSystem(ctx: SceneCtx): LacrimalAcinusCell[] {
  const rnd = mulberry32(415)
  const serousMats: THREE.Matrix4[] = []
  const myoMats: THREE.Matrix4[] = []
  const cellBases: LacrimalAcinusCell[] = []
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()

  // Lobule centers of the orbital & palpebral lacrimal gland
  const acini: [number, number, number][] = [
    [15, 40, 3.6],
    [23, 44, 4.7],
    [32, 45, 4.1],
    [40, 44.5, 3.9],
    [48, 42, 4.6],
    [56, 38, 3.9],
    [62, 32, 3.6],
    [63, 24, 3.8],
    [18, 31, 4.3],
    [28, 34, 4.8],
    [38, 35, 4.4],
    [47, 32, 4.1],
    [55, 28, 4.4],
    [21, 21, 3.6],
    [31, 23, 4.6],
    [40, 24, 4.2],
    [49, 21.5, 3.8],
    [29, 14, 3.5],
    [39, 14.5, 4.0],
    [55, 15, 3.7],
  ]

  // 1. Interlobular loose connective-tissue stroma & lobule capsule binding all acini together (no floating acini)
  const stromaShape = new THREE.Shape()
  const hull: [number, number][] = [
    [10, 38],
    [18, 49],
    [36, 51],
    [54, 47],
    [66, 37],
    [68, 22],
    [58, 10],
    [34, 9],
    [16, 15],
    [10, 26],
  ]
  hull.forEach(([hx, hy], i) => {
    const [px, py] = hull[(i + hull.length - 1) % hull.length]
    const [nx, ny] = hull[(i + 1) % hull.length]
    const bx = hx + (px - hx) * 0.25
    const by = hy + (py - hy) * 0.25
    if (i === 0) stromaShape.moveTo(bx, by)
    else stromaShape.lineTo(bx, by)
    stromaShape.quadraticCurveTo(hx, hy, hx + (nx - hx) * 0.25, hy + (ny - hy) * 0.25)
  })
  const stromaGeo = new THREE.ExtrudeGeometry(stromaShape, {
    depth: 12.5,
    bevelEnabled: true,
    bevelThickness: 2.2,
    bevelSize: 1.8,
    bevelSegments: 3,
    curveSegments: 8,
  })
  stromaGeo.translate(0, 0, -2.5)
  addMesh(ctx, GLAND, stromaGeo, { stain: 'palpebra', opacity: 0.42 })

  // 2. Serous acini + tightly adherent myoepithelial basket cells + central fluid lumen
  const acinusLumens: THREE.BufferGeometry[] = []
  function addAcinus(x: number, y: number, radius: number, z: number, large = false) {
    const count = large ? 12 : 8
    // Central acinar lumen core (visible as pale lumen in section caps)
    const lum = new THREE.SphereGeometry(radius * 0.28, 6, 4)
    lum.scale(1, 1, 1.1)
    lum.translate(x, y, z)
    acinusLumens.push(lum)

    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count + (rnd() - 0.5) * 0.08
      const c = Math.cos(angle)
      const s = Math.sin(angle)
      const j = 0.9 + rnd() * 0.2
      const radial = radius * 0.64
      q.setFromEuler(e.set(0, 0, angle))
      m4.compose(new THREE.Vector3(x + c * radial, y + s * radial, z), q, new THREE.Vector3(radius * 0.4 * j, radius * (large ? 0.24 : 0.31) * j, radius * 0.48))
      serousMats.push(m4.clone())

      // Record exact basal position INSIDE this serous cell for basal nuclei placement in cells.ts
      cellBases.push({
        x: x + c * radius * 0.78,
        y: y + s * radius * 0.78,
        z,
        angle,
        r: radius * (large ? 0.12 : 0.14),
      })

      // Tightly adherent flattened myoepithelial basket cell hugging the exact basal contour (r = 0.94 * radius)
      m4.compose(new THREE.Vector3(x + c * radius * 0.95, y + s * radius * 0.95, z), q, new THREE.Vector3(radius * 0.09, radius * (large ? 0.32 : 0.38), radius * 0.22))
      myoMats.push(m4.clone())
    }
  }

  const ductWalls: THREE.BufferGeometry[] = []
  const ductLumens: THREE.BufferGeometry[] = []
  for (const [i, [x, y, radius]] of acini.entries()) {
    const z = 7.2 + 1.4 * Math.sin(i * 2.31)
    addAcinus(x, y, radius, z)
    addAcinus(36 + (x - 36) * 0.88, 30 + (y - 30) * 0.92, radius * 0.88, z - 7.2)
    if (i % 3 === 0) {
      const pts: Point3[] = [
        [x, y, z - 2.6],
        [22 + (x - 22) * 0.62, y - 5.5, z - 2.2],
        [15, 16 + i * 0.7, 1.5],
      ]
      ductWalls.push(closedTube(pts, 0.85, 10, 7))
      ductLumens.push(closedTube(pts, 0.4, 10, 6))
    }
  }

  // Enlarged histological cross-section of one serous acinus (lumen + 12 pyramidal cells + adherent basket cells)
  addAcinus(66, 2, 9.2, 9.5, true)

  const serousMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), ctx.material(GLAND), serousMats.length)
  serousMats.forEach((mat, i) => serousMesh.setMatrixAt(i, mat))
  serousMesh.instanceMatrix.needsUpdate = true
  serousMesh.userData.sid = GLAND
  ctx.root.add(serousMesh)

  const myoMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 5, 4), ctx.material(GLAND, { opacity: 0.78 }), myoMats.length)
  myoMats.forEach((mat, i) => myoMesh.setMatrixAt(i, mat))
  myoMesh.instanceMatrix.needsUpdate = true
  myoMesh.userData.sid = GLAND
  myoMesh.userData.noCap = true
  ctx.root.add(myoMesh)

  const lumMerged = mergeGeometries(acinusLumens, false)
  acinusLumens.forEach((g) => g.dispose())
  if (lumMerged) addMesh(ctx, GLAND, lumMerged, { stain: 'camera-anterior' })

  // 3. 6 hollow excretory ducts (To'xtayev s. 415: 6–12 ducts) connecting continuously into the superior conjunctival fornix
  const fornixBaseX = xConjPost(TARSUS_Y_MAX + 4, 0)
  for (let i = 0; i < 6; i++) {
    const y0 = 16 + i * 3.8
    const z0 = -5.5 + i * 2.2
    const targetY = TARSUS_Y_MAX + 5.5 + (i % 3) * 2.1
    const u = (targetY - (TARSUS_Y_MAX + 4)) / 10
    const targetX = fornixBaseX + 11.2 * Math.sin(u * Math.PI * 0.62) - 1.2 // embeds cleanly into fornix wall
    const pts: Point3[] = [
      [17, y0, z0],
      [7, y0 + 9, z0 * 0.85],
      [-2, targetY + 1.5, z0 * 0.7],
      [targetX, targetY, z0 * 0.6],
    ]
    ductWalls.push(closedTube(pts, 0.72, 18, 8))
    ductLumens.push(closedTube(pts, 0.34, 18, 6))
  }
  const dwMerged = mergeGeometries(ductWalls, false)
  ductWalls.forEach((g) => g.dispose())
  if (dwMerged) addMesh(ctx, GLAND, dwMerged)

  const dlMerged = mergeGeometries(ductLumens, false)
  ductLumens.forEach((g) => g.dispose())
  if (dlMerged) addMesh(ctx, GLAND, dlMerged, { stain: 'camera-anterior' })

  // 4. Medial drainage apparatus (wall + hollow fluid lumen): puncta, canaliculi, common canaliculus, sac, nasolacrimal duct
  const drainWalls: THREE.BufferGeometry[] = []
  const drainLumens: THREE.BufferGeometry[] = []
  const junction: Point3 = [40, -24, 9]

  const addHollowDrain = (pts: Point3[], rWall: number | ((t: number) => number), segs = 16) => {
    const rw = typeof rWall === 'function' ? rWall : () => rWall
    drainWalls.push(closedTube(pts, rw, segs, 10))
    drainLumens.push(closedTube(pts, (t) => rw(t) * 0.56, segs, 8))
  }

  // Superior & inferior lacrimal canaliculi
  addHollowDrain([[16, -15, 9], [22, -15, 9], [29, -19.5, 9], junction], (t) => (t < 0.15 ? 0.72 : 1.12), 18)
  addHollowDrain([[16, -33, 9], [22, -33, 9], [29, -28.5, 9], junction], (t) => (t < 0.15 ? 0.72 : 1.12), 18)
  // Common canaliculus
  addHollowDrain([junction, [44.5, -24.5, 9], [48, -27.5, 9]], 1.42, 10)
  // Nasolacrimal duct
  addHollowDrain(
    [
      [48, -33, 9],
      [50.2, -43, 9],
      [55.2, -50.5, 9.4],
      [61, -53, 10],
    ],
    (t) => 2.05 * (1 - 0.12 * t),
    20,
  )

  const dWallMerged = mergeGeometries(drainWalls, false)
  drainWalls.forEach((g) => g.dispose())
  if (dWallMerged) addMesh(ctx, DRAINAGE, dWallMerged)

  const dLumMerged = mergeGeometries(drainLumens, false)
  drainLumens.forEach((g) => g.dispose())
  if (dLumMerged) addMesh(ctx, DRAINAGE, dLumMerged, { stain: 'camera-anterior' })

  // Lacrimal sac (outer wall + inner fluid cavity)
  const sac = addMesh(ctx, DRAINAGE, new THREE.SphereGeometry(1, 20, 14))
  sac.position.set(48, -30, 9)
  sac.scale.set(3.6, 7.3, 3.3)

  const sacLum = addMesh(ctx, DRAINAGE, new THREE.SphereGeometry(1, 16, 12), { stain: 'camera-anterior' })
  sacLum.position.set(48, -30, 9)
  sacLum.scale.set(2.2, 5.4, 2.0)

  return cellBases
}
