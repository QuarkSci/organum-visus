// Single-cell 3D model (AG-6): Müller radial glial cell (`muller`).
// Spans the entire neural retina thickness from OLM (+Y) to ILM (-Y), ~100 units tall.
// Grounded in To'xtayev (pp. 407–408) and Ross 8e Ch 24.

import type { CellCtx, CellModel } from '@/contract'

const mullerModel: CellModel = {
  sid: 'muller',
  title: {
    uz: 'Myuller radial gliotsiti',
    la: 'Gliocytus radialis (cellula Mülleri)',
    en: 'Müller radial glial cell',
  },
  size: '≈ 250–320 mkm (OLM dan ILM gacha)',
  parts: [
    {
      id: 'microvilli',
      name: { uz: 'Apikal mikrovorsinkalar (OLM)', la: 'Microvilli apicales', en: 'Apical microvilli (OLM)' },
      note: {
        uz: 'Fotoretseptorlar bilan birikib tashqi chegaralovchi membranani (OLM) hosil qiladi va fotoretseptorlar orasiga kiradi.',
        en: 'Project beyond the outer limiting membrane (OLM) junctional complexes between photoreceptor inner segments.',
      },
    },
    {
      id: 'trunk',
      name: { uz: 'Radial tayanch poyasi', la: 'Processus radialis', en: 'Radial glial column' },
      note: {
        uz: 'To‘r pardaning barcha qavatlaridan o‘tib mexanik tayanch, K⁺ buferi va glikogen zaxirasini ta’minlaydi.',
        en: 'Spans the entire thickness of the neural retina providing structural, metabolic, and K⁺-buffering support.',
      },
    },
    {
      id: 'nucleus',
      name: { uz: 'Burchakli yadro (INL)', la: 'Nucleus (INL)', en: 'Angular nucleus (INL)' },
      note: {
        uz: 'Ichki yadro qavatida joylashgan cho‘ziq, qirrali yadro.',
        en: 'Elongated polygonal nucleus located in the inner nuclear layer (INL).',
      },
    },
    {
      id: 'wings',
      name: { uz: 'Yon qanotsimon o‘simtalar', la: 'Processus laterales', en: 'Lateral wing processes' },
      note: {
        uz: 'Neyron tanalari va sinapslarni o‘rab, izolyatsiya va trofik ta’minot beradi.',
        en: 'Sheet-like lateral expansions wrapping neighbouring neuronal somata and synapses.',
      },
    },
    {
      id: 'endfoot',
      name: { uz: 'Ichki konusimon oyoqcha (ILM)', la: 'Pes internus (ILM)', en: 'Conical vitreal endfoot (ILM)' },
      note: {
        uz: 'Kengaygan konusimon asoslari birlashib ichki chegaralovchi membranani (ILM) hosil qiladi.',
        en: 'Flared conical footplates uniting with the basal lamina to form the inner limiting membrane (ILM).',
      },
    },
  ],

  build(ctx: CellCtx) {
    const { THREE, root } = ctx
    const gliaMat = ctx.material('muller', { transparent: true, opacity: 0.78 })

    // 1) Central radial column spanning y: -42 .. +42.
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 82, 16), gliaMat)
    trunk.userData.part = 'trunk'
    root.add(trunk)

    // 2) OLM junctional ring + apical microvilli tuft (y: +41 .. +50).
    const olmRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.9, 10, 20), ctx.material('r03-olm'))
    olmRing.rotation.x = Math.PI / 2
    olmRing.position.set(0, 41, 0)
    olmRing.userData.part = 'microvilli'
    root.add(olmRing)

    const mvMat = ctx.material('r03-olm')
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const mv = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 9, 8), mvMat)
      mv.position.set(Math.cos(a) * 2.6, 45.5, Math.sin(a) * 2.6)
      mv.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18)
      mv.userData.part = 'microvilli'
      root.add(mv)
    }

    // 3) INL soma bulge + elongated angular nucleus (y: +4).
    const bulge = new THREE.Mesh(
      new THREE.SphereGeometry(7.2, 18, 14),
      ctx.material('muller', { transparent: true, opacity: 0.5 }),
    )
    bulge.scale.set(1.05, 1.45, 0.95)
    bulge.position.set(0, 4, 0)
    bulge.userData.part = 'nucleus'
    root.add(bulge)

    const nuc = new THREE.Mesh(new THREE.DodecahedronGeometry(5.2, 0), ctx.material('r06-inl'))
    nuc.scale.set(0.85, 1.38, 0.85)
    nuc.position.set(0, 4, 0)
    nuc.userData.part = 'nucleus'
    root.add(nuc)

    // 4) Lateral wing-like processes in ONL, OPL, IPL zones.
    const wingMat = ctx.material('r05-opl', { transparent: true, opacity: 0.76 })
    const wingY = [24, 14, -12, -24]
    for (let i = 0; i < wingY.length; i++) {
      for (let side = 0; side < 3; side++) {
        const a = (side / 3) * Math.PI * 2 + i * 0.7
        const wing = new THREE.Mesh(new THREE.ConeGeometry(3.2, 13, 6), wingMat)
        wing.rotation.z = -Math.PI / 2
        wing.scale.set(1, 1, 0.45)
        wing.position.set(Math.cos(a) * 8.5, wingY[i], Math.sin(a) * 8.5)
        wing.rotation.y = -a
        wing.userData.part = 'wings'
        root.add(wing)
      }
    }

    // 5) Conical vitreal endfoot forming ILM (y: -38 .. -50).
    const endfoot = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 15.5, 12, 18), ctx.material('r10-ilm'))
    endfoot.position.set(0, -44, 0)
    endfoot.userData.part = 'endfoot'
    root.add(endfoot)
  },
}

export default mullerModel
