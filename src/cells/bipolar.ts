// Single-cell 3D model (AG-6): Retinal bipolar neuron (`bipolar`).
// Oriented vertically (+Y = apical OPL dendrites, center = INL soma, -Y = IPL axon terminal), ~100 units tall.
// Grounded in To'xtayev (pp. 405–406) and Ross 8e Ch 24.

import type { CellCtx, CellModel } from '@/contract'

const bipolarModel: CellModel = {
  sid: 'bipolar',
  title: {
    uz: 'Bipolyar neyron',
    la: 'Neuronum bipolare retinae',
    en: 'Retinal bipolar neuron',
  },
  size: '≈ 45–65 × 8–10 mkm',
  parts: [
    {
      id: 'dendrites',
      name: { uz: 'Tashqi dendritlar (OPL)', la: 'Dendrita (OPL)', en: 'Apical dendrites (OPL)' },
      note: {
        uz: 'Tashqi to‘r qavatida tayoqcha (15–20 ta) yoki kolbacha (1:1) fotoretseptorlardan signal qabul qiladi.',
        en: 'Branch in the outer plexiform layer to synapse with rod spherules or cone pedicles.',
      },
    },
    {
      id: 'soma',
      name: { uz: 'Oval neyron tanasi (INL)', la: 'Perikaryon (INL)', en: 'Oval cell body (INL)' },
      note: {
        uz: 'Ichki yadro qavatining markaziy qismida joylashgan ikki qutbli neyron tanasi.',
        en: 'Spindle-to-oval perikaryon residing in the inner nuclear layer (INL).',
      },
    },
    {
      id: 'nucleus',
      name: { uz: 'Yadro', la: 'Nucleus', en: 'Nucleus' },
      note: {
        uz: 'Sitoplazma yupqa halqasi bilan o‘ralgan yirik yumaloq-oval yadro.',
        en: 'Large round-to-oval nucleus surrounded by a thin rim of perinuclear cytoplasm.',
      },
    },
    {
      id: 'axon',
      name: { uz: 'Vertikal akson', la: 'Axon', en: 'Descending axon' },
      note: {
        uz: 'Qo‘zg‘alishni vertikal yo‘l bo‘ylab ichki to‘r qavatiga (IPL) o‘tkazadi.',
        en: 'Relays graded visual signals radially into the inner plexiform layer (IPL).',
      },
    },
    {
      id: 'terminal',
      name: { uz: 'Sinaptik shoxlanish (IPL)', la: 'Telodendron (IPL)', en: 'Synaptic arbor (IPL)' },
      note: {
        uz: 'Ichki to‘r qavatida ganglionar va amakrin hujayralar bilan diada sinapslar hosil qiladi.',
        en: 'Forms dyad synapses with ganglion cell dendrites and amacrine processes in the IPL.',
      },
    },
  ],

  build(ctx: CellCtx) {
    const { THREE, root } = ctx
    const bodyMat = ctx.material('bipolar', { transparent: true, opacity: 0.56 })
    const procMat = ctx.material('r05-opl')

    // 1) Central oval soma + nucleus (y: 0).
    const soma = new THREE.Mesh(new THREE.SphereGeometry(12, 22, 18), bodyMat)
    soma.scale.set(0.92, 1.35, 0.92)
    soma.userData.part = 'soma'
    root.add(soma)

    const nuc = new THREE.Mesh(new THREE.SphereGeometry(8.2, 20, 16), ctx.material('r06-inl'))
    nuc.scale.set(0.95, 1.15, 0.95)
    nuc.userData.part = 'nucleus'
    root.add(nuc)

    // 2) Apical dendritic stem + 5 OPL branches (y: +14 .. +48).
    const dendStem = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.0, 16, 12), procMat)
    dendStem.position.set(0, 22, 0)
    dendStem.userData.part = 'dendrites'
    root.add(dendStem)

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.25
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 28, 0),
        new THREE.Vector3(Math.cos(a) * 14, 38, Math.sin(a) * 14),
        new THREE.Vector3(Math.cos(a) * 24, 47, Math.sin(a) * 24),
      )
      const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 1.35, 8, false), procMat)
      branch.userData.part = 'dendrites'
      root.add(branch)
    }

    // 3) Descending axon (y: -14 .. -38).
    const axon = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.6, 24, 12), procMat)
    axon.position.set(0, -26, 0)
    axon.userData.part = 'axon'
    root.add(axon)

    // 4) IPL terminal arbor + synaptic boutons (y: -36 .. -49).
    const termMat = ctx.material('r07-ipl')
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6
      const end = new THREE.Vector3(Math.cos(a) * 16, -47, Math.sin(a) * 16)
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, -36, 0),
        new THREE.Vector3(Math.cos(a) * 9, -43, Math.sin(a) * 9),
        end,
      )
      const twig = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 1.15, 8, false), termMat)
      twig.userData.part = 'terminal'
      root.add(twig)

      const bouton = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 10), termMat)
      bouton.position.copy(end)
      bouton.userData.part = 'terminal'
      root.add(bouton)
    }
  },
}

export default bipolarModel
