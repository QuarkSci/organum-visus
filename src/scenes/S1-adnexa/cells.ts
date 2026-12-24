import * as THREE from 'three'
import type { SceneCtx } from '@/contract'
import { mulberry32, scatter2D } from '@/engine/organic'
import { LID_HALF_Z, LID_Y_MAX, LID_Y_MIN, TARSUS_Y_MAX, xConjPost, xSkinIn, xSkinOut, xTarsusAnt, xTarsusPost } from './geometry'
import type { LacrimalAcinusCell } from './lacrimal'
import type { LidAnatomy } from './lid'

const CUT_Z = 0.65

type CellSpot = { x: number; y: number; z: number; yaw: number }

function placeCellNuclei(ctx: SceneCtx, sid: string, geo: THREE.BufferGeometry, spots: CellSpot[], scale: [number, number, number], seed: number, stain = 'keratocyte') {
  if (spots.length === 0) return
  const mesh = new THREE.InstancedMesh(geo, ctx.material(stain), spots.length)
  const rnd = mulberry32(seed)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()
  const jitter = () => 0.85 + rnd() * 0.3 // ±15% organic jitter

  for (let i = 0; i < spots.length; i++) {
    const s = spots[i]
    q.setFromEuler(e.set((rnd() - 0.5) * 0.2, s.yaw, (rnd() - 0.5) * 0.2))
    m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(scale[0] * jitter(), scale[1] * jitter(), scale[2] * jitter()))
    mesh.setMatrixAt(i, m)
  }
  mesh.instanceMatrix.needsUpdate = true
  mesh.userData.sid = sid
  mesh.userData.stain = stain
  mesh.userData.cellLayer = true
  ctx.root.add(mesh)
}

/**
 * Cell-level inspection layers (`userData.cellLayer = true`) placed BOTH on the front sagittal face
 * (`z ≈ +15.5`) AND around the default `z = 0` section plane:
 * - Continuous basal/spinous nuclear rows in epidermis and palpebral conjunctiva.
 * - Subsarcolemmal nuclei hugging the orbicularis fascicle rims.
 * - Flattened fibroblasts inside tarsal plate.
 * - Holocrine sebocyte nuclei strictly INSIDE each Meibomian acinus.
 * - Basal serous nuclei strictly INSIDE each lacrimal acinar cell.
 */
