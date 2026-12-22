// Single-cell 3D model (AG-6): Retinal horizontal neuron (`horizontal`).
// Oriented horizontally along X–Z (spans ~100 units laterally in OPL/outer INL).
// Grounded in To'xtayev (p. 407) and Ross 8e Ch 24.

import type { CellCtx, CellModel } from '@/contract'

const horizontalModel: CellModel = {
  sid: 'horizontal',
  title: {
    uz: 'Gorizontal neyron',
    la: 'Neuronum horizontale',
    en: 'Retinal horizontal neuron',
  },
  size: '≈ 12 × 60–150 mkm (o‘simtalari bilan)',
  parts: [
    {
      id: 'soma',
      name: { uz: 'Yassi neyron tanasi', la: 'Perikaryon', en: 'Flattened soma' },
      note: {
        uz: 'Ichki yadro qavatining (INL) tashqi chetida joylashgan gorizontal yo‘nalgan tana.',
        en: 'Flattened soma positioned along the outer border of the inner nuclear layer (INL).',
      },
    },
    {
      id: 'nucleus',
      name: { uz: 'Oval yadro', la: 'Nucleus', en: 'Oval nucleus' },
      note: {
        uz: 'Yorqin, gorizontal cho‘zilgan oval yadro.',
        en: 'Pale, horizontally elongated oval nucleus.',
      },
    },
    {
      id: 'dendrites',
      name: { uz: 'Lateral dendritlar', la: 'Dendrita horizontalia', en: 'Lateral dendrites' },
      note: {
        uz: 'Tashqi to‘r qavatida qo‘shni kolbacha pedikulalari bilan aloqa o‘rnatuvchi qisqa shoxli o‘simtalar.',
        en: 'Radiating lateral dendrites synapsing with neighbouring cone pedicles in the OPL.',
      },
    },
    {
      id: 'axon',
      name: { uz: 'Uzun gorizontal akson', la: 'Axon horizontale', en: 'Long horizontal axon' },
      note: {
        uz: 'Uzoq masofadagi tayoqchalar va bipolyarlar o‘rtasida lateral tormozlanishni (kontrastni) ta’minlaydi.',
        en: 'Extends laterally in the OPL to mediate lateral inhibition and contrast enhancement.',
      },
    },
  ],

  build(ctx: CellCtx) {
    const { THREE, root } = ctx

    // 1) Flattened soma offset slightly toward -X so the long axon extends to +X.
    const soma = new THREE.Mesh(
      new THREE.SphereGeometry(12.5, 22, 16),
      ctx.material('horizontal', { transparent: true, opacity: 0.54 }),
    )
    soma.scale.set(1.25, 0.72, 1.05)
    soma.position.set(-16, 0, 0)
    soma.userData.part = 'soma'
    root.add(soma)

    // 2) Oval nucleus.
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(8.2, 18, 14), ctx.material('r06-inl'))
    nuc.scale.set(1.25, 0.68, 0.95)
    nuc.position.set(-16, 0.4, 0)
    nuc.userData.part = 'nucleus'
    root.add(nuc)

    // 3) 5 radiating lateral dendrites around the soma (curving slightly +Y into OPL).
    const dendMat = ctx.material('r05-opl')
    const dendAngles = [1.4, 2.2, 3.05, 3.9, 4.8]
    for (let i = 0; i < dendAngles.length; i++) {
      const a = dendAngles[i]
      const len = 26 + (i % 2) * 8
      const p0 = new THREE.Vector3(-16 + Math.cos(a) * 10, 0, Math.sin(a) * 10)
      const p1 = new THREE.Vector3(-16 + Math.cos(a) * (len * 0.6), 4.5, Math.sin(a) * (len * 0.6))
      const p2 = new THREE.Vector3(-16 + Math.cos(a) * len, 7.5, Math.sin(a) * len)
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2)
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 1.45, 8, false), dendMat)
      m.userData.part = 'dendrites'
      root.add(m)
    }

    // 4) Long horizontal axon extending along +X with a terminal arborization.
    const axonMat = ctx.material('r07-ipl')
    const axCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4, 0, 0),
      new THREE.Vector3(14, 2.5, 3.5),
      new THREE.Vector3(32, 1.5, -2.5),
      new THREE.Vector3(46, 3.5, 1),
    ])
    const axon = new THREE.Mesh(new THREE.TubeGeometry(axCurve, 20, 1.3, 8, false), axonMat)
    axon.userData.part = 'axon'
    root.add(axon)

    // Terminal bush at the far +X end of the axon.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4
      const end = new THREE.Vector3(46 + Math.cos(a) * 8, 8.5, 1 + Math.sin(a) * 8)
      const twig = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(46, 3.5, 1), end), 6, 0.85, 6, false),
        axonMat,
      )
      twig.userData.part = 'axon'
      root.add(twig)
    }
  },
}

export default horizontalModel
