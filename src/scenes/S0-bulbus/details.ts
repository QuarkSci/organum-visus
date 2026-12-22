import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SceneCtx } from '@/contract'
import { mulberry32 } from '@/engine/organic'
import { OUTER_RADIUS, closedTube, hemiMesh, radians, retinalInner } from './geometry'

function spherePt(thetaDeg: number, phiRad: number, r: number): [number, number, number] {
  const th = radians(thetaDeg)
  const sr = r * Math.sin(th)
  return [-r * Math.cos(th), sr * Math.cos(phiRad), -sr * Math.sin(phiRad)]
}

/**
 * Subtle interwoven scleral collagen surface texture (low-profile relief strands on z ≤ 0).
 * Marked `noCap` so section caps remain clean.
 */
export function buildScleraTexture(ctx: SceneCtx) {
  const rnd = mulberry32(387)
  const parts: THREE.BufferGeometry[] = []

  for (let i = 0; i < 24; i++) {
    const phi0 = 0.1 + rnd() * (Math.PI - 0.2)
    const thStart = 20 + rnd() * 52
    const thEnd = Math.min(143, thStart + 34 + rnd() * 42)
    const drift = (rnd() - 0.5) * 0.34
    const pts: [number, number, number][] = []
    const steps = 12
    for (let k = 0; k <= steps; k++) {
      const u = k / steps
      const th = thStart + (thEnd - thStart) * u
      const phi = Math.max(0.06, Math.min(Math.PI - 0.06, phi0 + drift * Math.sin(u * Math.PI)))
      pts.push(spherePt(th, phi, OUTER_RADIUS + 0.014))
    }
    parts.push(closedTube(pts, (t) => 0.05 * (0.35 + 0.65 * Math.sin(t * Math.PI)), 12, 5))
  }

  const merged = mergeGeometries(parts, false)
  parts.forEach((p) => p.dispose())
  if (!merged) return
  const mesh = new THREE.Mesh(merged, ctx.material('sclera'))
  mesh.userData.sid = 'sclera'
  mesh.userData.noCap = true
  ctx.root.add(mesh)
}

/**
 * Smooth dendritic episcleral vessels curving organically along the scleral sphere (z ≤ 0)
 * in non-overlapping azimuthal sectors with smooth Catmull-Rom tapering and acute forks.
 */
