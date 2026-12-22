// Single-cell 3D model (AG-6): Retinal amacrine neuron (`amacrine`).
// Axonless piriform neuron sitting at inner INL (+Y) with a wide IPL dendritic fan (-Y), ~100 units span.
// Grounded in To'xtayev (p. 407) and Ross 8e Ch 24.

import type { CellCtx, CellModel } from '@/contract'

const amacrineModel: CellModel = {
  sid: 'amacrine',
  title: {
    uz: 'Amakrin (aksonsiz) neyron',
    la: 'Neuronum amacrinum',
    en: 'Retinal amacrine neuron',
  },
  size: '≈ 10–14 mkm (tana) · 80–200 mkm (o‘simtalar)',
  parts: [
    {
      id: 'soma',
      name: { uz: 'Noksimon tana (INL)', la: 'Perikaryon piriforme', en: 'Piriform soma (INL)' },
      note: {
        uz: 'Ichki yadro qavatining ichki chetida joylashgan noksimon (aksonsiz) neyron tanasi.',
        en: 'Pear-shaped axonless soma residing along the inner margin of the inner nuclear layer.',
      },
    },
    {
      id: 'nucleus',
      name: { uz: 'Yirik yumaloq yadro', la: 'Nucleus', en: 'Large round nucleus' },
      note: {
        uz: 'Euxromatik yumaloq yadro hujayra tanasining katta qismini egallaydi.',
        en: 'Large pale round nucleus occupying most of the piriform cell body.',
      },
    },
    {
      id: 'stem',
      name: { uz: 'Boshlang‘ich o‘simta', la: 'Truncus primarius', en: 'Primary dendritic stem' },
      note: {
        uz: 'Tanadan ichki to‘r qavatiga (IPL) tushuvchi yagona yo‘g‘on o‘simta (haqiqiy aksoni yo‘q).',
        en: 'Single stout stem descending into the IPL before branching — no true axon is present.',
      },
    },
    {
      id: 'plexus',
      name: { uz: 'IPL dendritik to‘ri', la: 'Plexus dendriticus (IPL)', en: 'IPL dendritic plexus' },
      note: {
        uz: 'Bipolyar va ganglionar neyronlar o‘rtasida lateral modulyatsiya va harakat sezgisini boshqaradi.',
        en: 'Broad lateral arbor mediating temporal integration and directional modulation in the IPL.',
      },
    },
  ],

  build(ctx: CellCtx) {
    const { THREE, root } = ctx

    // 1) Piriform soma at top (y: +22).
    const soma = new THREE.Mesh(
      new THREE.SphereGeometry(13.5, 22, 18),
      ctx.material('amacrine', { transparent: true, opacity: 0.54 }),
    )
    soma.scale.set(1, 1.18, 1)
    soma.position.set(0, 22, 0)
    soma.userData.part = 'soma'
    root.add(soma)

    // 2) Large round nucleus.
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(9.2, 20, 16), ctx.material('r06-inl'))
    nuc.position.set(0, 23, 0)
    nuc.userData.part = 'nucleus'
    root.add(nuc)

    // 3) Single stout primary descending stem (y: +8 .. -10).
    const stemMat = ctx.material('r07-ipl')
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 2.6, 18, 14), stemMat)
    stem.position.set(0, 0, 0)
    stem.userData.part = 'stem'
    root.add(stem)

    // 4) Wide stratified IPL dendritic plexus (7 radiating branches + secondary twigs, y: -8 .. -32).
    const plexMat = ctx.material('r05-opl')
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.15
      const r1 = 22 + (i % 2) * 5
      const r2 = 44 + (i % 3) * 5
      const yEnd = -24 - (i % 2) * 7
      const p0 = new THREE.Vector3(0, -8, 0)
      const p1 = new THREE.Vector3(Math.cos(a) * r1, -18, Math.sin(a) * r1)
      const p2 = new THREE.Vector3(Math.cos(a + 0.18) * r2, yEnd, Math.sin(a + 0.18) * r2)
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2)
      const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 1.35, 8, false), plexMat)
      branch.userData.part = 'plexus'
      root.add(branch)

      // Secondary varicose twig.
      const subEnd = new THREE.Vector3(
        p1.x + Math.cos(a - 0.55) * 18,
        yEnd - 4,
        p1.z + Math.sin(a - 0.55) * 18,
      )
      const twig = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p1, subEnd), 6, 0.9, 6, false), plexMat)
      twig.userData.part = 'plexus'
      root.add(twig)
    }
  },
}

export default amacrineModel
