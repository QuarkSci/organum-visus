import type * as THREE_NS from 'three'
import type { SceneCtx, SceneModule } from '@/contract'
import { cellHexPrism, organicSlab, sumSurfaces, wavy, type SurfaceFn } from '@/engine/organic'
import {
  BLOCK_D,
  BLOCK_W,
  EXPLODE_MAP,
  LAYERS,
  LAYER_BY_SID,
  TOTAL_H,
  Y_TOP,
  mulberry32,
} from './layout'
import {
  buildLightDirectionIndicator,
  buildRetinaAnimations,
  disposeRetinaAnimations,
  retinaAnimations,
  updateRetinaAnimations,
} from './animations'

interface InstanceSpec {
  pos: [number, number, number]
  scale?: [number, number, number]
  rot?: [number, number, number]
}

function createGroup(ctx: SceneCtx, sid: string, cellLayer = false): THREE_NS.Group {
  const g = new ctx.THREE.Group()
  g.userData.sid = sid
  if (cellLayer) g.userData.cellLayer = true
  ctx.root.add(g)
  return g
}

function addInstanced(
  ctx: SceneCtx,
  parent: THREE_NS.Object3D,
  sid: string,
  geometry: THREE_NS.BufferGeometry,
  items: InstanceSpec[],
  opts?: { opacity?: number; noCap?: boolean; cellLayer?: boolean },
): THREE_NS.InstancedMesh {
  const { THREE } = ctx
  const mat = ctx.material(sid, opts?.opacity !== undefined && opts.opacity < 1 ? { opacity: opts.opacity } : undefined)
  const im = new THREE.InstancedMesh(geometry, mat, items.length)
  im.userData.sid = sid
  if (opts?.noCap) im.userData.noCap = true
  if (opts?.cellLayer) im.userData.cellLayer = true

  const dummy = new THREE.Object3D()
  for (let i = 0; i < items.length; i++) {
    const { pos, scale = [1, 1, 1], rot = [0, 0, 0] } = items[i]
    dummy.position.set(pos[0], pos[1], pos[2])
    dummy.rotation.set(rot[0], rot[1], rot[2])
    dummy.scale.set(scale[0], scale[1], scale[2])
    dummy.updateMatrix()
    im.setMatrixAt(i, dummy.matrix)
  }
  im.instanceMatrix.needsUpdate = true
  parent.add(im)
  return im
}

/**
 * 1) Organic watertight layer slabs (r01-rpe … r10-ilm) + Bruch's membrane using shared wavy boundaries
 *    (AI.md 10.1.1 — zero flat boxes, interlocking undulating interfaces, watertight for Caps & H&E slide).
 */
const SLAB_W = BLOCK_W - 6
const SLAB_D = BLOCK_D - 10
const SLAB_X = -1
const SLAB_Z = -3

// Shared undulating boundary surfaces between the 10 retinal layers (11 interfaces: top of r01 .. bottom of r10).
const BOUNDARY_SURFACES: SurfaceFn[] = (() => {
  const out: SurfaceFn[] = []
  for (let i = 0; i <= LAYERS.length; i++) {
    const baseY = i === 0 ? Y_TOP : LAYERS[i - 1].yBot
    const adjH = i === 0 ? LAYERS[0].h : i === LAYERS.length ? LAYERS[LAYERS.length - 1].h : Math.min(LAYERS[i - 1].h, LAYERS[i].h)
    // Gentle 4–6% organic wave (kept modest on 2.2 µm OLM/ILM so thin membranes stay uniform).
    const amp = Math.min(2.4, Math.max(0.45, adjH * 0.08))
    out.push(sumSurfaces(baseY, wavy(amp, 0.016, 40 + i * 13)))
  }
  return out
})()

const BRUCH_TOP = sumSurfaces(Y_TOP + 2.6, wavy(0.45, 0.016, 40))