export function buildEpiscleralVessels(ctx: SceneCtx) {
  const parts: THREE.BufferGeometry[] = []

  const addSphericalTree = (
    thStart: number,
    thEnd: number,
    phiBase: number,
    phiSweep: number,
    r0: number,
    r1: number,
    wavePhase: number,
    branches: { u: number; dTh: number; dPhi: number; rFrac: number }[],
  ) => {
    const sampleMain = (u: number): [number, number] => {
      const th = thStart + (thEnd - thStart) * u
      const phi = Math.max(0.08, Math.min(Math.PI - 0.08, phiBase + phiSweep * u + 0.045 * Math.sin(u * Math.PI * 2 + wavePhase)))
      return [th, phi]
    }
    const mainPts: [number, number, number][] = []
    const steps = 14
    for (let k = 0; k <= steps; k++) {
      const [th, phi] = sampleMain(k / steps)
      mainPts.push(spherePt(th, phi, OUTER_RADIUS + 0.038))
    }
    parts.push(closedTube(mainPts, (t) => r0 + (r1 - r0) * t, 22, 6))

    for (const br of branches) {
      const [th0, phi0] = sampleMain(br.u)
      const rStart = (r0 + (r1 - r0) * br.u) * br.rFrac
      const bPts: [number, number, number][] = []
      const bSteps = 8
      for (let k = 0; k <= bSteps; k++) {
        const v = k / bSteps
        const th = Math.max(14, Math.min(146, th0 + br.dTh * v))
        const phi = Math.max(0.08, Math.min(Math.PI - 0.08, phi0 + br.dPhi * Math.pow(v, 0.85) + 0.02 * Math.sin(v * Math.PI)))
        bPts.push(spherePt(th, phi, OUTER_RADIUS + 0.036))
      }
      parts.push(closedTube(bPts, (t) => rStart * (1 - 0.55 * t), 14, 5))
    }
  }

  // 5 non-overlapping anterior ciliary trunks radiating smoothly toward the limbus
  const anteriorSpecs: [number, number, number][] = [
    [0.24, 0.04, 0.5],
    [0.84, -0.05, 1.7],
    [1.54, 0.03, 2.9],
    [2.24, -0.04, 4.1],
    [2.82, -0.03, 5.2],
  ]
  for (const [phi, sweep, phase] of anteriorSpecs) {
    addSphericalTree(98, 145, phi, sweep, 0.075, 0.024, phase, [
      { u: 0.32, dTh: 24, dPhi: 0.14, rFrac: 0.72 },
      { u: 0.52, dTh: 19, dPhi: -0.13, rFrac: 0.65 },
      { u: 0.72, dTh: 12, dPhi: 0.09, rFrac: 0.55 },
    ])
  }

  // 3 smooth posterior ciliary trunks curving forward from posterior pole in distinct sectors
  const posteriorSpecs: [number, number, number][] = [
    [0.54, 0.06, 0.9],
    [1.62, -0.04, 2.4],
    [2.56, -0.05, 3.8],
  ]
  for (const [phi, sweep, phase] of posteriorSpecs) {
    addSphericalTree(26, 86, phi, sweep, 0.082, 0.028, phase, [
      { u: 0.35, dTh: 26, dPhi: 0.15, rFrac: 0.7 },
      { u: 0.6, dTh: 22, dPhi: -0.14, rFrac: 0.62 },
    ])
  }

  const merged = mergeGeometries(parts, false)
  parts.forEach((p) => p.dispose())
  if (!merged) return
  const mesh = new THREE.Mesh(merged, ctx.material('retinal-vessels'))
  mesh.userData.sid = 'sclera'
  mesh.userData.stain = 'retinal-vessels'
  mesh.userData.noCap = true
  ctx.root.add(mesh)
}

/**
 * Extraocular rectus muscle stumps as thin, flat curved anatomical ribbons strictly within z ≤ 0:
 * Pale aponeurotic tendon blends smoothly onto the sclera (0.03 → 0.24 mm) and continues directly
 * into the fleshy muscle belly (0.24 → 0.42 mm) with a shared musculotendinous cross-section.
 */