export function buildAdnexaCells(ctx: SceneCtx, lid: LidAnatomy, lacCells: LacrimalAcinusCell[]) {
  const rnd = mulberry32(1010)
  const nucGeo = new THREE.SphereGeometry(1, 5, 4)
  const zBands = [0, LID_HALF_Z + 0.08]

  // 1. Epidermal keratinocytes: continuous basal + spinous rows along palpebra-skin
  const skinSpots: CellSpot[] = []
  for (const zb of zBands) {
    for (let y = LID_Y_MIN + 2.5; y <= LID_Y_MAX - 2; y += 1.65) {
      const zj = zb === 0 ? (rnd() - 0.5) * 1.4 : zb
      const xIn = xSkinIn(y, zj)
      const xOut = xSkinOut(y, zj)
      // Basal row near dermal-epidermal junction
      skinSpots.push({ x: xIn - 0.75 + (rnd() - 0.5) * 0.25, y: y + (rnd() - 0.5) * 0.3, z: zj, yaw: rnd() * Math.PI })
      // Spinous row mid-epidermis
      if (Math.abs(xIn - xOut) > 2.2) {
        skinSpots.push({ x: (xIn + xOut) * 0.5 + (rnd() - 0.5) * 0.3, y: y + 0.7 + (rnd() - 0.5) * 0.3, z: zj, yaw: rnd() * Math.PI })
      }
    }
  }
  placeCellNuclei(ctx, 'palpebra-skin', nucGeo, skinSpots, [0.36, 0.56, 0.44], 1012)

  // 2. Palpebral conjunctiva: continuous stratified epithelial + goblet nuclear rows
  const conjSpots: CellSpot[] = []
  for (const zb of zBands) {
    for (let y = LID_Y_MIN + 2.5; y <= TARSUS_Y_MAX + 4; y += 1.6) {
      const zj = zb === 0 ? (rnd() - 0.5) * 1.4 : zb
      const xL = xTarsusPost(y, zj)
      const xR = xConjPost(y, zj)
      conjSpots.push({ x: xL + 0.7 + (rnd() - 0.5) * 0.2, y: y + (rnd() - 0.5) * 0.3, z: zj, yaw: rnd() * Math.PI })
      conjSpots.push({ x: xR - 0.7 + (rnd() - 0.5) * 0.2, y: y + 0.6 + (rnd() - 0.5) * 0.3, z: zj, yaw: rnd() * Math.PI })
    }
  }
  placeCellNuclei(ctx, 'conjunctiva', nucGeo, conjSpots, [0.34, 0.54, 0.42], 1020)

  // 3. Orbicularis oculi subsarcolemmal peripheral nuclei hugging each muscle fascicle rim
  const orbSpots: CellSpot[] = []
  for (const f of lid.fascicles) {
    for (const zb of [0, LID_HALF_Z + 0.22]) {
      const nNuc = 2
      for (let k = 0; k < nNuc; k++) {
        const a = rnd() * Math.PI * 2
        const nx = f.x + Math.cos(a) * f.rx * 0.82
        const ny = f.y + Math.sin(a) * f.ry * 0.82
        orbSpots.push({ x: nx, y: ny, z: zb === 0 ? (rnd() - 0.5) * 1.6 : zb, yaw: a })
      }
    }
  }
  placeCellNuclei(ctx, 'm-orbicularis', nucGeo, orbSpots, [0.28, 0.42, 0.75], 1014)

  // 4. Tarsal plate flattened dense-CT fibroblasts (at both z = 0 and front sagittal face)
  const tarsusSpots: CellSpot[] = []
  for (const zb of zBands) {
    for (const [py, fx] of scatter2D({ w: 76, d: 8.5, minDist: 2.8, seed: zb === 0 ? 1015 : 1016 })) {
      const y = py - 6
      if (y < LID_Y_MIN + 4 || y > TARSUS_Y_MAX - 2) continue
      const zj = zb === 0 ? (rnd() - 0.5) * 1.6 : zb
      const f = (fx + 4.25) / 8.5
      const x = xTarsusAnt(y, zj) * (1 - f) + xTarsusPost(y, zj) * f
      tarsusSpots.push({ x, y, z: zj, yaw: rnd() * Math.PI })
    }
  }
  placeCellNuclei(ctx, 'tarsus', nucGeo, tarsusSpots, [0.22, 0.86, 0.4], 1016, 'scleral-fibroblast')

  // 5. Holocrine sebocyte nuclei strictly INSIDE each Meibomian acinus (for z = 0 and front z = 14.8 glands)
  const meibSpots: CellSpot[] = []
  for (const ac of lid.meibAcini) {
    if (ac.z < -3) continue // keep budget lean: cover z = 0 cut plane and front sagittal face
    for (let k = 0; k < 2; k++) {
      const a = rnd() * Math.PI * 2
      const rad = 0.25 + rnd() * 0.35
      meibSpots.push({
        x: ac.x + Math.cos(a) * ac.rx * rad,
        y: ac.y + Math.sin(a) * ac.ry * rad,
        z: ac.z > 10 ? Math.min(LID_HALF_Z + 0.55, ac.z + ac.rz * 0.45) : ac.z + (rnd() - 0.5) * ac.rz * 0.5,
        yaw: a,
      })
    }
  }
  placeCellNuclei(ctx, 'meibomian', nucGeo, meibSpots, [0.36, 0.36, 0.36], 1018)

  // 6. Lacrimal gland basal serous nuclei strictly INSIDE the basal third of each serous acinar cell
  const lacSpots: CellSpot[] = lacCells.map((c) => ({
    x: c.x,
    y: c.y,
    // The default cut runs through the middle of the scene bounds (z ≈ 0.67), not through 0. Serous cells that it
    // crosses keep their nucleus on it; 2.3 r is still inside the cell body.
    z: Math.abs(c.z - CUT_Z) < c.r * 2.3 ? CUT_Z : c.z + 0.15,
    yaw: c.angle,
  }))
  placeCellNuclei(ctx, 'glandula-lacrimalis', nucGeo, lacSpots, [0.46, 0.46, 0.46], 1022)
}
