import type * as THREE_NS from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneCtx, SceneModule } from '@/contract'
import {
  cellHexPrism,
  instanceCells,
  organicSlab,
  scatter2D,
  sumSurfaces,
  wavy,
  type SurfaceFn,
} from '@/engine/organic'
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

function createGroup(ctx: SceneCtx, sid: string, cellLayer = false): THREE_NS.Group {
  const g = new ctx.THREE.Group()
  g.userData.sid = sid
  if (cellLayer) g.userData.cellLayer = true
  ctx.root.add(g)
  return g
}

function normalizeForMerge(THREE: typeof THREE_NS, g: THREE_NS.BufferGeometry): THREE_NS.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g.clone()
  if (!out.attributes.normal) out.computeVertexNormals()
  if (!out.attributes.uv) {
    const count = out.attributes.position.count
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2))
  }
  return out
}

function mergeParts(THREE: typeof THREE_NS, parts: THREE_NS.BufferGeometry[]): THREE_NS.BufferGeometry {
  const norm = parts.map((p) => {
    const n = normalizeForMerge(THREE, p)
    p.dispose()
    return n
  })
  const merged = mergeGeometries(norm, false)
  for (const n of norm) n.dispose()
  if (!merged) throw new Error('S2-retina: mergeGeometries failed')
  merged.computeVertexNormals()
  return merged
}

/** Watertight, smooth-shaded 20-triangle icosahedron for dense nuclear layers (capped cleanly within <= 300k tris). */
function smoothNucleusGeo(THREE: typeof THREE_NS): THREE_NS.BufferGeometry {
  const raw = new THREE.IcosahedronGeometry(1, 0)
  // Delete flat normals & UVs before welding vertices so mergeVertices collapses all 12 shared corners cleanly.
  raw.deleteAttribute('normal')
  raw.deleteAttribute('uv')
  const welded = mergeVertices(raw, 1e-4)
  raw.dispose()
  welded.computeVertexNormals()
  return welded
}

/**
 * 1) Organic watertight layer slabs (r01-rpe … r10-ilm) + Bruch's membrane using shared wavy boundaries
 *    (AI.md 10.1.1 — zero flat boxes, interlocking undulating interfaces, watertight for Caps & H&E slide).
 */
const SLAB_W = BLOCK_W - 6
const SLAB_D = BLOCK_D - 10
const SLAB_X = -1
const SLAB_Z = -3

// High-density cellular window near the front face (z ≈ +67) and default mid-block Z-clip plane (z = 0),
// while the posterior half (z ∈ [-73, -11]) stays clean organic tissue surface (AI.md 10.1.2).
const WIN_W = SLAB_W - 8
const WIN_D = 76
const WIN_Z = 27 // covers z ∈ [-11, +65]

function toWindowPoints(pts: readonly [number, number][]): [number, number][] {
  return pts.map(([x, z]) => [x + SLAB_X, z + WIN_Z])
}