export function buildRectusTendons(ctx: SceneCtx) {
  // phi ∈ [0.008, Math.PI - 0.008] strictly enforces sin(phi) > 0 → z ≤ 0 everywhere.
  const recti: { phiMin: number; phiMax: number; insertDeg: number }[] = [
    { phiMin: 0.008, phiMax: 0.36, insertDeg: 112 }, // superior rectus
    { phiMin: Math.PI * 0.5 - 0.22, phiMax: Math.PI * 0.5 + 0.22, insertDeg: 115 }, // lateral rectus
    { phiMin: Math.PI - 0.36, phiMax: Math.PI - 0.008, insertDeg: 116 }, // inferior rectus
  ]

  const tendonGeos: THREE.BufferGeometry[] = []
  const bellyGeos: THREE.BufferGeometry[] = []

  // Shared ribbon builder: u ∈ [0, 1] along full length; split at u = 0.46 so tendon & muscle share exact vertices.
  const buildRibbonSegment = (phiMin: number, phiMax: number, insertDeg: number, uStart: number, uEnd: number, segU: number) => {
    const segV = 10
    const pos: number[] = []
    const uv: number[] = []
    const idx: number[] = []

    const sample = (u: number, v: number, outer: boolean): [number, number, number] => {
      const th = insertDeg - u * 27 // runs smoothly posteriorly ~5.6 mm along globe
      const phi = phiMin + (phiMax - phiMin) * v
      // Gentle tangential lift away from globe only on the posterior half
      const lift = 0.015 + 0.46 * Math.pow(Math.max(0, u - 0.25) / 0.75, 2.0)
      // Thin flat anatomical strap profile: tapers to 0.03 mm at scleral insertion (u=0) and at lateral margins
      const edgeTaper = Math.pow(Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, v))), 0.35)
      const axialThick = 0.03 + 0.42 * Math.pow(u, 0.75)
      const r = OUTER_RADIUS + lift + (outer ? axialThick * edgeTaper : 0)
      return spherePt(th, phi, r)
    }

    const stride = segV + 1
    for (const outer of [true, false]) {
      for (let i = 0; i <= segU; i++) {
        const u = uStart + ((uEnd - uStart) * i) / segU
        for (let j = 0; j <= segV; j++) {
          const p = sample(u, j / segV, outer)
          pos.push(p[0], p[1], p[2])
          uv.push(i / segU, j / segV)
        }
      }
    }
    const innerOff = (segU + 1) * stride
    for (let i = 0; i < segU; i++) {
      for (let j = 0; j < segV; j++) {
        const a = i * stride + j
        const b = a + 1
        const c = a + stride + 1
        const d = a + stride
        idx.push(a, d, b, b, d, c)
        const ia = innerOff + a
        const ib = innerOff + b
        const ic = innerOff + c
        const id = innerOff + d
        idx.push(ia, ib, id, ib, ic, id)
      }
    }
    // Close all 4 edges
    for (let i = 0; i < segU; i++) {
      const l0 = i * stride
      const l1 = (i + 1) * stride
      idx.push(l0, innerOff + l0, l1, l1, innerOff + l0, innerOff + l1)
      const r0 = i * stride + segV
      const r1 = (i + 1) * stride + segV
      idx.push(r0, r1, innerOff + r0, r1, innerOff + r1, innerOff + r0)
    }
    for (let j = 0; j < segV; j++) {
      idx.push(j, j + 1, innerOff + j, j + 1, innerOff + j + 1, innerOff + j)
      const e0 = segU * stride + j
      idx.push(e0, innerOff + e0, e0 + 1, e0 + 1, innerOff + e0, innerOff + e0 + 1)
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return geo
  }

  for (const { phiMin, phiMax, insertDeg } of recti) {
    // Tendon (u: 0 → 0.44) seamlessly joins fleshy muscle belly (u: 0.44 → 1.0)
    tendonGeos.push(buildRibbonSegment(phiMin, phiMax, insertDeg, 0, 0.44, 8))
    bellyGeos.push(buildRibbonSegment(phiMin, phiMax, insertDeg, 0.44, 1.0, 10))
  }

  const tMerged = mergeGeometries(tendonGeos, false)
  tendonGeos.forEach((g) => g.dispose())
  if (tMerged) {
    const m = new THREE.Mesh(tMerged, ctx.material('sclera'))
    m.userData.sid = 'sclera'
    m.userData.noCap = true
    ctx.root.add(m)
  }

  const bMerged = mergeGeometries(bellyGeos, false)
  bellyGeos.forEach((g) => g.dispose())
  if (bMerged) {
    const m = new THREE.Mesh(bMerged, ctx.material('m-orbicularis'))
    m.userData.sid = 'tunica-fibrosa'
    m.userData.stain = 'm-orbicularis'
    m.userData.noCap = true
    ctx.root.add(m)
  }
}

/**
 * Optic nerve with meningeal sheaths (dura continuous with sclera, pial/neural trunk),
 * central retinal artery/vein, and smooth branching retinal vascular arcades starting
 * directly from the optic disc center (always visible — NOT hidden under cellLayer).
 */
