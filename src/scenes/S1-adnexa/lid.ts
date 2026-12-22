import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneCtx } from '@/contract'
import { mulberry32, scatter2D } from '@/engine/organic'
import { LID_HALF_Z, LID_Y_MAX, LID_Y_MIN, TARSUS_Y_MAX, addMesh, closedTube, sagittalLayer, xConjPost, xSkinIn, xSkinOut, xTarsusAnt, xTarsusPost, type Point3 } from './geometry'

export interface MeibAcinusSpec {
  x: number
  y: number
  z: number
  rx: number
  ry: number
  rz: number
}

export interface FascicleSpec {
  x: number
  y: number
  rx: number
  ry: number
  angle: number
}

export interface LidAnatomy {
  meibAcini: MeibAcinusSpec[]
  fascicles: FascicleSpec[]
}

/**
 * Upper eyelid sagittal block (1 unit = 0.1 mm):
 * - Zero bevel on shared interfaces eliminates inter-layer dark seams.
 * - Rounded free eyelid margin where skin meets conjunctiva.
 * - Poisson-distributed varied orbicularis fascicles (14-sided).
 * - Meibomian central excretory duct (wall + fluid lumen opening at free margin) + lateral ductules + dense touching acini.
 * - Eyelash follicle + Zeis + Moll glands clearly visible together at both z = 0 and front face (z = +14.6).
 */