function buildLayerSlabs(ctx: SceneCtx, groups: Record<string, THREE_NS.Group>) {
  const { THREE } = ctx

  // Subtle posterior frame pickable as `retina` (overall 10-layer retina structure)
  const retinaGroup = createGroup(ctx, 'retina')
  const backFrame = new THREE.Mesh(
    organicSlab({ w: BLOCK_W + 2, d: 3.5, top: Y_TOP + 1, bottom: Y_TOP - TOTAL_H - 1, bevel: 0.9, seg: 8 }),
    ctx.material('retina', { opacity: 0.28 }),
  )
  backFrame.userData.sid = 'retina'
  backFrame.userData.noCap = true
  backFrame.position.set(0, 0, -BLOCK_D / 2 - 2.4)
  retinaGroup.add(backFrame)

  // Thin Bruch's membrane cap above RPE (basal lamina complex, To'xtayev p. 399, 408)
  const bruchMesh = new THREE.Mesh(
    organicSlab({ w: SLAB_W, d: SLAB_D, top: BRUCH_TOP, bottom: BOUNDARY_SURFACES[0], bevel: 0.45, seg: 20 }),
    ctx.material('bruch'),
  )
  bruchMesh.userData.sid = 'bruch'
  bruchMesh.position.set(SLAB_X, 0, SLAB_Z)
  groups['r01-rpe'].add(bruchMesh)

  const LAYER_OPACITY: Partial<Record<string, number>> = {
    'r01-rpe': 0.48,
    'r02-photoreceptor-layer': 0.28,
    'r03-olm': 0.94,
    'r04-onl': 0.42,
    'r05-opl': 0.34,
    'r06-inl': 0.4,
    'r07-ipl': 0.32,
    'r08-gcl': 0.34,
    'r09-nfl': 0.36,
    'r10-ilm': 0.92,
  }

  for (let i = 0; i < LAYERS.length; i++) {
    const l = LAYERS[i]
    const op = LAYER_OPACITY[l.sid] ?? 0.38
    const bevel = l.h < 4 ? 0.35 : Math.min(2.2, l.h * 0.12)
    const geo = organicSlab({
      w: SLAB_W,
      d: SLAB_D,
      top: BOUNDARY_SURFACES[i],
      bottom: BOUNDARY_SURFACES[i + 1],
      bevel,
      seg: 20,
    })
    const slab = new THREE.Mesh(geo, ctx.material(l.sid, op < 1 ? { opacity: op } : undefined))
    slab.userData.sid = l.sid
    slab.position.set(SLAB_X, 0, SLAB_Z)
    groups[l.sid].add(slab)
  }
}

/**
 * 2) RPE monolayer (`rpe-cell`): hexagonal pavement cells (~16 µm wide × 12 µm tall)
 *    with apical microvilli sheaths extending down around photoreceptor outer segments (To'xtayev pp. 408–410).
 */
function buildRpeCells(ctx: SceneCtx, parent: THREE_NS.Group) {
  const { THREE } = ctx
  const rpe = LAYER_BY_SID['r01-rpe']
  const pr = LAYER_BY_SID['r02-photoreceptor-layer']
  const rnd = mulberry32(101)

  const hexCells: InstanceSpec[] = []
  const microvilli: InstanceSpec[] = []

  const dx = 17.5
  const dz = 15.2
  for (let rz = 0, z = -BLOCK_D / 2 + 10; z <= BLOCK_D / 2 - 8; z += dz, rz++) {
    const xOffset = (rz % 2) * (dx * 0.5)
    for (let x = -BLOCK_W / 2 + 11 + xOffset; x <= BLOCK_W / 2 - 10; x += dx) {
      hexCells.push({
        pos: [x, rpe.yMid + 0.6, z],
        scale: [1, 1, 1],
        rot: [0, Math.PI / 6, 0],
      })
      // 4 apical microvilli processes dipping into the outer photoreceptor segment zone
      for (let m = 0; m < 4; m++) {
        const ang = (m / 4) * Math.PI * 2 + rnd() * 0.5
        const rad = 3.6 + rnd() * 2.4
        const mvLen = 11 + rnd() * 6
        microvilli.push({
          pos: [x + Math.cos(ang) * rad, pr.yTop - mvLen * 0.45, z + Math.sin(ang) * rad],
          scale: [0.65, mvLen, 0.65],
        })
      }
    }
  }

  const rpeHex = cellHexPrism({ radius: 8.3, height: rpe.h - 1.2 })
  addInstanced(ctx, parent, 'rpe-cell', rpeHex.body, hexCells)
  addInstanced(ctx, parent, 'rpe-cell', new THREE.CylinderGeometry(0.45, 0.18, 1, 5), microvilli, { noCap: true })
  rpeHex.nucleus.dispose()
}

