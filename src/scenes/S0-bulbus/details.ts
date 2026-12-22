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

  // Meridional & oblique collagenous fiber bands hugging the outer sclera.
  for (let i = 0; i < 28; i++) {
    const phi0 = 0.08 + rnd() * (Math.PI - 0.16)
    const thStart = 18 + rnd() * 55
    const thEnd = Math.min(144, thStart + 35 + rnd() * 45)
    const drift = (rnd() - 0.5) * 0.42
    const pts: [number, number, number][] = []
    const steps = 10
    for (let k = 0; k <= steps; k++) {
      const u = k / steps
      const th = thStart + (thEnd - thStart) * u
      const phi = Math.max(0.05, Math.min(Math.PI - 0.05, phi0 + drift * Math.sin(u * Math.PI)))
      pts.push(spherePt(th, phi, OUTER_RADIUS + 0.015))
    }
    const g = closedTube(pts, (t) => 0.055 * (0.35 + 0.65 * Math.sin(t * Math.PI)), 10, 5)
    parts.push(g)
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
 * Branching episcleral vessels on the outer globe surface (anterior ciliary & posterior ciliary branches).
 * `sid: 'sclera'` with `stain: 'retinal-vessels'` so they render crimson/blood in all modes while belonging to sclera.
 */
export function buildEpiscleralVessels(ctx: SceneCtx) {
  const rnd = mulberry32(412)
  const parts: THREE.BufferGeometry[] = []

  const growBranch = (th0: number, phi0: number, dTh: number, dPhi: number, r0: number, depth: number) => {
    const pts: [number, number, number][] = []
    let th = th0
    let phi = phi0
    const steps = 8
    for (let k = 0; k <= steps; k++) {
      pts.push(spherePt(th, phi, OUTER_RADIUS + 0.045))
      th += dTh + (rnd() - 0.5) * 2.2
      phi += dPhi + (rnd() - 0.5) * 0.09
      if (th < 12 || th > 147 || phi < 0.06 || phi > Math.PI - 0.06) break
    }
    if (pts.length < 3) return
    parts.push(closedTube(pts, (t) => r0 * (1 - 0.45 * t), Math.max(6, pts.length * 2), 6))
    if (depth > 0 && pts.length >= 4) {
      const forkIdx = Math.floor(pts.length * (0.45 + rnd() * 0.35))
      const forkTh = th0 + (th - th0) * (forkIdx / pts.length)
      const forkPhi = phi0 + (phi - phi0) * (forkIdx / pts.length)
      for (const s of [-1, 1]) {
        growBranch(
          forkTh,
          forkPhi,
          dTh * (0.7 + rnd() * 0.25),
          dPhi + s * (0.055 + rnd() * 0.04),
          r0 * 0.65,
          depth - 1,
        )
      }
    }
  }

  // Anterior ciliary vessels emerging near rectus insertions and branching toward limbus
  const roots: [number, number, number, number, number][] = [
    [102, 0.25, 5.2, 0.03, 0.085],
    [104, 0.95, 5.0, -0.02, 0.09],
    [100, 1.55, 5.4, 0.01, 0.095],
    [105, 2.25, 4.8, -0.03, 0.085],
    [103, 2.85, 5.0, -0.02, 0.08],
    // Posterior ciliary branches radiating from posterior pole
    [28, 0.65, 6.2, 0.04, 0.09],
    [30, 1.65, 6.0, -0.02, 0.095],
    [32, 2.45, 5.8, -0.04, 0.085],
  ]
  for (const [th, phi, dTh, dPhi, r] of roots) growBranch(th, phi, dTh, dPhi, r, 2)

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
 * Short stumps of the extraocular rectus muscle tendons inserting ~6–7.5 mm behind the limbus
 * (Spiral of Tillaux: superior, inferior, and lateral recti on the z ≤ 0 hemisphere).
 */
export function buildRectusTendons(ctx: SceneCtx) {
  // phi = 0 is +Y (superior), phi = PI/2 is -Z (lateral/temporal), phi = PI is -Y (inferior).
  const recti: { phi: number; insertDeg: number; halfWidth: number }[] = [
    { phi: 0.18, insertDeg: 112, halfWidth: 0.26 }, // superior rectus (~7.7 mm from limbus)
    { phi: Math.PI * 0.5, insertDeg: 115, halfWidth: 0.30 }, // lateral rectus (~6.9 mm from limbus)
    { phi: Math.PI - 0.18, insertDeg: 116, halfWidth: 0.26 }, // inferior rectus (~6.5 mm from limbus)
  ]

  const tendonGeos: THREE.BufferGeometry[] = []
  const bellyGeos: THREE.BufferGeometry[] = []

  const buildStrap = (phiCenter: number, halfW: number, thA: number, thB: number, liftA: number, liftB: number, thick: number) => {
    const segU = 10
    const segV = 8
    const pos: number[] = []
    const uv: number[] = []
    const idx: number[] = []

    const sample = (u: number, v: number, outer: boolean): [number, number, number] => {
      const th = thA + (thB - thA) * u
      const phi = phiCenter + (v * 2 - 1) * halfW * (1 - 0.12 * u)
      const lift = liftA + (liftB - liftA) * (u * u)
      const taper = Math.sin(Math.PI * Math.min(1, Math.max(0.05, v))) ** 0.35
      const r = OUTER_RADIUS + lift + (outer ? thick * taper : 0.02)
      return spherePt(th, phi, r)
    }

    const stride = segV + 1
    // Outer + inner sheets
    for (const outer of [true, false]) {
      for (let i = 0; i <= segU; i++) {
        for (let j = 0; j <= segV; j++) {
          const p = sample(i / segU, j / segV, outer)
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
    // Stitch 4 side borders to close the strap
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

  for (const { phi, insertDeg, halfWidth } of recti) {
    // Pale fibrous tendon insertion (aponeurotic attachment onto sclera)
    tendonGeos.push(buildStrap(phi, halfWidth, insertDeg, insertDeg - 13, 0.0, 0.14, 0.42))
    // Short fleshy muscle belly stump extending posteriorly
    bellyGeos.push(buildStrap(phi, halfWidth * 1.05, insertDeg - 12, insertDeg - 28, 0.14, 0.72, 0.78))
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
 * Optic nerve with meningeal sheaths (dura continuous with sclera, pial/neural trunk)
 * and central retinal artery/vein emerging onto the inner retinal surface.
 */
export function buildOpticNerveAndVessels(ctx: SceneCtx) {
  const nerveY = -2.65
  // 1) Outer dural sheath continuous with sclera (watertight half-revolution)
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

  // 2) Inner optic nerve trunk (axons + pia mater, cleanly inside dura — zero overlap)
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

  // 3) Central retinal artery & vein inside optic nerve trunk (watertight, blood stain)
  const cra = closedTube(
    [
      [-15.8, nerveY - 0.12, -0.35],
      [-14.2, nerveY - 0.06, -0.25],
      [-12.4, nerveY, -0.18],
      [-10.45, nerveY, -0.14],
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
      [-10.45, nerveY + 0.06, -0.18],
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

  // 4) Retinal vascular arcades radiating from optic disc across inner retinal surface (noCap, cellLayer detail)
  const arcades: THREE.BufferGeometry[] = []
  const discPt: [number, number, number] = [-10.32, nerveY, -0.16]
  const arcadeSpecs: { targetPhi: number; maxTh: number; bend: number }[] = [
    { targetPhi: 0.22, maxTh: 112, bend: 0.18 }, // superior temporal arcade
    { targetPhi: 0.78, maxTh: 108, bend: 0.12 }, // superior nasal branch
    { targetPhi: 1.55, maxTh: 104, bend: -0.05 }, // mid-peripheral branch
    { targetPhi: 2.35, maxTh: 110, bend: -0.14 }, // inferior arcade
    { targetPhi: 2.88, maxTh: 105, bend: -0.18 }, // inferior temporal arcade
  ]
  for (const { targetPhi, maxTh, bend } of arcadeSpecs) {
    const pts: [number, number, number][] = [discPt]
    for (let k = 1; k <= 10; k++) {
      const u = k / 10
      const th = 14 + (maxTh - 14) * u
      const phi = Math.max(0.08, Math.min(Math.PI - 0.08, targetPhi + bend * Math.sin(u * Math.PI)))
      pts.push(spherePt(th, phi, retinalInner(th) - 0.06))
    }
    arcades.push(closedTube(pts, (t) => 0.085 * (1 - 0.65 * t), 16, 5))
  }
  const arcadeMerged = mergeGeometries(arcades, false)
  arcades.forEach((g) => g.dispose())
  if (arcadeMerged) {
    const m = new THREE.Mesh(arcadeMerged, ctx.material('retinal-vessels'))
    m.userData.sid = 'retina'
    m.userData.stain = 'retinal-vessels'
    m.userData.noCap = true
    m.userData.cellLayer = true
    ctx.root.add(m)
  }
}

/**
 * Fine ciliary process radial plicae (~36 on the hemisphere) and delicate zonular fibers
 * spanning from ciliary processes to the lens equator (`noCap`, `cellLayer` for micro-detail).
 */
export function buildCiliaryAndZonuleDetails(ctx: SceneCtx) {
  const plicae: THREE.BufferGeometry[] = []
  const zonules: THREE.BufferGeometry[] = []
  const count = 34
  for (let i = 0; i < count; i++) {
    const phi = 0.07 + ((Math.PI - 0.14) * i) / (count - 1)
    const c = Math.cos(phi)
    const s = Math.sin(phi)
    // Ciliary process crest ridge
    plicae.push(
      closedTube(
        [
          [8.34, 6.68 * c, -6.68 * s],
          [8.22, 5.95 * c, -5.95 * s],
          [8.46, 5.26 * c, -5.26 * s],
          [8.80, 5.22 * c, -5.22 * s],
        ],
        (t) => 0.095 * (0.45 + 0.55 * Math.sin(t * Math.PI)),
        8,
        5,
      ),
    )
    // Anterior and posterior zonular fibers attaching to lens equator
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
    const m = new THREE.Mesh(zMerged, ctx.material('zonula', { opacity: 0.65 }))
    m.userData.sid = 'processus-ciliares'
    m.userData.stain = 'zonula'
    m.userData.noCap = true
    m.userData.cellLayer = true
    ctx.root.add(m)
  }
}
