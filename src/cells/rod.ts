// Single-cell 3D model (AG-6): Rod photoreceptor (`rod`).
// Oriented vertically (+Y = outer / RPE side, -Y = inner / OPL synapse), ~100 units tall.
// Grounded in To'xtayev (pp. 403–405, fig. 11.9) and Ross 8e Ch 24.

import type { CellCtx, CellModel } from '@/contract'

const rodModel: CellModel = {
  sid: 'rod',
  title: {
    uz: 'Tayoqcha fotoretseptor hujayrasi',
    la: 'Epitheliocytus bacillifer (bacillus)',
    en: 'Rod photoreceptor cell',
  },
  size: '≈ 60–100 × 2 mkm',
  parts: [
    {
      id: 'outer-segment',
      name: { uz: 'Tashqi segment (disklar)', la: 'Segmentum externum', en: 'Outer segment (discs)' },
      note: {
        uz: 'Silindrik tashqi segment ichida plazmolemmadan ajralgan 600–1000 ta yopiq rodopsin disklari taxlangan.',
        en: 'Cylindrical outer segment packed with 600–1000 free membrane-bound rhodopsin discs.',
      },
    },
    {
      id: 'cilium',
      name: { uz: "Bog'lovchi kiprikcha", la: 'Cilium connectens', en: 'Connecting cilium' },
      note: {
        uz: 'Tashqi va ichki segmentlarni bog‘lovchi 9×2+0 mikronaychali ingichka bo‘yin.',
        en: 'Slender 9×2+0 microtubule stalk linking the inner and outer segments.',
      },
    },
    {
      id: 'inner-segment',
      name: { uz: 'Ichki segment (ellipsoid)', la: 'Segmentum internum', en: 'Inner segment (ellipsoid)' },
      note: {
        uz: 'Mitoxondriyalarga boy ellipsoid va oqsil sintezi (opsin) kechadigan mioid qismidan iborat.',
        en: 'Contains the mitochondria-rich ellipsoid and protein-synthesising myoid region.',
      },
    },
    {
      id: 'nucleus',
      name: { uz: 'Perikarion va yadro', la: 'Perikaryon et nucleus', en: 'Perikaryon & nucleus' },
      note: {
        uz: 'Tashqi yadro qavatida (ONL) zich geteroxromatinli kichik yumaloq yadro joylashadi.',
        en: 'Compact, densely heterochromatic spherical nucleus located in the outer nuclear layer (ONL).',
      },
    },
    {
      id: 'synapse',
      name: { uz: 'Sinaptik sferula', la: 'Spherula synaptica', en: 'Synaptic spherule' },
      note: {
        uz: 'Tashqi to‘r qavatida (OPL) bipolyar va gorizontal hujayralar bilan triada sinaps hosil qiluvchi tuguncha.',
        en: 'Small invaginated synaptic bulb in the OPL contacting bipolar and horizontal cell processes.',
      },
    },
  ],

  build(ctx: CellCtx) {
    const { THREE, root } = ctx

    // 1) Cylindrical outer segment (y: +14 .. +48) — translucent sheath + stacked rhodopsin discs.
    const osSheath = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.6, 33, 20),
      ctx.material('rod-outer-segment', { transparent: true, opacity: 0.44 }),
    )
    osSheath.position.set(0, 31.5, 0)
    osSheath.userData.part = 'outer-segment'
    root.add(osSheath)

    const discMat = ctx.material('r04-onl')
    const discGeo = new THREE.CylinderGeometry(4.8, 4.8, 0.9, 18)
    const discs = new THREE.InstancedMesh(discGeo, discMat, 16)
    const m4 = new THREE.Matrix4()
    for (let i = 0; i < 16; i++) {
      m4.makeTranslation(0, 16.6 + i * 1.95, 0)
      discs.setMatrixAt(i, m4)
    }
    discs.instanceMatrix.needsUpdate = true
    discs.userData.part = 'outer-segment'
    root.add(discs)

    // 2) Connecting cilium (offset eccentrically, y: +9 .. +15).
    const cilium = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 6.5, 12), ctx.material('connecting-cilium'))
    cilium.position.set(2.3, 12.2, 0)
    cilium.userData.part = 'cilium'
    root.add(cilium)

    // 3) Inner segment (y: -12 .. +10): ellipsoid + mitochondria cluster.
    const isMat = ctx.material('inner-segment', { transparent: true, opacity: 0.56 })
    const innerSeg = new THREE.Mesh(new THREE.CapsuleGeometry(5.2, 12, 10, 18), isMat)
    innerSeg.position.set(0, -1, 0)
    innerSeg.userData.part = 'inner-segment'
    root.add(innerSeg)

    const mitoMat = ctx.material('m-ciliaris')
    const mitoGeo = new THREE.CapsuleGeometry(1.15, 4.2, 6, 10)
    const mitos = new THREE.InstancedMesh(mitoGeo, mitoMat, 7)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2
      const r = i === 0 ? 0 : 2.7
      m4.makeTranslation(Math.cos(a) * r, 2.5 + (i % 2) * 1.4, Math.sin(a) * r)
      mitos.setMatrixAt(i, m4)
    }
    mitos.instanceMatrix.needsUpdate = true
    mitos.userData.part = 'inner-segment'
    root.add(mitos)

    // Outer fiber connecting inner segment to perikaryon.
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 11, 12), ctx.material('rod'))
    stalk.position.set(0, -15, 0)
    stalk.userData.part = 'nucleus'
    root.add(stalk)

    // 4) Perikaryon & compact dark nucleus (y: -25).
    const soma = new THREE.Mesh(
      new THREE.SphereGeometry(7.2, 20, 16),
      ctx.material('rod', { transparent: true, opacity: 0.5 }),
    )
    soma.scale.set(1, 1.12, 1)
    soma.position.set(0, -25.5, 0)
    soma.userData.part = 'nucleus'
    root.add(soma)

    const nuc = new THREE.Mesh(new THREE.SphereGeometry(5.6, 20, 16), ctx.material('r04-onl'))
    nuc.scale.set(0.98, 1.08, 0.98)
    nuc.position.set(0, -25.5, 0)
    nuc.userData.part = 'nucleus'
    root.add(nuc)

    // 5) Slender inner axon + synaptic spherule (y: -33 .. -48).
    const axon = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.05, 14, 12), ctx.material('photoreceptor-synapse'))
    axon.position.set(0, -39, 0)
    axon.userData.part = 'synapse'
    root.add(axon)

    const spherule = new THREE.Mesh(new THREE.SphereGeometry(4.6, 18, 14), ctx.material('photoreceptor-synapse'))
    spherule.scale.set(1.05, 0.92, 1.05)
    spherule.position.set(0, -47, 0)
    spherule.userData.part = 'synapse'
    root.add(spherule)
  },
}

export default rodModel