/**
 * 3) Photoreceptors (`rod` and `cone`) + packed ONL nuclei (`r04-onl`).
 *    Parafoveal ratio ~4.5 rods : 1 cone. Rods have cylindrical outer segments, slender inner segments,
 *    compact dark nuclei deeper in ONL, and small spherules in OPL. Cones have conical outer segments,
 *    plump ellipsoid inner segments, larger nuclei near OLM (To'xtayev p. 404), and wide pedicles in OPL.
 */
function buildPhotoreceptorsAndOnl(
  ctx: SceneCtx,
  rodGroup: THREE_NS.Group,
  coneGroup: THREE_NS.Group,
  onlGroup: THREE_NS.Group,
) {
  const { THREE } = ctx
  const pr = LAYER_BY_SID['r02-photoreceptor-layer']
  const onl = LAYER_BY_SID['r04-onl']
  const opl = LAYER_BY_SID['r05-opl']
  const rnd = mulberry32(202)

  const rodSegs: InstanceSpec[] = []
  const rodSomas: InstanceSpec[] = []
  const rodAxons: InstanceSpec[] = []

  const coneOuter: InstanceSpec[] = []
  const coneInner: InstanceSpec[] = []
  const coneSomas: InstanceSpec[] = []
  const conePedicles: InstanceSpec[] = []

  const onlPackedNuclei: InstanceSpec[] = []

  // Populate photoreceptor lattice across the block (denser near front cut face & mid-cut plane z=0)
  const gridX = 11.5
  const gridZ = 12.0
  let cellCounter = 0
  for (let gz = 0, z0 = -BLOCK_D / 2 + 8; z0 <= BLOCK_D / 2 - 5; z0 += gridZ, gz++) {
    for (let gx = 0, x0 = -BLOCK_W / 2 + 9 + (gz % 2) * 5.6; x0 <= BLOCK_W / 2 - 8; x0 += gridX, gx++) {
      cellCounter++
      const x = x0 + (rnd() - 0.5) * 3.2
      const z = z0 + (rnd() - 0.5) * 3.2
      const isCone = (gx + gz * 2) % 5 === 1 // ~20% cones, ~80% rods in parafovea

      if (isCone) {
        // Conical outer segment (shorter than rod OS) + wide ellipsoid inner segment
        coneOuter.push({
          pos: [x, pr.yTop - 16, z],
          scale: [1, 22, 1],
        })
        coneInner.push({
          pos: [x, pr.yBot + 16, z],
          scale: [2.7, 15.5, 2.7],
        })
        // Cone nucleus sits in the single row immediately beneath OLM (To'xtayev p. 404)
        const somaY = onl.yTop - 7.5 - rnd() * 4.5
        coneSomas.push({
          pos: [x, somaY, z],
          scale: [3.9, 4.4, 3.9],
        })
        // Stout cone axon & broad pyramidal pedicle in OPL
        const pedY = opl.yTop - 10 - rnd() * 3
        const axLen = somaY - pedY
        conePedicles.push({
          pos: [x, pedY, z],
          scale: [4.2, 5.2, 4.2],
        })
        coneInner.push({
          pos: [x, (somaY + pedY) / 2, z],
          scale: [0.85, axLen * 0.5, 0.85],
        })
      } else {
        // Rod cylindrical OS + IS spanning the 56 µm photoreceptor layer
        rodSegs.push({
          pos: [x, pr.yMid + 1, z],
          scale: [1.15, 53, 1.15],
        })
        // Rod nucleus stacked in 6 tiers through ONL
        const tier = cellCounter % 6
        const somaY = onl.yTop - 14 - tier * 8.2 + (rnd() - 0.5) * 2.5
        rodSomas.push({
          pos: [x, somaY, z],
          scale: [2.85, 3.25, 2.85],
        })
        const sphY = opl.yTop - 7 - (tier % 3) * 2.4
        rodAxons.push({
          pos: [x, (pr.yBot + sphY) / 2, z],
          scale: [0.42, pr.yBot - sphY, 0.42],
        })
        // Small round rod spherule in OPL
        rodSomas.push({
          pos: [x, sphY, z],
          scale: [1.65, 1.65, 1.65],
        })
      }
    }
  }

  // Extra packed ONL nuclei concentrated on the front/back exposed faces & z=0 cut plane
  // (low-poly icosahedra keep total scene triangles comfortably under 110k while preserving dense 3D & cap nuclei)
  const zPlanes = [-BLOCK_D / 2 + 6, 0, BLOCK_D / 2 - 4.5]
  for (const zp of zPlanes) {
    for (let row = 0; row < 7; row++) {
      const ny = onl.yTop - 5.5 - row * 8.6
      for (let nx = -BLOCK_W / 2 + 8 + (row % 2) * 4.6; nx <= BLOCK_W / 2 - 8; nx += 9.4) {
        onlPackedNuclei.push({
          pos: [nx + (rnd() - 0.5) * 2.2, ny + (rnd() - 0.5) * 1.8, zp + (rnd() - 0.5) * 2.2],
          scale: [2.85, 3.15, 2.85],
        })
      }
    }
  }

  addInstanced(ctx, rodGroup, 'rod', new THREE.CylinderGeometry(1, 1.12, 1, 6), rodSegs)
  addInstanced(ctx, rodGroup, 'rod', new THREE.IcosahedronGeometry(1, 0), rodSomas)
  addInstanced(ctx, rodGroup, 'rod', new THREE.CylinderGeometry(1, 1, 1, 5), rodAxons, { noCap: true })

  addInstanced(ctx, coneGroup, 'cone', new THREE.ConeGeometry(2.35, 1, 7), coneOuter)
  addInstanced(ctx, coneGroup, 'cone', new THREE.IcosahedronGeometry(1, 1), coneInner)
  addInstanced(ctx, coneGroup, 'cone', new THREE.IcosahedronGeometry(1, 1), coneSomas)
  addInstanced(ctx, coneGroup, 'cone', new THREE.ConeGeometry(1, 1, 6), conePedicles)

  addInstanced(ctx, onlGroup, 'r04-onl', new THREE.IcosahedronGeometry(1, 0), onlPackedNuclei, { cellLayer: true })
}