// Shared undulating boundary surfaces between the 10 retinal layers (11 interfaces: top of r01 .. bottom of r10).
const BOUNDARY_SURFACES: SurfaceFn[] = (() => {
  const out: SurfaceFn[] = []
  for (let i = 0; i <= LAYERS.length; i++) {
    const baseY = i === 0 ? Y_TOP : LAYERS[i - 1].yBot
    const adjH =
      i === 0
        ? LAYERS[0].h
        : i === LAYERS.length
          ? LAYERS[LAYERS.length - 1].h
          : Math.min(LAYERS[i - 1].h, LAYERS[i].h)
    // Gentle 4–8% organic wave (kept modest on 2.2 µm OLM/ILM so thin membranes stay uniform).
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
    organicSlab({ w: SLAB_W, d: SLAB_D, top: BRUCH_TOP, bottom: BOUNDARY_SURFACES[0], bevel: 0.45, seg: 16 }),
    ctx.material('bruch'),
  )
  bruchMesh.userData.sid = 'bruch'
  bruchMesh.position.set(SLAB_X, 0, SLAB_Z)
  groups['r01-rpe'].add(bruchMesh)

  const LAYER_OPACITY: Partial<Record<string, number>> = {
    'r01-rpe': 0.45,
    'r02-photoreceptor-layer': 0.24,
    'r03-olm': 0.94,
    'r04-onl': 0.34,
    'r05-opl': 0.3,
    'r06-inl': 0.32,
    'r07-ipl': 0.28,
    'r08-gcl': 0.26,
    'r09-nfl': 0.34,
    'r10-ilm': 0.92,
  }

  for (let i = 0; i < LAYERS.length; i++) {
    const l = LAYERS[i]
    const op = LAYER_OPACITY[l.sid] ?? 0.34
    const bevel = l.h < 4 ? 0.35 : Math.min(2.2, l.h * 0.12)
    const geo = organicSlab({
      w: SLAB_W,
      d: SLAB_D,
      top: BOUNDARY_SURFACES[i],
      bottom: BOUNDARY_SURFACES[i + 1],
      bevel,
      seg: 16,
    })
    const slab = new THREE.Mesh(geo, ctx.material(l.sid, op < 1 ? { opacity: op } : undefined))
    slab.userData.sid = l.sid
    slab.position.set(SLAB_X, 0, SLAB_Z)
    groups[l.sid].add(slab)
  }
}

/**
 * 2) RPE monolayer (`rpe-cell`): Poisson-disk hexagonal pavement cells (~15 µm wide × 12 µm tall)
 *    with apical microvilli sheaths extending down around photoreceptor outer segments (To'xtayev pp. 408–410).
 */
function buildRpeCells(ctx: SceneCtx, parent: THREE_NS.Group) {
  const { THREE } = ctx
  const rpe = LAYER_BY_SID['r01-rpe']
  const pr = LAYER_BY_SID['r02-photoreceptor-layer']
  const rnd = mulberry32(101)

  const pts = toWindowPoints(scatter2D({ w: WIN_W, d: WIN_D, minDist: 14.2, seed: 101, pad: 6.5 }))
  const rpeMat = ctx.material('rpe-cell')

  const rpeHex = cellHexPrism({ radius: 7.9, height: rpe.h - 1.2 })
  rpeHex.nucleus.dispose()

  // Apical microvilli tuft merged into a single instanced geometry per RPE cell
  const mvParts: THREE_NS.BufferGeometry[] = []
  for (let m = 0; m < 4; m++) {
    const ang = (m / 4) * Math.PI * 2 + 0.35
    const rad = 3.8 + (m % 2) * 1.4
    const mvLen = 12 + (m % 2) * 3.5
    const g = new THREE.CylinderGeometry(0.45, 0.18, mvLen, 5)
    g.translate(Math.cos(ang) * rad, pr.yTop - rpe.yMid - mvLen * 0.45, Math.sin(ang) * rad)
    mvParts.push(g)
  }
  const mvGeo = mergeParts(THREE, mvParts)

  const yOffsets = pts.map(() => (rnd() - 0.5) * 1.0)
  const hexMesh = instanceCells(rpeHex.body, rpeMat, pts, {
    sid: 'rpe-cell',
    cellLayer: false,
    y: (_x, _z, i) => rpe.yMid + 0.5 + yOffsets[i],
    jitter: 0.13,
    rotY: true,
    tilt: 0.04,
    seed: 102,
  })
  const mvMesh = instanceCells(mvGeo, rpeMat, pts, {
    sid: 'rpe-cell',
    cellLayer: false,
    noCap: true,
    y: (_x, _z, i) => rpe.yMid + 0.5 + yOffsets[i],
    jitter: 0.14,
    rotY: true,
    tilt: 0.06,
    seed: 102,
  })

  parent.add(hexMesh, mvMesh)
}

/**
 * 3) Photoreceptors (`rod` and `cone`) + atlas-style densely packed ONL nuclei (`r04-onl`, 8–10 rows thick).
 *    Parafoveal ratio ~4:1 rods:cones via Poisson-disk scattering inside the front/cut-face window.
 *    ONL nuclei are tightly packed touching dark hematoxylin spheres across 9 vertical tiers (atlas fig. 129).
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

  // Poisson-disk photoreceptor distribution inside the cellular window (~145 cells: ~80% rods, ~20% cones)
  const prPts = toWindowPoints(scatter2D({ w: WIN_W, d: WIN_D, minDist: 8.8, seed: 202, pad: 4.0 }))
  const rodPts: [number, number][] = []
  const conePts: [number, number][] = []
  for (const pt of prPts) {
    if (rnd() < 0.2) conePts.push(pt)
    else rodPts.push(pt)
  }

  // Rod outer+inner segment (cylindrical, spanning r02) + thin axon + OPL spherule
  const rodMat = ctx.material('rod')
  const rodSegGeo = new THREE.CylinderGeometry(1.12, 1.24, 52, 6)
  const rodAxonParts: THREE_NS.BufferGeometry[] = []
  const axonLen = pr.yBot - (opl.yTop - 8)
  const ax = new THREE.CylinderGeometry(0.42, 0.42, axonLen, 5)
  ax.translate(0, (pr.yBot + (opl.yTop - 8)) / 2 - pr.yMid, 0)
  rodAxonParts.push(ax)
  const sph = new THREE.IcosahedronGeometry(1.65, 0)
  sph.translate(0, opl.yTop - 8 - pr.yMid, 0)
  rodAxonParts.push(sph)
  const rodAxonGeo = mergeParts(THREE, rodAxonParts)

  rodGroup.add(
    instanceCells(rodSegGeo, rodMat, rodPts, {
      sid: 'rod',
      cellLayer: false,
      y: () => pr.yMid + 1 + (rnd() - 0.5) * 2.2,
      jitter: 0.14,
      rotY: true,
      tilt: 0.05,
      seed: 205,
    }),
    instanceCells(rodAxonGeo, rodMat, rodPts, {
      sid: 'rod',
      cellLayer: false,
      noCap: true,
      y: pr.yMid,
      jitter: 0.12,
      rotY: true,
      tilt: 0.03,
      seed: 206,
    }),
  )

  // Cone: conical outer segment + plump ellipsoid inner segment + OLM-adjacent soma + stout axon + broad pedicle
  const coneMat = ctx.material('cone')
  const coneBodyParts: THREE_NS.BufferGeometry[] = []
  const cOs = new THREE.ConeGeometry(2.35, 22, 7)
  cOs.translate(0, pr.yTop - 16 - pr.yMid, 0)
  coneBodyParts.push(cOs)
  const cIs = new THREE.SphereGeometry(2.75, 7, 5)
  cIs.scale(1, 15.5 / 5.5, 1)
  cIs.translate(0, pr.yBot + 15.5 - pr.yMid, 0)
  coneBodyParts.push(cIs)
  const coneBodyGeo = mergeParts(THREE, coneBodyParts)

  const conePedY = opl.yTop - 10.5
  const coneSomaY = onl.yTop - 8.5
  const coneTailParts: THREE_NS.BufferGeometry[] = []
  const cAx = new THREE.CylinderGeometry(0.85, 0.95, coneSomaY - conePedY, 5)
  cAx.translate(0, (coneSomaY + conePedY) / 2 - pr.yMid, 0)
  coneTailParts.push(cAx)
  const cPed = new THREE.ConeGeometry(4.0, 5.2, 6)
  cPed.translate(0, conePedY - pr.yMid, 0)
  coneTailParts.push(cPed)
  const coneTailGeo = mergeParts(THREE, coneTailParts)

  coneGroup.add(
    instanceCells(coneBodyGeo, coneMat, conePts, {
      sid: 'cone',
      cellLayer: false,
      y: pr.yMid,
      jitter: 0.14,
      rotY: true,
      tilt: 0.04,
      seed: 211,
    }),
    instanceCells(coneTailGeo, coneMat, conePts, {
      sid: 'cone',
      cellLayer: false,
      noCap: true,
      y: pr.yMid,
      jitter: 0.12,
      rotY: true,
      tilt: 0.03,
      seed: 212,
    }),
  )

  // Densely packed ONL nuclei: 9 vertical tiers (8–10 nuclei thick, touching, zero grid rows)
  // Using `r04-onl` solid material (hematoxylin deep purple #6f3886 in H&E, atlas fig. 129).
  const onlAllPts: [number, number][] = []
  const onlAllY: number[] = []
  const onlTiers = 9
  const onlStepY = (onl.h - 7.5) / (onlTiers - 1)
  for (let tier = 0; tier < onlTiers; tier++) {
    const baseY = onl.yTop - 3.8 - tier * onlStepY
    const tierPts = toWindowPoints(
      scatter2D({ w: WIN_W, d: WIN_D, minDist: 7.5, seed: 240 + tier * 37, pad: 3.5 }),
    )
    for (const pt of tierPts) {
      onlAllPts.push(pt)
      onlAllY.push(baseY + (rnd() - 0.5) * 2.2)
    }
  }

  const nucGeo = smoothNucleusGeo(THREE) // 20 smooth-shaded tris per nucleus, watertight for solid section caps
  const onlNucMesh = instanceCells(nucGeo, ctx.material('r04-onl'), onlAllPts, {
    sid: 'r04-onl',
    cellLayer: true,
    y: (_x, _z, i) => onlAllY[i],
    scale: [3.65, 3.95, 3.65],
    jitter: 0.15,
    rotY: true,
    tilt: 0.18,
    seed: 251,
  })
  onlGroup.add(onlNucMesh)
}

/**
 * 4) Inner nuclear layer: densely packed INL nuclei (4–6 nuclei thick, touching, atlas fig. 129)
 *    + Poisson-disk interneurons (`bipolar`, `horizontal`, `amacrine`, including displaced amacrines in GCL).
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

  // Densely packed INL nuclear band: 5 vertical tiers (4–6 nuclei thick, solid #84488f in H&E)
  const inlAllPts: [number, number][] = []
  const inlAllY: number[] = []
  const inlTiers = 5
  const inlStepY = (inl.h - 7.5) / (inlTiers - 1)
  for (let tier = 0; tier < inlTiers; tier++) {
    const baseY = inl.yTop - 3.8 - tier * inlStepY
    const tierPts = toWindowPoints(
      scatter2D({ w: WIN_W, d: WIN_D, minDist: 8.1, seed: 340 + tier * 31, pad: 4.0 }),
    )
    for (const pt of tierPts) {
      inlAllPts.push(pt)
      inlAllY.push(baseY + (rnd() - 0.5) * 2.0)
    }
  }
  const inlNucGeo = smoothNucleusGeo(THREE)
  inlGroup.add(
    instanceCells(inlNucGeo, ctx.material('r06-inl'), inlAllPts, {
      sid: 'r06-inl',
      cellLayer: true,
      y: (_x, _z, i) => inlAllY[i],
      scale: [3.8, 4.1, 3.8],
      jitter: 0.15,
      rotY: true,
      tilt: 0.18,
      seed: 351,
    }),
  )

  // Bipolar neurons (middle INL somas + vertical OPL–IPL processes)
  const bipPts = toWindowPoints(scatter2D({ w: WIN_W, d: WIN_D, minDist: 14.5, seed: 303, pad: 5.0 }))
  const bipY = bipPts.map(() => inl.yMid + (rnd() - 0.5) * 8)
  const bipMat = ctx.material('bipolar')
  const bipSomaGeo = new THREE.SphereGeometry(1, 7, 5)
  const bipStemH = opl.yMid + 2 - (ipl.yMid - 4)
  const bipStemGeo = new THREE.CylinderGeometry(0.72, 0.72, bipStemH, 5)

  bipolarGroup.add(
    instanceCells(bipSomaGeo, bipMat, bipPts, {
      sid: 'bipolar',
      cellLayer: false,
      y: (_x, _z, i) => bipY[i],
      scale: [3.6, 4.6, 3.6],
      jitter: 0.15,
      rotY: true,
      tilt: 0.1,
      seed: 304,
    }),
    instanceCells(bipStemGeo, bipMat, bipPts, {
      sid: 'bipolar',
      cellLayer: false,
      noCap: true,
      y: (opl.yMid + 2 + (ipl.yMid - 4)) * 0.5,
      jitter: 0.12,
      rotY: true,
      tilt: 0.05,
      seed: 305,
    }),
  )

  // Horizontal neurons (outer INL border + broad lateral arbor in OPL)
  const horPts = toWindowPoints(scatter2D({ w: WIN_W, d: WIN_D, minDist: 20.0, seed: 313, pad: 6.0 }))
  const horY = horPts.map(() => inl.yTop - 6.0 - rnd() * 3.0)
  const horMat = ctx.material('horizontal')
  const horSomaGeo = new THREE.SphereGeometry(1, 7, 5)

  const arborOffset = opl.yMid - 1 - (inl.yTop - 7.5)
  const horBranchParts: THREE_NS.BufferGeometry[] = []
  const hTrunk = new THREE.CylinderGeometry(0.75, 0.85, Math.max(4, arborOffset), 5)
  hTrunk.translate(0, arborOffset * 0.5, 0)
  horBranchParts.push(hTrunk)
  const hArm1 = new THREE.CylinderGeometry(0.68, 0.68, 28, 5)
  hArm1.rotateZ(Math.PI / 2)
  hArm1.translate(0, arborOffset, 0)
  horBranchParts.push(hArm1)
  const hArm2 = new THREE.CylinderGeometry(0.6, 0.6, 20, 5)
  hArm2.rotateX(Math.PI / 2)
  hArm2.translate(0, arborOffset, 0)
  horBranchParts.push(hArm2)
  const horBranchGeo = mergeParts(THREE, horBranchParts)

  horizontalGroup.add(
    instanceCells(horSomaGeo, horMat, horPts, {
      sid: 'horizontal',
      cellLayer: false,
      y: (_x, _z, i) => horY[i],
      scale: [4.4, 3.3, 4.2],
      jitter: 0.15,
      rotY: true,
      tilt: 0.08,
      seed: 314,
    }),
    instanceCells(horBranchGeo, horMat, horPts, {
      sid: 'horizontal',
      cellLayer: false,
      noCap: true,
      y: (_x, _z, i) => horY[i],
      jitter: 0.15,
      rotY: true,
      tilt: 0.05,
      seed: 315,
    }),
  )

  // Amacrine neurons: inner INL border + ~25% displaced amacrines in GCL + stratified IPL lateral neurites
  const amaPts = toWindowPoints(scatter2D({ w: WIN_W, d: WIN_D, minDist: 18.5, seed: 323, pad: 6.0 }))
  const amaMat = ctx.material('amacrine')
  const amaSomaGeo = new THREE.SphereGeometry(1, 7, 5)
  const amaY = amaPts.map(() => {
    const displaced = rnd() < 0.25
    return displaced ? gcl.yTop - 8 - rnd() * 4 : inl.yBot + 6.0 + rnd() * 3.5
  })

  const stratOffset = ipl.yMid - (inl.yBot + 7.5) // negative (descending into IPL)
  const amaBranchParts: THREE_NS.BufferGeometry[] = []
  const aStem = new THREE.CylinderGeometry(0.7, 0.7, Math.abs(stratOffset), 5)
  aStem.translate(0, stratOffset * 0.5, 0)
  amaBranchParts.push(aStem)
  const aArm = new THREE.CylinderGeometry(0.65, 0.65, 26, 5)
  aArm.rotateZ(Math.PI / 2)
  aArm.translate(0, stratOffset, 0)
  amaBranchParts.push(aArm)
  const amaBranchGeo = mergeParts(THREE, amaBranchParts)

  amacrineGroup.add(
    instanceCells(amaSomaGeo, amaMat, amaPts, {
      sid: 'amacrine',
      cellLayer: false,
      y: (_x, _z, i) => amaY[i],
      scale: [4.0, 3.8, 4.0],
      jitter: 0.15,
      rotY: true,
      tilt: 0.1,
      seed: 324,
    }),
    instanceCells(amaBranchGeo, amaMat, amaPts, {
      sid: 'amacrine',
      cellLayer: false,
      noCap: true,
      y: (_x, _z, i) => (amaY[i] < ipl.yBot ? ipl.yMid - stratOffset : amaY[i]),
      jitter: 0.15,
      rotY: true,
      tilt: 0.06,
      seed: 325,
    }),
  )
}

/**
 * 5) Ganglion cells (`ganglion` in `r08-gcl`, 1–2 rows of large multipolar neurons)
 *    & Nerve Fiber Layer axons (`r09-nfl`, unmyelinated bundles running along +X toward the optic disc).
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

  // 2 Poisson-disk tiers of large ganglion cell bodies (1–2 rows thick, atlas fig. 129)
  const gclPts: [number, number][] = []
  const gclY: number[] = []
  for (let tier = 0; tier < 2; tier++) {
    const baseY = gcl.yTop - 13 - tier * 20
    const tierPts = toWindowPoints(
      scatter2D({ w: WIN_W, d: WIN_D, minDist: 17.5, seed: 404 + tier * 23, pad: 7.5 }),
    )
    for (const pt of tierPts) {
      gclPts.push(pt)
      gclY.push(baseY + (rnd() - 0.5) * 4.0)
    }
  }

  const gMat = ctx.material('ganglion')
  const gSomaGeo = new THREE.SphereGeometry(1, 7, 5)

  // Merged V-shaped ascending IPL dendrites + descending initial axon into NFL
  const gProcParts: THREE_NS.BufferGeometry[] = []
  const dendLen = ipl.yMid - (gcl.yMid + 2)
  for (const tilt of [-0.38, 0.38]) {
    const d = new THREE.CylinderGeometry(0.65, 1.15, dendLen, 5)
    d.rotateZ(-tilt)
    d.translate(Math.sin(tilt) * dendLen * 0.36, dendLen * 0.5, 0)
    gProcParts.push(d)
  }
  const axLen = gcl.yMid - nfl.yMid
  const gAx = new THREE.CylinderGeometry(0.85, 0.75, axLen, 5)
  gAx.rotateZ(0.18)
  gAx.translate(2.0, -axLen * 0.5, 0)
  gProcParts.push(gAx)
  const gProcGeo = mergeParts(THREE, gProcParts)

  ganglionGroup.add(
    instanceCells(gSomaGeo, gMat, gclPts, {
      sid: 'ganglion',
      cellLayer: false,
      y: (_x, _z, i) => gclY[i],
      scale: [7.4, 8.0, 7.4],
      jitter: 0.15,
      rotY: true,
      tilt: 0.12,
      seed: 409,
    }),
    instanceCells(gProcGeo, gMat, gclPts, {
      sid: 'ganglion',
      cellLayer: false,
      noCap: true,
      y: (_x, _z, i) => gclY[i],
      jitter: 0.14,
      rotY: true,
      tilt: 0.06,
      seed: 410,
    }),
  )

  // Unmyelinated nerve fiber bundles running along +X toward the optic disc (organically jittered in Y/Z)
  const nflPts: [number, number][] = []
  const nflY: number[] = []
  const bundleCount = 44
  for (let i = 0; i < bundleCount; i++) {
    const z = SLAB_Z + (rnd() - 0.5) * (SLAB_D - 10)
    const y = nfl.yBot + 4 + rnd() * (nfl.h - 8)
    nflPts.push([SLAB_X, z])
    nflY.push(y)
  }
  const bundleGeo = new THREE.CylinderGeometry(1.25, 1.25, SLAB_W - 6, 6)
  bundleGeo.rotateZ(Math.PI / 2)
  nflGroup.add(
    instanceCells(bundleGeo, ctx.material('r09-nfl'), nflPts, {
      sid: 'r09-nfl',
      cellLayer: false,
      y: (_x, _z, i) => nflY[i],
      jitter: 0.15,
      rotY: false,
      tilt: 0.015,
      seed: 420,
    }),
  )
}

/**
 * 6) Müller radial glial columns (`muller`) spanning OLM to ILM (Babukhin's membrane),
 *    placed with Poisson-disk scattering inside the cellular window.
 */
function buildMullerGlia(ctx: SceneCtx, mullerGroup: THREE_NS.Group) {
  const { THREE } = ctx
  const olm = LAYER_BY_SID['r03-olm']
  const inl = LAYER_BY_SID['r06-inl']
  const ilm = LAYER_BY_SID['r10-ilm']
  const midY = (olm.yMid + ilm.yMid) * 0.5
  const spanH = olm.yMid - ilm.yMid

  const pts = toWindowPoints(scatter2D({ w: WIN_W, d: WIN_D, minDist: 22.0, seed: 505, pad: 8.0 }))
  const mMat = ctx.material('muller')

  const bodyParts: THREE_NS.BufferGeometry[] = []
  const trunk = new THREE.CylinderGeometry(0.85, 1.05, spanH, 6)
  bodyParts.push(trunk)
  const nuc = new THREE.SphereGeometry(2.6, 7, 5)
  nuc.scale(1, 2.0, 1)
  nuc.translate(0, inl.yMid - 2 - midY, 0)
  bodyParts.push(nuc)
  const endfoot = new THREE.ConeGeometry(5.2, 9.5, 7)
  endfoot.rotateX(Math.PI)
  endfoot.translate(0, ilm.yTop + 4.5 - midY, 0)
  bodyParts.push(endfoot)
  const collar = new THREE.ConeGeometry(3.2, 4.2, 6)
  collar.translate(0, olm.yMid + 1.5 - midY, 0)
  bodyParts.push(collar)
  const mullerGeo = mergeParts(THREE, bodyParts)

  mullerGroup.add(
    instanceCells(mullerGeo, mMat, pts, {
      sid: 'muller',
      cellLayer: false,
      y: midY,
      jitter: 0.12,
      rotY: true,
      tilt: 0.025,
      seed: 506,
    }),
  )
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
