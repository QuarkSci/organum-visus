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
        idx.push(a, b, d, b, c, d)
        const ia = innerOff + a
        const ib = innerOff + b
        const ic = innerOff + c
        const id = innerOff + d
        idx.push(ia, id, ib, ib, id, ic)
      }
    }
    // Close all 4 edges
    for (let i = 0; i < segU; i++) {
      const l0 = i * stride
      const l1 = (i + 1) * stride
      idx.push(l0, l1, innerOff + l0, l1, innerOff + l1, innerOff + l0)
      const r0 = i * stride + segV
      const r1 = (i + 1) * stride + segV
      idx.push(r0, innerOff + r0, r1, r1, innerOff + r0, innerOff + r1)
    }
    for (let j = 0; j < segV; j++) {
      idx.push(j, innerOff + j, j + 1, j + 1, innerOff + j, innerOff + j + 1)
      const e0 = segU * stride + j
      idx.push(e0, e0 + 1, innerOff + e0, e0 + 1, innerOff + e0 + 1, innerOff + e0)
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

  // 4) Radiating retinal vascular tree starting directly from optic disc center ([-10.35, -2.65, -0.06]):
  //    - Branches fan out immediately from the disc in all directions (no shared downward bundle).
  //    - Temporal arcades arch smoothly AROUND the macula ([-10.52, 1.35, -0.04]), leaving the fovea avascular.
  //    - Nasal trunks radiate in the opposite (-Y / -Z) direction.
  //    - Parallel-transported geodesic curves stay strictly on the inner retinal sphere (z <= 0) and taper smoothly.
  const arcades: THREE.BufferGeometry[] = []
  const discDir = new THREE.Vector3(-10.35, nerveY, -0.1).normalize()
  const maculaDir = new THREE.Vector3(-10.52, 1.35, -0.04).normalize()

  // Orthonormal tangent basis at optic disc D: uY points toward +Y (macula), uZ points into hemisphere (-Z)
  const uY = new THREE.Vector3(0, 1, 0).addScaledVector(discDir, -discDir.y).normalize()
  const uZ = new THREE.Vector3(0, 0, -1)
    .addScaledVector(discDir, discDir.z)
    .addScaledVector(uY, -new THREE.Vector3(0, 0, -1).dot(uY))
    .normalize()

  type StepState = { p: THREE.Vector3; t: THREE.Vector3 }

  const projectToRetina = (p: THREE.Vector3): [number, number, number] => {
    const thDeg = (Math.acos(Math.max(-1, Math.min(1, -p.x))) * 180) / Math.PI
    const r = retinalInner(Math.min(131, thDeg)) - 0.05
    return [p.x * r, p.y * r, Math.min(-0.04, p.z * r)]
  }

  const traceOnSphere = (p0: THREE.Vector3, t0: THREE.Vector3, arcLen: number, kappa: number, steps: number, avoidMaculaRad: number): StepState[] => {
    const out: StepState[] = [{ p: p0.clone(), t: t0.clone().normalize() }]
    const ds = arcLen / steps
    const p = p0.clone()
    const t = t0.clone().normalize()
    const b = new THREE.Vector3()
    const away = new THREE.Vector3()

    for (let k = 0; k < steps; k++) {
      // Tangent-plane binormal (p × t)
      b.crossVectors(p, t).normalize()
      // Smooth geodesic curvature steering
      t.addScaledVector(b, kappa * ds).normalize()

      // Smooth repulsion around macula/fovea so temporal arcades arch cleanly around it
      if (avoidMaculaRad > 0) {
        const ang = Math.acos(Math.max(-1, Math.min(1, p.dot(maculaDir))))
        if (ang < avoidMaculaRad) {
          away.copy(p).sub(maculaDir)
          away.addScaledVector(p, -away.dot(p)).normalize()
          const strength = (1 - ang / avoidMaculaRad) * 2.2
          t.addScaledVector(away, strength * ds).normalize()
        }
      }

      // Advance along unit sphere and parallel-transport tangent vector
      p.multiplyScalar(Math.cos(ds)).addScaledVector(t, Math.sin(ds)).normalize()
      // Keep strictly inside z <= 0 hemisphere and behind ora serrata (theta <= 122°)
      if (p.z > -0.012) {
        p.z = -0.012
        p.normalize()
      }
      t.addScaledVector(p, -t.dot(p)).normalize()
      if (t.z > 0 && p.z > -0.05) {
        t.z = Math.min(0, t.z)
        t.addScaledVector(p, -t.dot(p)).normalize()
      }
      const thDeg = (Math.acos(Math.max(-1, Math.min(1, -p.x))) * 180) / Math.PI
      if (thDeg > 122) break
      out.push({ p: p.clone(), t: t.clone() })
    }
    return out
  }

  // psi0: departure angle in (uY, uZ) plane at optic disc:
  //   0 = +Y (toward macula), PI/2 = -Z (deep hemisphere), PI = -Y (nasal/opposite side)
  const arcadeSpecs: {
    psi0: number
    arcLen: number
    kappa: number
    r0: number
    r1: number
    avoidMacula: number
    forks: { frac: number; angle: number; len: number; kappa: number; rFrac: number }[]
  }[] = [
    // Superotemporal arcade: leaves disc upward & slightly into -Z, arches cleanly around macula, sweeps to superior retina
    {
      psi0: 0.42,
      arcLen: 1.95,
      kappa: -0.35,
      r0: 0.088,
      r1: 0.022,
      avoidMacula: 0.34,
      forks: [
        { frac: 0.38, angle: 0.42, len: 0.85, kappa: 0.25, rFrac: 0.65 },
        { frac: 0.64, angle: -0.38, len: 0.65, kappa: -0.15, rFrac: 0.58 },
      ],
    },
    // Mid-temporal / macular-border arcade: arches wider around the deeper (-Z) side of the macula
    {
      psi0: 0.96,
      arcLen: 1.9,
      kappa: -0.45,
      r0: 0.084,
      r1: 0.02,
      avoidMacula: 0.32,
      forks: [
        { frac: 0.44, angle: 0.36, len: 0.8, kappa: -0.2, rFrac: 0.64 },
        { frac: 0.68, angle: -0.35, len: 0.6, kappa: 0.15, rFrac: 0.55 },
      ],
    },
    // Inferotemporal / equatorial branch: radiates into -Z across the mid-lower hemisphere
    {
      psi0: 1.58,
      arcLen: 1.8,
      kappa: -0.12,
      r0: 0.082,
      r1: 0.022,
      avoidMacula: 0,
      forks: [
        { frac: 0.42, angle: 0.38, len: 0.78, kappa: 0.18, rFrac: 0.65 },
        { frac: 0.66, angle: -0.36, len: 0.58, kappa: -0.12, rFrac: 0.55 },
      ],
    },
    // Inferonasal trunk: radiates immediately in the opposite (-Y / -Z) direction away from macula
    {
      psi0: 2.22,
      arcLen: 1.65,
      kappa: 0.22,
      r0: 0.082,
      r1: 0.022,
      avoidMacula: 0,
      forks: [
        { frac: 0.45, angle: -0.38, len: 0.72, kappa: -0.15, rFrac: 0.64 },
        { frac: 0.68, angle: 0.34, len: 0.52, kappa: 0.18, rFrac: 0.54 },
      ],
    },
    // Nasal trunk: radiates sharply downward (-Y) along the inferior nasal wall
    {
      psi0: 2.74,
      arcLen: 1.45,
      kappa: 0.18,
      r0: 0.076,
      r1: 0.02,
      avoidMacula: 0,
      forks: [{ frac: 0.48, angle: -0.36, len: 0.62, kappa: -0.12, rFrac: 0.62 }],
    },
  ]

  for (const spec of arcadeSpecs) {
    const t0 = uY.clone().multiplyScalar(Math.cos(spec.psi0)).addScaledVector(uZ, Math.sin(spec.psi0)).normalize()
    const main = traceOnSphere(discDir, t0, spec.arcLen, spec.kappa, 22, spec.avoidMacula)
    if (main.length >= 3) {
      const pts = main.map((s) => projectToRetina(s.p))
      arcades.push(closedTube(pts, (u) => spec.r0 + (spec.r1 - spec.r0) * u, 24, 5))
    }

    for (const f of spec.forks) {
      const idx = Math.min(main.length - 2, Math.max(2, Math.floor(main.length * f.frac)))
      const base = main[idx]
      if (!base) continue
      const b = new THREE.Vector3().crossVectors(base.p, base.t).normalize()
      const tf = base.t.clone().multiplyScalar(Math.cos(f.angle)).addScaledVector(b, Math.sin(f.angle)).normalize()
      const sub = traceOnSphere(base.p, tf, f.len, f.kappa, 12, spec.avoidMacula)
      if (sub.length >= 3) {
        const rStart = (spec.r0 + (spec.r1 - spec.r0) * f.frac) * f.rFrac
        const fPts = sub.map((s) => projectToRetina(s.p))
        arcades.push(closedTube(fPts, (u) => rStart * (1 - 0.62 * u), 14, 5))
      }
    }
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