/**
 * 4) Inner nuclear layer neurons (`bipolar`, `horizontal`, `amacrine`) + packed INL matrix nuclei (`r06-inl`).
 *    - Horizontal cells sit in the outer zone of INL and spread laterally across OPL.
 *    - Bipolar cells occupy middle INL, linking OPL photoreceptor terminals vertically to IPL.
 *    - Amacrine cells sit at the inner border of INL AND include displaced amacrines in GCL (AI.md §7, To'xtayev p. 403),
 *      with stratified lateral processes in IPL.
 */
function buildInlInterneurons(
  ctx: SceneCtx,
  inlGroup: THREE_NS.Group,
  bipolarGroup: THREE_NS.Group,
  horizontalGroup: THREE_NS.Group,
  amacrineGroup: THREE_NS.Group,
) {
  const { THREE } = ctx
  const opl = LAYER_BY_SID['r05-opl']
  const inl = LAYER_BY_SID['r06-inl']
  const ipl = LAYER_BY_SID['r07-ipl']
  const gcl = LAYER_BY_SID['r08-gcl']
  const rnd = mulberry32(303)

  // Bipolar neurons (>= 90 instances)
  const bipSomas: InstanceSpec[] = []
  const bipStems: InstanceSpec[] = []
  for (let z = -BLOCK_D / 2 + 12; z <= BLOCK_D / 2 - 6; z += 22) {
    for (let x = -BLOCK_W / 2 + 12; x <= BLOCK_W / 2 - 12; x += 16) {
      const bx = x + (rnd() - 0.5) * 4
      const bz = z + (rnd() - 0.5) * 4
      const by = inl.yMid + (rnd() - 0.5) * 8
      bipSomas.push({
        pos: [bx, by, bz],
        scale: [3.4, 4.5, 3.4],
      })
      const topY = opl.yMid + 2
      const botY = ipl.yMid - 4 + (rnd() - 0.5) * 10
      bipStems.push({
        pos: [bx, (topY + botY) / 2, bz],
        scale: [0.75, topY - botY, 0.75],
      })
    }
  }
  addInstanced(ctx, bipolarGroup, 'bipolar', new THREE.IcosahedronGeometry(1, 1), bipSomas)
  addInstanced(ctx, bipolarGroup, 'bipolar', new THREE.CylinderGeometry(1, 1, 1, 5), bipStems, { noCap: true })

  // Horizontal neurons (>= 56 somas + lateral OPL neurites)
  const horSomas: InstanceSpec[] = []
  const horBranches: InstanceSpec[] = []
  for (let z = -BLOCK_D / 2 + 14; z <= BLOCK_D / 2 - 8; z += 24) {
    for (let x = -BLOCK_W / 2 + 16; x <= BLOCK_W / 2 - 16; x += 22) {
      const hx = x + (rnd() - 0.5) * 5
      const hz = z + (rnd() - 0.5) * 5
      const hy = inl.yTop - 6.5 - rnd() * 3
      horSomas.push({
        pos: [hx, hy, hz],
        scale: [4.3, 3.2, 4.1],
      })
      // Ascending trunk + broad horizontal dendritic arbor in OPL
      const arborY = opl.yMid - 1
      horBranches.push({
        pos: [hx, (hy + arborY) / 2, hz],
        scale: [0.8, arborY - hy, 0.8],
      })
      horBranches.push({
        pos: [hx, arborY, hz],
        scale: [0.75, 28 + rnd() * 10, 0.75],
        rot: [0, rnd() * 0.5, Math.PI / 2],
      })
    }
  }
  addInstanced(ctx, horizontalGroup, 'horizontal', new THREE.IcosahedronGeometry(1, 1), horSomas)
  addInstanced(ctx, horizontalGroup, 'horizontal', new THREE.CylinderGeometry(1, 1, 1, 5), horBranches, { noCap: true })

  // Amacrine neurons: inner INL row + displaced amacrines in GCL (>= 64 somas + stratified IPL lateral neurites)
  const amaSomas: InstanceSpec[] = []
  const amaBranches: InstanceSpec[] = []
  let amaIdx = 0
  for (let z = -BLOCK_D / 2 + 14; z <= BLOCK_D / 2 - 7; z += 24) {
    for (let x = -BLOCK_W / 2 + 15; x <= BLOCK_W / 2 - 15; x += 20) {
      amaIdx++
      const ax = x + (rnd() - 0.5) * 4
      const az = z + (rnd() - 0.5) * 4
      const displaced = amaIdx % 4 === 0
      const ay = displaced ? gcl.yTop - 8 - rnd() * 4 : inl.yBot + 6.5 + rnd() * 3.5
      amaSomas.push({
        pos: [ax, ay, az],
        scale: [3.8, 3.6, 3.8],
      })
      const stratY = ipl.yTop - 10 - (amaIdx % 3) * 11
      amaBranches.push({
        pos: [ax, (ay + stratY) / 2, az],
        scale: [0.75, Math.abs(ay - stratY), 0.75],
      })
      amaBranches.push({
        pos: [ax, stratY, az],
        scale: [0.7, 26 + rnd() * 12, 0.7],
        rot: [0, (rnd() - 0.5) * 0.7, Math.PI / 2],
      })
    }
  }
  addInstanced(ctx, amacrineGroup, 'amacrine', new THREE.IcosahedronGeometry(1, 1), amaSomas)
  addInstanced(ctx, amacrineGroup, 'amacrine', new THREE.CylinderGeometry(1, 1, 1, 5), amaBranches, { noCap: true })

  // Dense INL background nuclear band along cut & exposed planes (4 rows in parafovea)
  const inlNuclei: InstanceSpec[] = []
  for (const zp of [-BLOCK_D / 2 + 6, 0, BLOCK_D / 2 - 4.5]) {
    for (let row = 0; row < 4; row++) {
      const ny = inl.yTop - 5.5 - row * 9.2
      for (let nx = -BLOCK_W / 2 + 9 + (row % 2) * 5.0; nx <= BLOCK_W / 2 - 9; nx += 10.2) {
        inlNuclei.push({
          pos: [nx + (rnd() - 0.5) * 2.4, ny + (rnd() - 0.5) * 1.6, zp + (rnd() - 0.5) * 2.2],
          scale: [3.15, 3.45, 3.15],
        })
      }
    }
  }
  addInstanced(ctx, inlGroup, 'r06-inl', new THREE.IcosahedronGeometry(1, 0), inlNuclei, { cellLayer: true })
}