export function buildOpticNerveAndVessels(ctx: SceneCtx) {
  const nerveY = -2.65
  // 1) Outer dural sheath continuous with sclera
  const dura = hemiMesh(
    ctx,
    'sclera',
    [
      [-16.4, 2.08],
      [-14.8, 2.04],
      [-13.2, 1.92],
      [-12.1, 1.72],
      [-11.55, 1.48],
      [-11.55, 1.18],
      [-12.1, 1.38],
      [-13.2, 1.54],
      [-14.8, 1.62],
      [-16.4, 1.64],
    ],
    { segs: 40 },
  )
  dura.position.y = nerveY

  // 2) Inner optic nerve trunk
  const trunk = hemiMesh(
    ctx,
    'n-opticus',
    [
      [-16.4, 0],
      [-16.4, 1.56],
      [-14.8, 1.54],
      [-13.2, 1.46],
      [-12.1, 1.28],
      [-11.3, 1.02],
      [-10.65, 0.78],
      [-10.45, 0],
    ],
    { segs: 40 },
  )
  trunk.position.y = nerveY

  // 3) Central retinal artery & vein inside optic nerve trunk
  const cra = closedTube(
    [
      [-15.8, nerveY - 0.12, -0.35],
      [-14.2, nerveY - 0.06, -0.25],
      [-12.4, nerveY, -0.18],
      [-10.42, nerveY, -0.12],
    ],
    0.13,
    16,
    7,
  )
  const crv = closedTube(
    [
      [-15.8, nerveY + 0.16, -0.45],
      [-14.2, nerveY + 0.12, -0.35],
      [-12.4, nerveY + 0.08, -0.24],
      [-10.42, nerveY + 0.06, -0.16],
    ],
    0.15,
    16,
    7,
  )
  const centralGeo = mergeGeometries([cra, crv], false)
  cra.dispose()
  crv.dispose()
  if (centralGeo) {
    const centralMesh = new THREE.Mesh(centralGeo, ctx.material('retinal-vessels'))
    centralMesh.userData.sid = 'n-opticus'
    centralMesh.userData.stain = 'retinal-vessels'
    ctx.root.add(centralMesh)
  }

  // 4) Smooth retinal vascular arcades starting directly from optic disc center (angle ≈ 14.3°, phi = PI, y = -2.65)
  const arcades: THREE.BufferGeometry[] = []
  const discR = retinalInner(14.3) - 0.05
  // Optic disc center in spherical coordinates on inner retina: theta = 14.3°, phi = Math.PI - 0.02
  const discTh = 14.3
  const discPhi = Math.PI - 0.02

  const arcadeSpecs: { endPhi: number; endTh: number; bendPhi: number; branchPhi: number }[] = [
    { endPhi: 0.24, endTh: 112, bendPhi: 0.22, branchPhi: 0.52 }, // superior temporal arcade
    { endPhi: 0.85, endTh: 108, bendPhi: 0.14, branchPhi: 1.18 }, // superior nasal branch
    { endPhi: 1.58, endTh: 104, bendPhi: -0.06, branchPhi: 1.88 }, // mid-peripheral arcade
    { endPhi: 2.32, endTh: 108, bendPhi: -0.14, branchPhi: 2.02 }, // inferior nasal branch
    { endPhi: 2.86, endTh: 105, bendPhi: -0.12, branchPhi: 2.55 }, // inferior temporal arcade
  ]

  for (const { endPhi, endTh, bendPhi, branchPhi } of arcadeSpecs) {
    const pts: [number, number, number][] = []
    const steps = 16
    for (let k = 0; k <= steps; k++) {
      const u = k / steps
      // Smooth ease-out interpolation from optic disc center onto inner retina (zero kink!)
      const e = u * u * (3 - 2 * u)
      const th = discTh + (endTh - discTh) * u
      const phi = Math.max(0.08, Math.min(Math.PI - 0.02, discPhi + (endPhi - discPhi) * e + bendPhi * Math.sin(u * Math.PI)))
      const r = k === 0 ? discR : retinalInner(th) - 0.05
      pts.push(spherePt(th, phi, r))
    }
    arcades.push(closedTube(pts, (t) => 0.085 * (1 - 0.65 * t), 20, 5))

    // Smooth secondary fork around mid-course
    const forkPts: [number, number, number][] = []
    const u0 = 0.46
    const e0 = u0 * u0 * (3 - 2 * u0)
    const th0 = discTh + (endTh - discTh) * u0
    const phi0 = Math.max(0.08, Math.min(Math.PI - 0.02, discPhi + (endPhi - discPhi) * e0 + bendPhi * Math.sin(u0 * Math.PI)))
    for (let k = 0; k <= 8; k++) {
      const v = k / 8
      const th = th0 + (endTh - th0) * 0.72 * v
      const phi = Math.max(0.08, Math.min(Math.PI - 0.06, phi0 + (branchPhi - phi0) * Math.pow(v, 0.85)))
      forkPts.push(spherePt(th, phi, retinalInner(th) - 0.05))
    }
    arcades.push(closedTube(forkPts, (t) => 0.048 * (1 - 0.55 * t), 12, 5))
  }

  const arcadeMerged = mergeGeometries(arcades, false)
  arcades.forEach((g) => g.dispose())
  if (arcadeMerged) {
    const m = new THREE.Mesh(arcadeMerged, ctx.material('retinal-vessels'))
    m.userData.sid = 'retina'
    m.userData.stain = 'retinal-vessels'
    m.userData.noCap = true
    // Always visible (anatomical retinal vessels, not cellLayer)
    ctx.root.add(m)
  }
}