export function buildLid(ctx: SceneCtx): LidAnatomy {
  const rnd = mulberry32(414)
  const meibAcini: MeibAcinusSpec[] = []
  const fascicles: FascicleSpec[] = []

  // 1. Eyelid skin (outer edge beveled, inner seam flush with palpebra)
  addMesh(
    ctx,
    'palpebra-skin',
    sagittalLayer({
      yMin: LID_Y_MIN,
      yMax: LID_Y_MAX,
      halfZ: LID_HALF_Z,
      leftX: xSkinOut,
      rightX: xSkinIn,
      segY: 40,
      segZ: 14,
      bevelLeft: 0.4,
      bevelRight: 0,
    }),
  )

  // 2. Pre-tarsal loose connective tissue & stroma (flush with both skin and tarsus)
  addMesh(
    ctx,
    'palpebra',
    sagittalLayer({
      yMin: LID_Y_MIN,
      yMax: LID_Y_MAX,
      halfZ: LID_HALF_Z,
      leftX: xSkinIn,
      rightX: xTarsusAnt,
      segY: 40,
      segZ: 14,
      bevelLeft: 0,
      bevelRight: 0,
    }),
  )

  // 3. Tarsal plate (dense fibrous CT, flush with both palpebra and conjunctiva)
  addMesh(
    ctx,
    'tarsus',
    sagittalLayer({
      yMin: LID_Y_MIN + 0.5,
      yMax: TARSUS_Y_MAX,
      halfZ: LID_HALF_Z,
      leftX: xTarsusAnt,
      rightX: xTarsusPost,
      segY: 36,
      segZ: 14,
      bevelLeft: 0,
      bevelRight: 0,
    }),
  )

  // 4. Palpebral conjunctiva + superior conjunctival fornix arch (flush with tarsus, outer mucosal edge beveled)
  addMesh(
    ctx,
    'conjunctiva',
    sagittalLayer({
      yMin: LID_Y_MIN,
      yMax: TARSUS_Y_MAX + 5,
      halfZ: LID_HALF_Z,
      leftX: xTarsusPost,
      rightX: xConjPost,
      segY: 40,
      segZ: 14,
      bevelLeft: 0,
      bevelRight: 0.3,
    }),
  )
  // Superior conjunctival fornix arch curving posteriorly to meet the lacrimal excretory ducts
  const fornixGeo = sagittalLayer({
    yMin: TARSUS_Y_MAX + 4,
    yMax: LID_Y_MAX + 4,
    halfZ: LID_HALF_Z,
    leftX: (y, z) => {
      const u = (y - (TARSUS_Y_MAX + 4)) / (LID_Y_MAX - TARSUS_Y_MAX)
      return xTarsusPost(TARSUS_Y_MAX + 4, z) + 12.5 * Math.sin(u * Math.PI * 0.62)
    },
    rightX: (y, z) => {
      const u = (y - (TARSUS_Y_MAX + 4)) / (LID_Y_MAX - TARSUS_Y_MAX)
      return xConjPost(TARSUS_Y_MAX + 4, z) + 12.5 * Math.sin(u * Math.PI * 0.62)
    },
    segY: 14,
    segZ: 12,
    bevelLeft: 0,
    bevelRight: 0.25,
  })
  addMesh(ctx, 'conjunctiva', fornixGeo)

  // 5. Levator palpebrae superioris muscle + aponeurosis attaching to superior tarsal border
  const levatorGeo = sagittalLayer({
    yMin: TARSUS_Y_MAX - 0.5,
    yMax: LID_Y_MAX + 18,
    halfZ: LID_HALF_Z - 0.6,
    leftX: (y, z) => {
      const u = (y - (TARSUS_Y_MAX - 0.5)) / (LID_Y_MAX + 18.5 - TARSUS_Y_MAX)
      return xTarsusAnt(TARSUS_Y_MAX, z) - 4.5 * u + 1.2 * Math.sin(u * Math.PI)
    },
    rightX: (y, z) => {
      const u = (y - (TARSUS_Y_MAX - 0.5)) / (LID_Y_MAX + 18.5 - TARSUS_Y_MAX)
      return xTarsusPost(TARSUS_Y_MAX, z) - 2.5 * u + 2.2 * Math.sin(u * Math.PI)
    },
    segY: 16,
    segZ: 12,
    bevelLeft: 0.25,
    bevelRight: 0.25,
  })
  addMesh(ctx, 'm-levator', levatorGeo)

  const levFibers: THREE.BufferGeometry[] = []
  for (let i = 0; i < 6; i++) {
    const z = -11 + i * 4.4
    levFibers.push(
      closedTube(
        [
          [xTarsusAnt(TARSUS_Y_MAX, z) + 3.5, TARSUS_Y_MAX + 1, z],
          [xTarsusAnt(TARSUS_Y_MAX, z) + 2.2, TARSUS_Y_MAX + 12, z],
          [xTarsusAnt(TARSUS_Y_MAX, z) + 0.5, LID_Y_MAX + 16, z],
        ],
        0.34,
        10,
        6,
      ),
    )
  }
  const levMerged = mergeGeometries(levFibers, false)
  levFibers.forEach((g) => g.dispose())
  if (levMerged) addMesh(ctx, 'm-levator', levMerged, { noCap: true })

  // 6. Orbicularis oculi skeletal muscle fascicles: Poisson-scattered, varied sizes, smoother 10-sided cross-section
  const fascicleGeo = new THREE.CylinderGeometry(1, 0.96, LID_HALF_Z * 2 + 0.35, 10)
  fascicleGeo.rotateX(Math.PI / 2)
  const fascicleMats: THREE.Matrix4[] = []
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()

  const rawOrbPts = scatter2D({ w: 18, d: 78, minDist: 3.1, pad: 0.8, seed: 4141 })
  for (const [ox, oy] of rawOrbPts) {
    const y = oy + 1
    if (y < LID_Y_MIN + 11.5 || y > LID_Y_MAX - 3.5) continue
    const xL = xSkinIn(y, 0) + 1.8
    const xR = xTarsusAnt(y, 0) - 1.8
    const mid = (xL + xR) * 0.5
    const halfSpan = (xR - xL) * 0.5
    const x = mid + (ox / 9) * halfSpan
    if (x < xL || x > xR) continue
    const rx = 1.05 + rnd() * 0.85
    const ry = 1.25 + rnd() * 1.05
    const angle = (rnd() - 0.5) * 0.6
    q.setFromEuler(e.set(0, 0, angle))
    m4.compose(new THREE.Vector3(x, y, 0), q, new THREE.Vector3(rx, ry, 1))
    fascicleMats.push(m4.clone())
    fascicles.push({ x, y, rx, ry, angle })
  }
  const orbMesh = new THREE.InstancedMesh(fascicleGeo, ctx.material('m-orbicularis'), fascicleMats.length)
  fascicleMats.forEach((mat, i) => orbMesh.setMatrixAt(i, mat))
  orbMesh.instanceMatrix.needsUpdate = true
  orbMesh.userData.sid = 'm-orbicularis'
  ctx.root.add(orbMesh)

  // 7. Meibomian (tarsal) glands at z = -10.5, 0 (H&E Z=0 cut), and +14.8 (exposed on front sagittal face):
  //    Central excretory duct (wall + fluid lumen opening at free margin) + short lateral ductules + dense touching acini.
  const meibWallGeos: THREE.BufferGeometry[] = []
  const meibLumenGeos: THREE.BufferGeometry[] = []
  const aciniMats: THREE.Matrix4[] = []
  const glandZs = [-10.5, 0, 15.35]

  for (const gz of glandZs) {
    const midX = (y: number) => (xTarsusAnt(y, gz) + xTarsusPost(y, gz)) * 0.5
    const ductPts: Point3[] = []
    for (let k = 0; k <= 10; k++) {
      const y = LID_Y_MIN + 0.1 + (k / 10) * (TARSUS_Y_MAX - 4.5 - LID_Y_MIN)
      ductPts.push([midX(y), y, gz])
    }
    // Outer glandular duct wall + inner fluid lumen opening at the free margin
    meibWallGeos.push(closedTube(ductPts, (t) => 0.92 * (1 - 0.22 * t), 14, 7))
    meibLumenGeos.push(closedTube(ductPts, (t) => 0.46 * (1 - 0.22 * t), 14, 6))

    // Short lateral ductules + dense grape-like clusters of acini directly attached to each ductule
    for (let row = 0; row < 12; row++) {
      const y = LID_Y_MIN + 7.5 + row * 5.6
      const cx = midX(y)
      const halfTarsus = Math.max(2.6, (xTarsusPost(y, gz) - xTarsusAnt(y, gz)) * 0.5 - 0.6)
      for (const side of [-1, 1]) {
        const reach = Math.min(halfTarsus * 0.52, 2.1 + rnd() * 0.5)
        const tipX = cx + side * reach
        const tipY = y + side * 0.55 + (rnd() - 0.5) * 0.6
        // Short lateral ductule connecting central duct directly to acinar cluster
        meibWallGeos.push(
          closedTube(
            [
              [cx, y, gz],
              [(cx + tipX) * 0.5, (y + tipY) * 0.5, gz],
              [tipX, tipY, gz],
            ],
            0.48,
            4,
            5,
          ),
        )
        // Cluster of 3 touching ovoid acini seated directly on the ductule tip
        const subOffsets: [number, number, number][] = [
          [side * 0.95, 0, 0],
          [side * 0.55, 1.35, gz > 10 ? -0.35 : 0.65],
          [side * 0.6, -1.3, gz > 10 ? -0.3 : -0.65],
        ]
        for (const [dx, dy, dz] of subOffsets) {
          const ax = tipX + dx
          const ay = tipY + dy
          const az = gz + dz
          const rx = (1.42 + rnd() * 0.35) * 0.95
          const ry = (1.28 + rnd() * 0.32) * 0.95
          const rz = (1.35 + rnd() * 0.3) * 0.95
          q.setFromEuler(e.set((rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, side * 0.3))
          m4.compose(new THREE.Vector3(ax, ay, az), q, new THREE.Vector3(rx, ry, rz))
          aciniMats.push(m4.clone())
          meibAcini.push({ x: ax, y: ay, z: az, rx, ry, rz })
        }
      }
    }
  }

  const meibWallMerged = mergeGeometries(meibWallGeos, false)
  meibWallGeos.forEach((g) => g.dispose())
  if (meibWallMerged) addMesh(ctx, 'meibomian', meibWallMerged)

  const meibLumenMerged = mergeGeometries(meibLumenGeos, false)
  meibLumenGeos.forEach((g) => g.dispose())
  if (meibLumenMerged) addMesh(ctx, 'meibomian', meibLumenMerged, { stain: 'camera-anterior' })

  const acinusGeo = new THREE.SphereGeometry(1, 7, 5)
  const meibMesh = new THREE.InstancedMesh(acinusGeo, ctx.material('meibomian'), aciniMats.length)
  aciniMats.forEach((mat, i) => meibMesh.setMatrixAt(i, mat))
  meibMesh.instanceMatrix.needsUpdate = true
  meibMesh.userData.sid = 'meibomian'
  ctx.root.add(meibMesh)

  // 8. Eyelashes (cilia) with follicles + Zeis + Moll glands clearly aligned at z = 0 AND front face (z = +14.6)
  const follicleGeos: THREE.BufferGeometry[] = []
  const shaftGeos: THREE.BufferGeometry[] = []
  const lashZs = [-12.0, -6.0, 0, 6.0, 11.0, 15.3]

  for (let i = 0; i < lashZs.length; i++) {
    const lz = lashZs[i]
    const yBulb = LID_Y_MIN + 11.5
    const xBulb = xSkinIn(yBulb, lz) + 3.6
    const yExit = LID_Y_MIN + 1.4
    const xExit = xSkinOut(yExit, lz) + 0.6

    // Embedded watertight hair follicle + bulbous dermal papilla
    follicleGeos.push(
      closedTube(
        [
          [xBulb, yBulb, lz],
          [(xBulb + xExit) * 0.5 - 0.6, (yBulb + yExit) * 0.5, lz],
          [xExit, yExit, lz],
        ],
        (t) => (t < 0.25 ? 1.25 : 0.72),
        10,
        8,
      ),
    )

    // External curving eyelash shaft (noCap)
    const bend = Math.sin(i * 1.4) * 1.0
    shaftGeos.push(
      closedTube(
        [
          [xExit, yExit, lz],
          [xExit - 4.8, yExit - 5.0, lz + 0.15],
          [xExit - 12.0, yExit - 9.2 + bend, lz + 0.3],
          [xExit - 20.5, yExit - 10.6 + bend, lz + 0.45],
        ],
        (t) => 0.42 * (1 - 0.72 * t),
        14,
        6,
      ),
    )
  }

  const folMerged = mergeGeometries(follicleGeos, false)
  follicleGeos.forEach((g) => g.dispose())
  if (folMerged) addMesh(ctx, 'cilia', folMerged)

  const shaftMerged = mergeGeometries(shaftGeos, false)
  shaftGeos.forEach((g) => g.dispose())
  if (shaftMerged) addMesh(ctx, 'cilia', shaftMerged, { noCap: true })

  // Zeis sebaceous glands directly attached to the eyelash follicles at z = -6, 0, +15.3
  const zeisMats: THREE.Matrix4[] = []
  const zeisDucts: THREE.BufferGeometry[] = []
  for (const lz of [-6.0, 0, 15.3]) {
    const yFol = LID_Y_MIN + 7.5
    const xFol = xSkinIn(yFol, lz) + 2.4
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      q.setFromEuler(e.set(0, 0, a))
      m4.compose(new THREE.Vector3(xFol - 2.6 + Math.cos(a) * 1.35, yFol + 1.2 + Math.sin(a) * 1.55, lz + (rnd() - 0.5) * 0.5), q, new THREE.Vector3(1.15, 1.0, 1.05))
      zeisMats.push(m4.clone())
    }
    zeisDucts.push(
      closedTube(
        [
          [xFol - 2.4, yFol + 1.0, lz],
          [xFol - 1.0, yFol + 0.2, lz],
          [xFol, yFol - 0.4, lz],
        ],
        0.52,
        8,
        6,
      ),
    )
  }
  const zeisMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), ctx.material('zeis'), zeisMats.length)
  zeisMats.forEach((mat, i) => zeisMesh.setMatrixAt(i, mat))
  zeisMesh.instanceMatrix.needsUpdate = true
  zeisMesh.userData.sid = 'zeis'
  ctx.root.add(zeisMesh)
  const zDuctMerged = mergeGeometries(zeisDucts, false)
  zeisDucts.forEach((g) => g.dispose())
  if (zDuctMerged) addMesh(ctx, 'zeis', zDuctMerged)

  // Moll apocrine coiled sweat glands right posterior to lash follicles at z = -6, 0, +15.3 (with lumen!)
  const mollWalls: THREE.BufferGeometry[] = []
  const mollLumens: THREE.BufferGeometry[] = []
  for (const lz of [-6.0, 0, 15.3]) {
    const cx = xTarsusAnt(LID_Y_MIN + 7.5, lz) - 3.6
    const cy = LID_Y_MIN + 7.8
    const coil: Point3[] = Array.from({ length: 24 }, (_, i) => {
      const t = i / 23
      const th = t * Math.PI * 6.0
      return [cx + 1.7 * Math.cos(th), cy + 2.8 * (t - 0.5) + 0.85 * Math.sin(th), lz + 0.75 * Math.sin(th)]
    })
    mollWalls.push(closedTube(coil, 0.56, 22, 6))
    mollLumens.push(closedTube(coil, 0.24, 22, 5))
    const outlet: Point3[] = [coil[0], [cx - 2.4, cy - 2.4, lz], [cx - 4.6, cy - 3.4, lz]]
    mollWalls.push(closedTube(outlet, 0.44, 8, 6))
    mollLumens.push(closedTube(outlet, 0.2, 8, 5))
  }
  const mollMerged = mergeGeometries(mollWalls, false)
  mollWalls.forEach((g) => g.dispose())
  if (mollMerged) addMesh(ctx, 'moll', mollMerged)
  const mollLumMerged = mergeGeometries(mollLumens, false)
  mollLumens.forEach((g) => g.dispose())
  if (mollLumMerged) addMesh(ctx, 'moll', mollLumMerged, { stain: 'camera-anterior' })

  // 9. Eyelid vascular arcades: dermal & subconjunctival capillary plexus (To'xtayev s. 414; stain = 'retinal-vessels')
  const vesselGeos: THREE.BufferGeometry[] = []
  for (const vy of [LID_Y_MIN + 15, 16]) {
    const vx = xTarsusAnt(vy, 0) - 1.4
    const pts: Point3[] = Array.from({ length: 9 }, (_, i) => {
      const z = -LID_HALF_Z + 0.5 + (i / 8) * (LID_HALF_Z * 2 - 1)
      return [vx + Math.sin(i * 0.9) * 0.4, vy + Math.cos(i * 0.7) * 0.45, z]
    })
    vesselGeos.push(closedTube(pts, 0.58, 14, 6))
  }
  for (const vy of [-28, -8, 12, 26]) {
    const cx = xTarsusPost(vy, LID_HALF_Z) + 0.65
    vesselGeos.push(
      closedTube(
        [
          [cx, vy - 5, LID_HALF_Z + 0.08],
          [cx + 0.3, vy, LID_HALF_Z + 0.08],
          [cx, vy + 5, LID_HALF_Z + 0.08],
        ],
        0.34,
        8,
        5,
      ),
    )
  }
  const vMerged = mergeGeometries(vesselGeos, false)
  vesselGeos.forEach((g) => g.dispose())
  if (vMerged) addMesh(ctx, 'palpebra', vMerged, { stain: 'retinal-vessels', noCap: true })

  return { meibAcini, fascicles }
}