/**
 * 5) Ganglion cells (`ganglion` in `r08-gcl`) & Nerve Fiber Layer axons (`r09-nfl`).
 *    Parafoveal GCL has 2–4 rows of large multipolar neurons (~14–20 µm somas) whose unmyelinated axons
 *    turn parallel to the inner surface along +X toward the optic disc (To'xtayev pp. 403, 407–408).
 */
function buildGanglionAndNfl(
  ctx: SceneCtx,
  ganglionGroup: THREE_NS.Group,
  nflGroup: THREE_NS.Group,
) {
  const { THREE } = ctx
  const ipl = LAYER_BY_SID['r07-ipl']
  const gcl = LAYER_BY_SID['r08-gcl']
  const nfl = LAYER_BY_SID['r09-nfl']
  const rnd = mulberry32(404)

  const somas: InstanceSpec[] = []
  const dendrites: InstanceSpec[] = []
  const nflBundles: InstanceSpec[] = []

  for (let z = -BLOCK_D / 2 + 14; z <= BLOCK_D / 2 - 7; z += 22) {
    for (let tier = 0; tier < 2; tier++) {
      for (let x = -BLOCK_W / 2 + 16 + tier * 12; x <= BLOCK_W / 2 - 16; x += 24) {
        const gx = x + (rnd() - 0.5) * 5
        const gz = z + (rnd() - 0.5) * 4
        const gy = gcl.yTop - 13 - tier * 19 + (rnd() - 0.5) * 3
        const r = 6.2 + rnd() * 1.6
        somas.push({
          pos: [gx, gy, gz],
          scale: [r, r * 1.08, r],
        })
        // Two V-shaped primary dendrites ascending into IPL
        for (const tilt of [-0.36, 0.36]) {
          const dTop = ipl.yMid + (rnd() - 0.5) * 10
          const len = dTop - gy
          dendrites.push({
            pos: [gx + Math.sin(tilt) * len * 0.35, (gy + dTop) / 2, gz],
            scale: [0.95, len, 0.95],
            rot: [0, 0, -tilt],
          })
        }
        // Descending initial axon segment into NFL
        const axY = nfl.yMid + (tier - 0.5) * 6
        dendrites.push({
          pos: [gx + 2, (gy + axY) / 2, gz],
          scale: [0.85, gy - axY, 0.85],
          rot: [0, 0, 0.18],
        })
      }
    }
  }

  // Parallel nerve fiber bundles running along +X toward the optic disc across NFL (>= 55 bundles)
  for (let row = 0; row < 3; row++) {
    const fy = nfl.yTop - 5.5 - row * 7.2
    for (let fz = -BLOCK_D / 2 + 8 + (row % 2) * 3.5; fz <= BLOCK_D / 2 - 6; fz += 7.4) {
      nflBundles.push({
        pos: [0, fy + (rnd() - 0.5) * 1.2, fz],
        scale: [1.35, BLOCK_W - 8, 1.35],
        rot: [0, 0, Math.PI / 2],
      })
    }
  }

  addInstanced(ctx, ganglionGroup, 'ganglion', new THREE.IcosahedronGeometry(1, 1), somas)
  addInstanced(ctx, ganglionGroup, 'ganglion', new THREE.CylinderGeometry(0.7, 1.15, 1, 5), dendrites, { noCap: true })
  addInstanced(ctx, nflGroup, 'r09-nfl', new THREE.CylinderGeometry(1, 1, 1, 6), nflBundles)
}