/**
 * Ciliary process radial plicae (~34 on the hemisphere) and delicate zonular fibers
 * spanning from ciliary processes to the lens equator (always visible, `noCap`).
 */
export function buildCiliaryAndZonuleDetails(ctx: SceneCtx) {
  const plicae: THREE.BufferGeometry[] = []
  const zonules: THREE.BufferGeometry[] = []
  const count = 34
  for (let i = 0; i < count; i++) {
    const phi = 0.07 + ((Math.PI - 0.14) * i) / (count - 1)
    const c = Math.cos(phi)
    const s = Math.sin(phi)
    plicae.push(
      closedTube(
        [
          [8.34, 6.68 * c, -6.68 * s],
          [8.22, 5.95 * c, -5.95 * s],
          [8.46, 5.26 * c, -5.26 * s],
          [8.8, 5.22 * c, -5.22 * s],
        ],
        (t) => 0.095 * (0.45 + 0.55 * Math.sin(t * Math.PI)),
        8,
        5,
      ),
    )
    zonules.push(
      closedTube(
        [
          [8.44, 5.14 * c, -5.14 * s],
          [7.92, 4.94 * c, -4.94 * s],
          [7.46, 4.64 * c, -4.64 * s],
        ],
        0.026,
        6,
        4,
      ),
    )
    if (i % 2 === 0) {
      zonules.push(
        closedTube(
          [
            [8.12, 5.56 * c, -5.56 * s],
            [7.58, 5.12 * c, -5.12 * s],
            [6.88, 4.62 * c, -4.62 * s],
          ],
          0.024,
          6,
          4,
        ),
      )
    }
  }

  const pMerged = mergeGeometries(plicae, false)
  plicae.forEach((g) => g.dispose())
  if (pMerged) {
    const m = new THREE.Mesh(pMerged, ctx.material('processus-ciliares'))
    m.userData.sid = 'processus-ciliares'
    m.userData.noCap = true
    ctx.root.add(m)
  }

  const zMerged = mergeGeometries(zonules, false)
  zonules.forEach((g) => g.dispose())
  if (zMerged) {
    const m = new THREE.Mesh(zMerged, ctx.material('zonula', { opacity: 0.62 }))
    m.userData.sid = 'processus-ciliares'
    m.userData.stain = 'zonula'
    m.userData.noCap = true
    // Always visible (zonular fibers, not cellLayer)
    ctx.root.add(m)
  }
}
