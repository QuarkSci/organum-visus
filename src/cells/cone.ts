// Single-cell 3D model (AG-6): Cone photoreceptor (`cone`).
// Oriented vertically (+Y = outer / RPE side, -Y = inner / OPL pedicle), ~100 units tall.
// Grounded in To'xtayev (pp. 404–405, fig. 11.9) and Ross 8e Ch 24.

import type { CellCtx, CellModel } from '@/contract'

const coneModel: CellModel = {
  sid: 'cone',
  title: {
    uz: 'Kolbacha fotoretseptor hujayrasi',
    la: 'Epitheliocytus conifer (conus)',
    en: 'Cone photoreceptor cell',
  },
  size: '≈ 50–75 × 5–7 mkm',
  parts: [
    {
      id: 'outer-segment',
      name: { uz: 'Konussimon tashqi segment', la: 'Segmentum externum', en: 'Conical outer segment' },
      note: {
        uz: 'Plazmolemma burmalaridan hosil bo‘lgan yarim disklar (yodopsin/fotopsin) bilan to‘ldirilgan konussimon qism.',
        en: 'Tapered conical outer segment formed by continuous infoldings of the plasma membrane containing cone opsin.',
      },
    },
    {
      id: 'cilium',
      name: { uz: "Bog'lovchi kiprikcha", la: 'Cilium connectens', en: 'Connecting cilium' },
      note: {
        uz: 'Tashqi va ichki segmentlarni birlashtiruvchi tor kiprikcha.',
        en: 'Narrow microtubule stalk connecting the inner and outer segments.',
      },
    },
    {
      id: 'inner-segment',
      name: { uz: 'Yo‘g‘on ichki segment (ellipsoid)', la: 'Segmentum internum', en: 'Plump inner segment' },
      note: {
        uz: 'Keng ellipsoid qismida ko‘p mitoxondriyalar va xos lipid tomchisi (To‘xtayev, 404-bet) joylashadi.',
        en: 'Broad ellipsoid packed with mitochondria and a characteristic lipid droplet.',
      },
    },
    {
      id: 'nucleus',
      name: { uz: 'Yirik yadro (OLM ostida)', la: 'Perikaryon et nucleus', en: 'Large nucleus (near OLM)' },
      note: {
        uz: 'Tashqi chegaralovchi membrana (OLM) tagida bir qator bo‘lib joylashadigan yirik oval yadro.',
        en: 'Large pale oval nucleus positioned in a single row directly beneath the outer limiting membrane.',
      },
    },
    {
      id: 'pedicle',
      name: { uz: 'Keng sinaptik pedikula', la: 'Pediculus synapticus', en: 'Broad synaptic pedicle' },
      note: {
        uz: 'Piramidasimon keng terminal o‘simta — bir nechta bipolyar va gorizontal hujayralar bilan sinaps qiladi.',
        en: 'Broad pyramidal terminal footplate making multiple synaptic contacts in the OPL.',
      },
    },
  ],

  build(ctx: CellCtx) {
    const { THREE, root } = ctx

    // 1) Tapered conical outer segment (y: +18 .. +48) with visible membrane infoldings.
    const osCone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 7.2, 28, 22),
      ctx.material('cone-outer-segment', { transparent: true, opacity: 0.48 }),
    )
    osCone.position.set(0, 32, 0)
    osCone.userData.part = 'outer-segment'
    root.add(osCone)

    const foldMat = ctx.material('m-ciliaris')
    const folds = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.9, 18), foldMat, 12)
    const m4 = new THREE.Matrix4()
    const pos = new THREE.Vector3()
    const quat = new THREE.Quaternion()
    const scl = new THREE.Vector3()
    for (let i = 0; i < 12; i++) {
      const t = i / 11
      const r = 6.2 * (1 - t * 0.78)
      pos.set(0, 20 + t * 23, 0)
      scl.set(r, 1, r)
      m4.compose(pos, quat, scl)
      folds.setMatrixAt(i, m4)
    }
    folds.instanceMatrix.needsUpdate = true
    folds.userData.part = 'outer-segment'
    root.add(folds)

    // 2) Connecting cilium (y: +13 .. +19).
    const cilium = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 6.2, 12), ctx.material('connecting-cilium'))
    cilium.position.set(2.8, 16, 0)
    cilium.userData.part = 'cilium'
    root.add(cilium)

    // 3) Plump ellipsoid inner segment (y: -8 .. +14) with mitochondria + lipid droplet.
    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(9.6, 22, 18),
      ctx.material('inner-segment', { transparent: true, opacity: 0.52 }),
    )
    inner.scale.set(1, 1.32, 1)
    inner.position.set(0, 2, 0)
    inner.userData.part = 'inner-segment'
    root.add(inner)

    // Characteristic lipid droplet near apical inner segment.
    const lipid = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12), ctx.material('lens'))
    lipid.position.set(-2.2, 7.2, 1.5)
    lipid.userData.part = 'inner-segment'
    root.add(lipid)

    // Ellipsoid mitochondria bundle.
    const mitoMat = ctx.material('blood')
    const mitos = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1.25, 4.6, 6, 10), mitoMat, 8)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      pos.set(Math.cos(a) * 4.8, -0.5 + (i % 2) * 2.2, Math.sin(a) * 4.8)
      scl.set(1, 1, 1)
      m4.compose(pos, quat, scl)
      mitos.setMatrixAt(i, m4)
    }
    mitos.instanceMatrix.needsUpdate = true
    mitos.userData.part = 'inner-segment'
    root.add(mitos)

    // 4) Large oval nucleus sitting right below inner segment (y: -18).
    const soma = new THREE.Mesh(
      new THREE.SphereGeometry(9.2, 20, 16),
      ctx.material('cone', { transparent: true, opacity: 0.48 }),
    )
    soma.scale.set(1.04, 1.15, 1.04)
    soma.position.set(0, -18, 0)
    soma.userData.part = 'nucleus'
    root.add(soma)

    const nuc = new THREE.Mesh(new THREE.SphereGeometry(7.0, 20, 16), ctx.material('r04-onl'))
    nuc.scale.set(1.0, 1.12, 1.0)
    nuc.position.set(0, -18, 0)
    nuc.userData.part = 'nucleus'
    root.add(nuc)

    // 5) Stout axon + broad pyramidal synaptic pedicle (y: -28 .. -47).
    const axon = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 14, 14), ctx.material('photoreceptor-synapse'))
    axon.position.set(0, -34, 0)
    axon.userData.part = 'pedicle'
    root.add(axon)

    const pedicle = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 11.2, 9.5, 16), ctx.material('photoreceptor-synapse'))
    pedicle.position.set(0, -43.5, 0)
    pedicle.userData.part = 'pedicle'
    root.add(pedicle)
  },
}

export default coneModel