/**
 * 6) Müller radial glial columns (`muller`) + OLM (`r03-olm`) and ILM (`r10-ilm`) endfeet.
 *    Each Müller cell spans radially from OLM (+24 µm) down to ILM (-160 µm), with an elongated nucleus
 *    at the bipolar level of INL and conical inner endfeet forming Babukhin's ILM (To'xtayev pp. 402–403, 408).
 */
function buildMullerGlia(ctx: SceneCtx, mullerGroup: THREE_NS.Group) {
  const { THREE } = ctx
  const olm = LAYER_BY_SID['r03-olm']
  const inl = LAYER_BY_SID['r06-inl']
  const ilm = LAYER_BY_SID['r10-ilm']
  const spanH = olm.yMid - ilm.yMid

  const trunks: InstanceSpec[] = []
  const nuclei: InstanceSpec[] = []
  const endfeet: InstanceSpec[] = []
  const outerCollar: InstanceSpec[] = []

  for (let z = -BLOCK_D / 2 + 10; z <= BLOCK_D / 2 - 5; z += 22) {
    for (let x = -BLOCK_W / 2 + 12; x <= BLOCK_W / 2 - 10; x += 24) {
      trunks.push({
        pos: [x, (olm.yMid + ilm.yMid) / 2, z],
        scale: [1.15, spanH, 1.15],
      })
      // Elongated polygonal Müller nucleus in middle INL
      nuclei.push({
        pos: [x, inl.yMid - 2, z],
        scale: [2.5, 5.2, 2.5],
      })
      // Conical vitreal endfoot expanding onto ILM (Babukhin's membrane)
      endfeet.push({
        pos: [x, ilm.yTop + 4.5, z],
        scale: [5.4, 9.5, 5.4],
        rot: [Math.PI, 0, 0],
      })
      // Apical adherens collar at OLM
      outerCollar.push({
        pos: [x, olm.yMid + 1.5, z],
        scale: [3.2, 4.2, 3.2],
      })
    }
  }

  addInstanced(ctx, mullerGroup, 'muller', new THREE.CylinderGeometry(0.85, 1.05, 1, 7), trunks)
  addInstanced(ctx, mullerGroup, 'muller', new THREE.SphereGeometry(1, 8, 6), nuclei)
  addInstanced(ctx, mullerGroup, 'muller', new THREE.ConeGeometry(1, 1, 7), endfeet)
  addInstanced(ctx, mullerGroup, 'muller', new THREE.ConeGeometry(1, 1, 6), outerCollar, { noCap: true })
}

