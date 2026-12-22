import * as THREE from 'three'
import type { SceneCtx } from '@/contract'
import { mulberry32, scatter2D } from '@/engine/organic'
import {
  LID_HALF_Z,
  LID_Y_MAX,
  LID_Y_MIN,
  TARSUS_Y_MAX,
  xConjPost,
  xSkinIn,
  xSkinOut,
  xTarsusAnt,
  xTarsusPost,
} from './geometry'

type CellSpot = { x: number; y: number; z: number; yaw: number }

function placeCellNuclei(
  ctx: SceneCtx,
  sid: string,
  geo: THREE.BufferGeometry,
  spots: CellSpot[],
  scale: [number, number, number],
  seed: number,
  stain = 'keratocyte',
) {
  if (spots.length === 0) return
  const mesh = new THREE.InstancedMesh(geo, ctx.material(stain), spots.length)
  const rnd = mulberry32(seed)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()
  const jitter = () => 0.85 + rnd() * 0.3 // ±15% organic jitter

  for (let i = 0; i < spots.length; i++) {
    const s = spots[i]
    q.setFromEuler(e.set((rnd() - 0.5) * 0.25, s.yaw, (rnd() - 0.5) * 0.25))
    m.compose(
      new THREE.Vector3(s.x, s.y, s.z),
      q,
      new THREE.Vector3(scale[0] * jitter(), scale[1] * jitter(), scale[2] * jitter()),
    )
    mesh.setMatrixAt(i, m)
  }
  mesh.instanceMatrix.needsUpdate = true
  mesh.userData.sid = sid
  mesh.userData.stain = stain
  mesh.userData.cellLayer = true
  ctx.root.add(mesh)
}

/**
 * Cell-level inspection window (`userData.cellLayer = true`) near the front sagittal face (z ∈ [6, 15.6])
 * using Poisson-disk sampling + ±15% scale jitter across all major eyelid & lacrimal cell types.
 */
export function buildAdnexaCells(ctx: SceneCtx) {
  const rnd = mulberry32(1010)
  const nucGeo = new THREE.SphereGeometry(1, 7, 5)
  const zFront = LID_HALF_Z - 0.08

  // 1. Epidermal keratinocytes (basal & spinous nuclei) on front sagittal face + interior window
  const skinSpots: CellSpot[] = []
  for (const [py, pz] of scatter2D({ w: 84, d: 10, minDist: 2.3, seed: 1011 })) {
    const y = py - 2
    const z = pz + 10.6
    if (y < LID_Y_MIN + 2 || y > LID_Y_MAX - 2) continue
    const zz = z > zFront - 1.2 ? LID_HALF_Z + 0.12 : z
    const x = xSkinOut(y, zz) * 0.42 + xSkinIn(y, zz) * 0.58
    skinSpots.push({ x, y, z: zz, yaw: rnd() * Math.PI * 2 })
  }
  placeCellNuclei(ctx, 'palpebra-skin', nucGeo, skinSpots, [0.45, 0.62, 0.52], 1012)

  // 2. Skeletal muscle subsarcolemmal nuclei around orbicularis oculi fascicles
  const orbSpots: CellSpot[] = []
  for (const [py, pz] of scatter2D({ w: 76, d: 10, minDist: 3.1, seed: 1013 })) {
    const y = py - 2
    const z = pz + 10.6
    if (y < LID_Y_MIN + 5 || y > LID_Y_MAX - 5) continue
    const zz = z > zFront - 1.2 ? LID_HALF_Z + 0.25 : z
    const x = xSkinIn(y, zz) * 0.55 + xTarsusAnt(y, zz) * 0.45 + (rnd() - 0.5) * 4.5
    orbSpots.push({ x, y, z: zz, yaw: rnd() * Math.PI })
  }
  placeCellNuclei(ctx, 'm-orbicularis', nucGeo, orbSpots, [0.36, 0.55, 0.95], 1014)

  // 3. Flattened dense-CT fibroblasts inside the tarsal plate
  const tarsusSpots: CellSpot[] = []
  for (const [py, pz] of scatter2D({ w: 76, d: 10, minDist: 2.9, seed: 1015 })) {
    const y = py - 6
    const z = pz + 10.6
    if (y < LID_Y_MIN + 3 || y > TARSUS_Y_MAX - 2) continue
    const zz = z > zFront - 1.2 ? LID_HALF_Z + 0.12 : z
    const f = 0.15 + rnd() * 0.7
    const x = xTarsusAnt(y, zz) * (1 - f) + xTarsusPost(y, zz) * f
    tarsusSpots.push({ x, y, z: zz, yaw: rnd() * Math.PI })
  }
  placeCellNuclei(ctx, 'tarsus', nucGeo, tarsusSpots, [0.26, 0.92, 0.48], 1016, 'scleral-fibroblast')

  // 4. Holocrine sebocyte nuclei along the anterior-most Meibomian gland acini (z ≈ 14.8)
  const meibSpots: CellSpot[] = []
  for (const [py, pxOff] of scatter2D({ w: 68, d: 6.5, minDist: 2.0, seed: 1017 })) {
    const y = py - 7
    if (y < LID_Y_MIN + 7 || y > TARSUS_Y_MAX - 5) continue
    const cx = (xTarsusAnt(y, 14.6) + xTarsusPost(y, 14.6)) * 0.5
    meibSpots.push({ x: cx + pxOff, y, z: 16.05 + (rnd() - 0.5) * 0.25, yaw: rnd() * Math.PI * 2 })
  }
  placeCellNuclei(ctx, 'meibomian', nucGeo, meibSpots, [0.48, 0.48, 0.48], 1018)

  // 5. Palpebral conjunctival epithelial & goblet cell nuclei
  const conjSpots: CellSpot[] = []
  for (const [py, pz] of scatter2D({ w: 78, d: 10, minDist: 2.1, seed: 1019 })) {
    const y = py - 4
    const z = pz + 10.6
    if (y < LID_Y_MIN + 2 || y > TARSUS_Y_MAX + 4) continue
    const zz = z > zFront - 1.2 ? LID_HALF_Z + 0.12 : z
    const x = xTarsusPost(y, zz) * 0.35 + xConjPost(y, zz) * 0.65
    conjSpots.push({ x, y, z: zz, yaw: rnd() * Math.PI * 2 })
  }
  placeCellNuclei(ctx, 'conjunctiva', nucGeo, conjSpots, [0.42, 0.58, 0.48], 1020)

  // 6. Lacrimal gland basal serous acinar nuclei (including enlarged cross-sectioned acinus at [66, 2, 10])
  const lacSpots: CellSpot[] = []
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    lacSpots.push({
      x: 66 + Math.cos(a) * 7.2,
      y: 2 + Math.sin(a) * 7.2,
      z: 10.2,
      yaw: a,
    })
  }
  for (const [px, py] of scatter2D({ w: 46, d: 30, minDist: 3.4, seed: 1021 })) {
    lacSpots.push({ x: 38 + px, y: 29 + py, z: 8.6 + (rnd() - 0.5) * 1.4, yaw: rnd() * Math.PI * 2 })
  }
  placeCellNuclei(ctx, 'glandula-lacrimalis', nucGeo, lacSpots, [0.65, 0.65, 0.65], 1022)
}
