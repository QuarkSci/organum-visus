import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneCtx } from '@/contract'
import { mulberry32 } from '@/engine/organic'
import {
  LID_HALF_Z,
  LID_Y_MAX,
  LID_Y_MIN,
  TARSUS_Y_MAX,
  addMesh,
  closedTube,
  lidSpineX,
  sagittalLayer,
  xConjPost,
  xSkinIn,
  xSkinOut,
  xTarsusAnt,
  xTarsusPost,
  type Point3,
} from './geometry'

/**
 * Upper eyelid sagittal block (1 unit = 0.1 mm):
 * Shared wavy surfaces guarantee watertight zero-gap contacts across skin, dermis/stroma,
 * tarsal plate, and conjunctiva, while orbicularis fascicles, Meibomian glands, lash follicles,
 * Zeis/Moll glands, and vascular plexuses sit cleanly in their anatomical beds.
 */
export function buildLid(ctx: SceneCtx) {
  const rnd = mulberry32(414)

  // 1. Eyelid skin (thin keratinized stratified squamous epithelium + superficial dermis)
  addMesh(
    ctx,
    'palpebra-skin',
    sagittalLayer({
      yMin: LID_Y_MIN,
      yMax: LID_Y_MAX,
      halfZ: LID_HALF_Z,
      leftX: xSkinOut,
      rightX: xSkinIn,
      segY: 30,
      segZ: 14,
      bevel: 0.35,
    }),
  )

  // 2. Eyelid loose connective tissue & pre-tarsal stroma (palpebra)
  addMesh(
    ctx,
    'palpebra',
    sagittalLayer({
      yMin: LID_Y_MIN,
      yMax: LID_Y_MAX,
      halfZ: LID_HALF_Z,
      leftX: xSkinIn,
      rightX: xTarsusAnt,
      segY: 30,
      segZ: 14,
      bevel: 0.2,
    }),
  )

  // 3. Tarsal plate (dense fibrous connective tissue, ~8.2 mm tall × 1.1 mm thick)
  addMesh(
    ctx,
    'tarsus',
    sagittalLayer({
      yMin: LID_Y_MIN + 1,
      yMax: TARSUS_Y_MAX,
      halfZ: LID_HALF_Z - 0.1,
      leftX: xTarsusAnt,
      rightX: xTarsusPost,
      segY: 28,
      segZ: 14,
      bevel: 0.2,
    }),
  )

  // 4. Palpebral conjunctiva + superior conjunctival fornix fold
  addMesh(
    ctx,
    'conjunctiva',
    sagittalLayer({
      yMin: LID_Y_MIN,
      yMax: TARSUS_Y_MAX + 6,
      halfZ: LID_HALF_Z,
      leftX: xTarsusPost,
      rightX: xConjPost,
      segY: 30,
      segZ: 14,
      bevel: 0.2,
    }),
  )
  // Superior conjunctival fornix arch (curving posteriorly toward the bulbar side)
  const fornixGeo = sagittalLayer({
    yMin: TARSUS_Y_MAX + 4,
    yMax: LID_Y_MAX + 3,
    halfZ: LID_HALF_Z,
    leftX: (y, z) => {
      const u = (y - (TARSUS_Y_MAX + 4)) / (LID_Y_MAX + 3 - (TARSUS_Y_MAX + 4))
      return xTarsusPost(TARSUS_Y_MAX + 4, z) + 12 * Math.sin(u * Math.PI * 0.65)
    },
    rightX: (y, z) => {
      const u = (y - (TARSUS_Y_MAX + 4)) / (LID_Y_MAX + 3 - (TARSUS_Y_MAX + 4))
      return xConjPost(TARSUS_Y_MAX + 4, z) + 12 * Math.sin(u * Math.PI * 0.65)
    },
    segY: 12,
    segZ: 12,
    bevel: 0.2,
  })
  addMesh(ctx, 'conjunctiva', fornixGeo)

  // 5. Levator palpebrae superioris muscle + aponeurosis attaching to superior tarsal border
  const levatorGeo = sagittalLayer({
    yMin: TARSUS_Y_MAX - 1,
    yMax: LID_Y_MAX + 18,
    halfZ: LID_HALF_Z - 0.8,
    leftX: (y, z) => {
      const u = (y - (TARSUS_Y_MAX - 1)) / (LID_Y_MAX + 19 - TARSUS_Y_MAX)
      return xTarsusAnt(TARSUS_Y_MAX, z) - 4.5 * u + 1.2 * Math.sin(u * Math.PI)
    },
    rightX: (y, z) => {
      const u = (y - (TARSUS_Y_MAX - 1)) / (LID_Y_MAX + 19 - TARSUS_Y_MAX)
      return xTarsusPost(TARSUS_Y_MAX, z) - 2.5 * u + 2.2 * Math.sin(u * Math.PI)
    },
    segY: 16,
    segZ: 12,
    bevel: 0.3,
  })
  addMesh(ctx, 'm-levator', levatorGeo)

  // Longitudinal levator tendon/muscle fiber relief (noCap)
  const levFibers: THREE.BufferGeometry[] = []
  for (let i = 0; i < 6; i++) {
    const z = -11 + i * 4.4
    const pts: Point3[] = [
      [xTarsusAnt(TARSUS_Y_MAX, z) + 3.5, TARSUS_Y_MAX + 1, z],
      [xTarsusAnt(TARSUS_Y_MAX, z) + 2.2, TARSUS_Y_MAX + 12, z],
      [xTarsusAnt(TARSUS_Y_MAX, z) + 0.5, LID_Y_MAX + 16, z],
    ]
    levFibers.push(closedTube(pts, 0.35, 10, 5))
  }
  const levMerged = mergeGeometries(levFibers, false)
  levFibers.forEach((g) => g.dispose())
  if (levMerged) addMesh(ctx, 'm-levator', levMerged, { noCap: true })

  // 6. Orbicularis oculi skeletal muscle fascicles running horizontally (along Z) inside palpebra
  // Instanced watertight rounded-hex prisms with ±15% organic jitter; ends sit slightly proud on the sagittal cut face.
  const fascicleGeo = new THREE.CylinderGeometry(1, 0.94, LID_HALF_Z * 2 + 0.45, 8)
  fascicleGeo.rotateX(Math.PI / 2)
  const fascicleMats: THREE.Matrix4[] = []
  const m4 = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()

  for (let row = 0; row < 16; row++) {
    const y = 38 - row * 5.0
    const xBase = (xSkinIn(y, 0) + xTarsusAnt(y, 0)) * 0.5 - 1.6
    // 2–3 staggered fascicles per row across the anterior-posterior depth of orbicularis
    const cols = row >= 13 ? 2 : 3
    for (let c = 0; c < cols; c++) {
      const fx = xBase + (c - (cols - 1) * 0.5) * 3.1 + (rnd() - 0.5) * 0.8
      const fy = y + (rnd() - 0.5) * 1.2
      const sx = 1.45 * (0.85 + rnd() * 0.3)
      const sy = 1.75 * (0.85 + rnd() * 0.3)
      q.setFromEuler(e.set(0, 0, (rnd() - 0.5) * 0.35))
      m4.compose(new THREE.Vector3(fx, fy, 0), q, new THREE.Vector3(sx, sy, 1))
      fascicleMats.push(m4.clone())
    }
  }
  const orbMesh = new THREE.InstancedMesh(fascicleGeo, ctx.material('m-orbicularis'), fascicleMats.length)
  fascicleMats.forEach((mat, i) => orbMesh.setMatrixAt(i, mat))
  orbMesh.instanceMatrix.needsUpdate = true
  orbMesh.userData.sid = 'm-orbicularis'
  ctx.root.add(orbMesh)

  // 7. Meibomian (tarsal) glands: 3 vertical central excretory ducts + clustered grape-like holocrine acini inside tarsus
  // Placed at z = -10.5, 0 (sliced directly by the default Z=0 H&E section), and +14.6 (exposed on the front sagittal face).
  const meibDucts: THREE.BufferGeometry[] = []
  const aciniMats: THREE.Matrix4[] = []
  const glandZs = [-10.5, 0, 14.6]

  for (const gz of glandZs) {
    const midX = (y: number) => (xTarsusAnt(y, gz) + xTarsusPost(y, gz)) * 0.5
    // Central excretory duct opening at the posterior lid margin (y = LID_Y_MIN + 0.5)
    const ductPts: Point3[] = []
    for (let k = 0; k <= 8; k++) {
      const y = LID_Y_MIN + 0.5 + (k / 8) * (TARSUS_Y_MAX - 5 - LID_Y_MIN)
      ductPts.push([midX(y), y, gz])
    }
    meibDucts.push(closedTube(ductPts, (t) => 0.72 * (1 - 0.25 * t), 16, 7))

    // Branched alveolar acini along both anterior & posterior aspects of the duct
    for (let row = 0; row < 11; row++) {
      const y = LID_Y_MIN + 7 + row * 6.4
      const cx = midX(y)
      for (const side of [-1, 1]) {
        const ax = cx + side * (2.3 + rnd() * 0.7)
        const ay = y + (rnd() - 0.5) * 1.4
        const az = gz + (rnd() - 0.5) * 1.3
        const sx = 2.0 * (0.85 + rnd() * 0.3)
        const sy = 1.65 * (0.85 + rnd() * 0.3)
        const sz = 1.85 * (0.85 + rnd() * 0.3)
        q.setFromEuler(e.set((rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.4, side * 0.35))
        m4.compose(new THREE.Vector3(ax, ay, az), q, new THREE.Vector3(sx, sy, sz))
        aciniMats.push(m4.clone())
      }
    }
  }
  const ductMerged = mergeGeometries(meibDucts, false)
  meibDucts.forEach((g) => g.dispose())
  if (ductMerged) addMesh(ctx, 'meibomian', ductMerged)

  const acinusGeo = new THREE.SphereGeometry(1, 10, 7)
  const meibMesh = new THREE.InstancedMesh(acinusGeo, ctx.material('meibomian'), aciniMats.length)
  aciniMats.forEach((mat, i) => meibMesh.setMatrixAt(i, mat))
  meibMesh.instanceMatrix.needsUpdate = true
  meibMesh.userData.sid = 'meibomian'
  ctx.root.add(meibMesh)

  // 8. Eyelashes (cilia) with embedded hair follicles & dermal papilla bulbs + Zeis & Moll glands
  const follicleGeos: THREE.BufferGeometry[] = []
  const shaftGeos: THREE.BufferGeometry[] = []
  const lashZs = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]

  for (let i = 0; i < lashZs.length; i++) {
    const lz = lashZs[i]
    const yBulb = LID_Y_MIN + 12 + (i % 2) * 2.2
    const xBulb = xSkinIn(yBulb, lz) + 3.2
    const yExit = LID_Y_MIN + 0.8
    const xExit = xSkinOut(yExit, lz) + 1.2

    // Embedded watertight hair follicle + bulb (participates in H&E section caps)
    follicleGeos.push(
      closedTube(
        [
          [xBulb, yBulb, lz],
          [(xBulb + xExit) * 0.5 - 0.8, (yBulb + yExit) * 0.5, lz],
          [xExit, yExit, lz],
        ],
        (t) => (t < 0.25 ? 1.15 : 0.72),
        10,
        7,
      ),
    )

    // External curving eyelash shaft (noCap)
    const bend = Math.sin(i * 1.5) * 1.1
    shaftGeos.push(
      closedTube(
        [
          [xExit, yExit, lz],
          [xExit - 4.5, yExit - 5.2, lz + 0.2],
          [xExit - 11.5, yExit - 9.8 + bend, lz + 0.4],
          [xExit - 20.0, yExit - 11.2 + bend, lz + 0.6],
        ],
        (t) => 0.44 * (1 - 0.72 * t),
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

  // Zeis sebaceous glands (holocrine acini opening into eyelash follicles)
  const zeisMats: THREE.Matrix4[] = []
  const zeisDucts: THREE.BufferGeometry[] = []
  for (const lz of [-7.5, 0, 14.6]) {
    const cx = xSkinIn(LID_Y_MIN + 9, lz) + 1.2
    const cy = LID_Y_MIN + 9.5
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      q.setFromEuler(e.set(0, 0, a))
      m4.compose(
        new THREE.Vector3(cx - 1.5 + Math.cos(a) * 1.6, cy + Math.sin(a) * 1.8, lz + (rnd() - 0.5) * 0.9),
        q,
        new THREE.Vector3(1.25 * (0.85 + rnd() * 0.3), 1.05 * (0.85 + rnd() * 0.3), 1.15),
      )
      zeisMats.push(m4.clone())
    }
    zeisDucts.push(
      closedTube(
        [
          [cx - 1.4, cy, lz],
          [cx + 0.6, cy - 1.8, lz],
          [cx + 2.0, cy - 3.2, lz],
        ],
        0.52,
        8,
        6,
      ),
    )
  }
  const zeisMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), ctx.material('zeis'), zeisMats.length)
  zeisMats.forEach((mat, i) => zeisMesh.setMatrixAt(i, mat))
  zeisMesh.instanceMatrix.needsUpdate = true
  zeisMesh.userData.sid = 'zeis'
  ctx.root.add(zeisMesh)
  const zDuctMerged = mergeGeometries(zeisDucts, false)
  zeisDucts.forEach((g) => g.dispose())
  if (zDuctMerged) addMesh(ctx, 'zeis', zDuctMerged)

  // Moll apocrine sweat glands (coiled watertight tubules near lash follicles)
  const mollGeos: THREE.BufferGeometry[] = []
  for (const lz of [-2.5, 0, 14.8]) {
    const cx = xTarsusAnt(LID_Y_MIN + 6, lz) - 3.6
    const cy = LID_Y_MIN + 6.5
    const coil: Point3[] = Array.from({ length: 28 }, (_, i) => {
      const t = i / 27
      const th = t * Math.PI * 6.5
      return [cx + 1.8 * Math.cos(th), cy + 3.0 * (t - 0.5) + 0.9 * Math.sin(th), lz + 0.95 * Math.sin(th)]
    })
    mollGeos.push(closedTube(coil, 0.54, 34, 6))
    mollGeos.push(
      closedTube(
        [
          coil[0],
          [cx - 2.2, cy - 2.4, lz],
          [cx - 4.4, cy - 3.5, lz],
        ],
        0.42,
        8,
        6,
      ),
    )
  }
  const mollMerged = mergeGeometries(mollGeos, false)
  mollGeos.forEach((g) => g.dispose())
  if (mollMerged) addMesh(ctx, 'moll', mollMerged)

  // 9. Eyelid vascular arcades: dermal plexus & subconjunctival capillary arcade (To'xtayev s. 414; stain = 'retinal-vessels')
  const vesselGeos: THREE.BufferGeometry[] = []
  // Marginal & peripheral arterial arcades running along Z in front of tarsus
  for (const vy of [LID_Y_MIN + 14, 16]) {
    const vx = xTarsusAnt(vy, 0) - 1.6
    const pts: Point3[] = Array.from({ length: 9 }, (_, i) => {
      const z = -LID_HALF_Z + 0.5 + (i / 8) * (LID_HALF_Z * 2 - 1)
      return [vx + Math.sin(i * 0.9) * 0.45, vy + Math.cos(i * 0.7) * 0.5, z]
    })
    vesselGeos.push(closedTube(pts, 0.65, 14, 6))
  }
  // Subconjunctival vertical capillaries on the front cut face (z = LID_HALF_Z - 0.15)
  for (const vy of [-30, -10, 10, 26]) {
    const cx = xTarsusPost(vy, LID_HALF_Z) + 0.6
    vesselGeos.push(
      closedTube(
        [
          [cx, vy - 5, LID_HALF_Z - 0.1],
          [cx + 0.4, vy, LID_HALF_Z - 0.1],
          [cx, vy + 5, LID_HALF_Z - 0.1],
        ],
        0.38,
        8,
        5,
      ),
    )
  }
  const vMerged = mergeGeometries(vesselGeos, false)
  vesselGeos.forEach((g) => g.dispose())
  if (vMerged) addMesh(ctx, 'palpebra', vMerged, { stain: 'retinal-vessels', noCap: true })

  // Keep reference to lidSpineX used in layout
  void lidSpineX
}