/**
 * 7) Superficial & deep retinal blood vessels (`retinal-vessels`) in NFL/GCL and INL border,
 *    matching Yushkantseva fig. 131 (#11 — blood vessels in NFL/GCL with erythrocytes) and To'xtayev pp. 401, 408, 412.
 */
function buildRetinalVessels(ctx: SceneCtx, vesselGroup: THREE_NS.Group) {
  const { THREE } = ctx
  const nfl = LAYER_BY_SID['r09-nfl']
  const gcl = LAYER_BY_SID['r08-gcl']
  const inl = LAYER_BY_SID['r06-inl']

  // Two superficial arteriolar/venular vessels in NFL/GCL running roughly along Z (so Z-cuts and front face show lumen)
  // plus one branching capillary arcade and deep capillary in INL/OPL border.
  const vesselPaths: { pts: [number, number, number][]; r: number }[] = [
    {
      r: 7.5,
      pts: [
        [-64, nfl.yTop + 3, -BLOCK_D / 2 - 2],
        [-58, nfl.yTop + 4, -25],
        [-50, nfl.yTop + 3, 28],
        [-44, nfl.yTop + 2, BLOCK_D / 2 + 1],
      ],
    },
    {
      r: 5.8,
      pts: [
        [42, gcl.yBot + 5, -BLOCK_D / 2 - 2],
        [48, nfl.yTop + 5, -18],
        [54, nfl.yTop + 4, 30],
        [58, nfl.yTop + 4, BLOCK_D / 2 + 1],
      ],
    },
    {
      r: 3.4,
      pts: [
        [-52, nfl.yTop + 4, 4],
        [-12, gcl.yMid - 4, 10],
        [24, gcl.yMid + 4, 6],
        [52, nfl.yTop + 5, -2],
      ],
    },
    {
      r: 3.0,
      pts: [
        [-18, inl.yBot + 4, -BLOCK_D / 2 - 1],
        [-14, inl.yBot + 5, 0],
        [-10, inl.yBot + 4, BLOCK_D / 2 + 1],
      ],
    },
  ]

  for (const vp of vesselPaths) {
    const curve = new THREE.CatmullRomCurve3(vp.pts.map((p) => new THREE.Vector3(...p)))
    const tubeGeo = new THREE.TubeGeometry(curve, 24, vp.r, 12, false)
    const vessel = new THREE.Mesh(tubeGeo, ctx.material('retinal-vessels'))
    vessel.userData.sid = 'retinal-vessels'
    vesselGroup.add(vessel)

    // Closed end-caps so every vessel tube is watertight for stencil section caps & virtual H&E slide
    for (const endT of [0, 1]) {
      const pt = curve.getPointAt(endT)
      const capSphere = new THREE.Mesh(new THREE.SphereGeometry(vp.r * 0.98, 10, 8), ctx.material('retinal-vessels'))
      capSphere.position.copy(pt)
      capSphere.userData.sid = 'retinal-vessels'
      vesselGroup.add(capSphere)
    }
  }
}

