// TEMPLATE CELL MODEL (AG-5): Corneal keratocyte (stromal fibroblast).
// Copy this file to `src/cells/<sid>.ts` (default export `CellModel`) — `src/cells/index.ts` picks it up automatically.
//
// Contract rules (src/contract.ts):
//  - Centred at the origin, ~100 units on its long axis;
//  - Every pickable mesh carries `userData.part = CellPart.id`;
//  - Materials come from `ctx.material(sid, opts)` (clearcoat: 0 enforced by materials.ts).

import type { CellCtx, CellModel } from '@/contract'
import { mulberry32 } from '@/engine/organic'

const keratocyteModel: CellModel = {
  sid: 'keratocyte',
  title: {
    uz: 'Keratosit (shox parda fibroblasti)',
    la: 'Keratocytus (fibroblastus corneae)',
    en: 'Keratocyte (corneal fibroblast)',
  },
  size: '≈ 35–50 × 2–3 mkm',
  parts: [
    {
      id: 'soma',
      name: { uz: 'Yassi hujayra tanasi', la: 'Soma cellulare', en: 'Flattened cell body' },
      note: {
        uz: 'Kollagen plastinkalari orasida joylashgan yassi yulduzsimon sitoplazma.',
        en: 'Flattened stellate cytoplasm nestled between orthogonal collagen lamellae.',
      },
    },
    {
      id: 'nucleus',
      name: { uz: 'Yassi oval yadro', la: 'Nucleus', en: 'Flattened oval nucleus' },
      note: {
        uz: 'Yirik, och bo‘yaluvchi (euxromatik) yassi yadro markazda joylashadi.',
        en: 'Large, flattened oval euchromatic nucleus occupying the central soma.',
      },
    },
    {
      id: 'processes',
      name: { uz: 'Dendritik o‘simtalar', la: 'Processus dendritici', en: 'Dendritic processes' },
      note: {
        uz: 'Har tomonga yoyilgan uzun yupqa o‘simtalar qo‘shni keratositlar bilan tarmoq hosil qiladi.',
        en: 'Long, thin radiating processes forming an interconnected stromal network.',
      },
    },
    {
      id: 'rer',
      name: { uz: 'Donador ET va Golji', la: 'Reticulum endoplasmicum', en: 'Rough ER & Golgi' },
      note: {
        uz: 'Kollagen (I, V tiplar) va proteoglikanlar (keratan sulfat) sintezini ta’minlaydi.',
        en: 'Synthesises stromal collagen fibrils (types I, V) and keratan sulfate proteoglycans.',
      },
    },
    {
      id: 'junctions',
      name: { uz: 'Tirqishli tutashuvlar', la: 'Nexus (macula communicans)', en: 'Gap junctions' },
      note: {
        uz: 'O‘simtalar uchida qo‘shni keratositlar bilan ion va signal almashinuvi nuqtalari.',
        en: 'Intercellular communication plaques at process tips linking neighbouring keratocytes.',
      },
    },
  ],

  build(ctx: CellCtx) {
    const { THREE, root } = ctx
    const rnd = mulberry32(2026)

    // 1) Translucent flattened stellate cell soma (~36 × 10 × 30 units).
    const somaMat = ctx.material('cornea-epi-basal', { transparent: true, opacity: 0.46 })
    const somaGeo = new THREE.SphereGeometry(20, 28, 18)
    const sp = somaGeo.attributes.position
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i)
      const y = sp.getY(i)
      const z = sp.getZ(i)
      const ang = Math.atan2(z, x)
      const lobe = 1 + 0.14 * Math.cos(ang * 5 + 0.4) + 0.08 * Math.sin(ang * 3 - 0.6)
      sp.setXYZ(i, x * lobe * 1.1, y * 0.34, z * lobe * 0.95)
    }
    somaGeo.computeVertexNormals()
    const soma = new THREE.Mesh(somaGeo, somaMat)
    soma.userData.part = 'soma'
    root.add(soma)

    // 2) Flattened oval euchromatic nucleus inside the soma.
    const nucMat = ctx.material('keratocyte')
    const nucGeo = new THREE.SphereGeometry(11.5, 24, 16)
    nucGeo.scale(1.22, 0.42, 0.92)
    const nucleus = new THREE.Mesh(nucGeo, nucMat)
    nucleus.position.set(-1.5, 0.4, 0)
    nucleus.userData.part = 'nucleus'
    root.add(nucleus)

    // 3) Perinuclear rough ER / Golgi stacks (curved flattened cisternae).
    const rerMat = ctx.material('m-ciliaris')
    const rerGroup = new THREE.Group()
    rerGroup.userData.part = 'rer'
    for (let i = 0; i < 4; i++) {
      const r = 13.5 + i * 1.55
      const arc = new THREE.TorusGeometry(r, 0.72, 8, 22, Math.PI * 0.58)
      arc.rotateX(Math.PI / 2)
      arc.rotateY(-0.55 + i * 0.08)
      arc.scale(1.08, 0.7, 0.92)
      const m = new THREE.Mesh(arc, rerMat)
      m.position.y = (i - 1.5) * 0.55
      m.userData.part = 'rer'
      rerGroup.add(m)
    }
    root.add(rerGroup)

    // 4) 6 radiating, gently curved dendritic processes (~50 units radius -> ~100 units tip-to-tip).
    const procMat = ctx.material('cornea-epi-wing', { transparent: true, opacity: 0.82 })
    const juncMat = ctx.material('lens')
    const procGroup = new THREE.Group()
    const juncGroup = new THREE.Group()

    const armAngles = [0.08, 1.05, 2.08, 3.12, 4.18, 5.22]
    for (let i = 0; i < armAngles.length; i++) {
      const ang = armAngles[i]
      const len = 46 + (rnd() - 0.5) * 10
      const bend = (rnd() - 0.5) * 0.32
      const lift = (rnd() - 0.5) * 5.5

      const p0 = new THREE.Vector3(Math.cos(ang) * 16, 0, Math.sin(ang) * 15)
      const p1 = new THREE.Vector3(Math.cos(ang + bend * 0.5) * (len * 0.58), lift * 0.5, Math.sin(ang + bend * 0.5) * (len * 0.58))
      const p2 = new THREE.Vector3(Math.cos(ang + bend) * len, lift, Math.sin(ang + bend) * len)
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2)

      // Tapered flattened tube along the curve.
      const tube = new THREE.TubeGeometry(curve, 16, 2.1, 8, false)
      const tp = tube.attributes.position
      for (let v = 0; v < tp.count; v++) {
        const vx = tp.getX(v)
        const vy = tp.getY(v)
        const vz = tp.getZ(v)
        const dist = Math.hypot(vx, vz)
        const t = Math.max(0, Math.min(1, (dist - 15) / (len - 15)))
        const center = curve.getPoint(t)
        const taper = 1 - 0.72 * t
        tp.setXYZ(
          v,
          center.x + (vx - center.x) * taper,
          center.y + (vy - center.y) * taper * 0.45,
          center.z + (vz - center.z) * taper,
        )
      }
      tube.computeVertexNormals()
      const arm = new THREE.Mesh(tube, procMat)
      arm.userData.part = 'processes'
      procGroup.add(arm)

      // Secondary fine side twig on alternating arms.
      if (i % 2 === 0) {
        const sideAng = ang + bend + (i % 4 === 0 ? 0.42 : -0.42)
        const twigEnd = new THREE.Vector3(
          p1.x + Math.cos(sideAng) * 15,
          p1.y + (rnd() - 0.5) * 2.5,
          p1.z + Math.sin(sideAng) * 15,
        )
        const twigCurve = new THREE.LineCurve3(p1, twigEnd)
        const twigGeo = new THREE.TubeGeometry(twigCurve, 6, 0.75, 6, false)
        const twig = new THREE.Mesh(twigGeo, procMat)
        twig.userData.part = 'processes'
        procGroup.add(twig)
      }

      // 5) Gap-junction contact plaque at each process tip.
      const junc = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 8), juncMat)
      junc.scale.set(1.2, 0.55, 1.2)
      junc.position.copy(p2)
      junc.userData.part = 'junctions'
      juncGroup.add(junc)
    }

    root.add(procGroup, juncGroup)
  },
}

export default keratocyteModel