const S2Retina: SceneModule = {
  id: 'S2-retina',
  title: {
    uz: "To'r parda: 10 qavat",
    la: 'Retina (pars optica retinae)',
    en: 'Retina: 10 layers',
  },
  scale: '1 birlik = 1 mkm',
  frame: {
    position: [400, 72, 575],
    target: [32, -8, 0],
  },
  zoomTo: {
    'r02-photoreceptor-layer': 'S3-photoreceptor',
    rod: 'S3-photoreceptor',
    cone: 'S3-photoreceptor',
    'r09-nfl': 'S2-fovea',
  },
  // Atlas-style 1–10 numbered layer brackets along the right front edge of the retinal block.
  layers: LAYERS.map((l, i) => ({
    sid: l.sid,
    a: [SLAB_X + SLAB_W / 2, BOUNDARY_SURFACES[i](SLAB_W / 2, SLAB_D / 2), SLAB_Z + SLAB_D / 2],
    b: [SLAB_X + SLAB_W / 2, BOUNDARY_SURFACES[i + 1](SLAB_W / 2, SLAB_D / 2), SLAB_Z + SLAB_D / 2],
  })),
  explode: EXPLODE_MAP,
  animations: retinaAnimations,

  build(ctx: SceneCtx) {
    // Direct children of ctx.root grouped by sid so Engine's explode offsets move each layer + its cells cleanly
    const layerGroups: Record<string, THREE_NS.Group> = {}
    for (const l of LAYERS) layerGroups[l.sid] = createGroup(ctx, l.sid)

    const rpeCellGroup = createGroup(ctx, 'rpe-cell', true)
    const rodGroup = createGroup(ctx, 'rod', true)
    const coneGroup = createGroup(ctx, 'cone', true)
    const bipolarGroup = createGroup(ctx, 'bipolar', true)
    const horizontalGroup = createGroup(ctx, 'horizontal', true)
    const amacrineGroup = createGroup(ctx, 'amacrine', true)
    const ganglionGroup = createGroup(ctx, 'ganglion', true)
    const mullerGroup = createGroup(ctx, 'muller', true)
    const vesselGroup = createGroup(ctx, 'retinal-vessels')

    buildLayerSlabs(ctx, layerGroups)
    buildRpeCells(ctx, rpeCellGroup)
    buildPhotoreceptorsAndOnl(ctx, rodGroup, coneGroup, layerGroups['r04-onl'])
    buildInlInterneurons(ctx, layerGroups['r06-inl'], bipolarGroup, horizontalGroup, amacrineGroup)
    buildGanglionAndNfl(ctx, ganglionGroup, layerGroups['r09-nfl'])
    buildMullerGlia(ctx, mullerGroup)
    buildRetinalVessels(ctx, vesselGroup)

    buildLightDirectionIndicator(ctx)
    buildRetinaAnimations(ctx)
  },

  update(dt: number) {
    updateRetinaAnimations(dt)
  },

  dispose() {
    disposeRetinaAnimations()
  },
}

export default S2Retina
