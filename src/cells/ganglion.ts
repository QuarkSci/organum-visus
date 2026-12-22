// Single-cell 3D model (AG-6): Retinal ganglion neuron (`ganglion`).
// Large multipolar neuron: IPL dendritic arbor (+Y), GCL soma + euchromatic nucleus + Nissl bodies,
// and long unmyelinated axon sweeping horizontally along +X in NFL toward the optic disc.
// Grounded in To'xtayev (pp. 406–407) and Ross 8e Ch 24.

import type { CellCtx, CellModel } from '@/contract'

const ganglionModel: CellModel = {
  sid: 'ganglion',
  title: {
    uz: 'Ganglionar (multipolyar) neyron',
    la: 'Neuronum ganglionare retinae',
    en: 'Retinal ganglion neuron',
  },
  size: '≈ 15–30 mkm (tana)',
  parts: [
    {
      id: 'dendrites',
      name: { uz: 'Dendritik daraxt (IPL)', la: 'Arbor dendritica', en: 'Dendritic arbor (IPL)' },
      note: {
        uz: 'Ichki to‘r qavatida (IPL) bipolyar va amakrin neyronlardan ko‘plab sinaptik impulslar qabul qiladi.',
        en: 'Richly branched dendritic tree receiving synaptic input from bipolar and amacrine cells in the IPL.',
      },
    },
    {
      id: 'soma',
      name: { uz: 'Yirik multipolyar tana', la: 'Perikaryon', en: 'Large multipolar soma' },
      note: {
        uz: 'To‘r pardaning eng yirik neyroni — ganglionar qavatda (GCL) joylashadi.',
        en: 'Largest neuron of the retina, situated in the ganglion cell layer (GCL).',
      },
    },
    {
      id: 'nucleus',
      name: { uz: 'Euxromatik yadro va yadrocha', la: 'Nucleus et nucleolus', en: 'Euchromatic nucleus & nucleolus' },
      note: {
        uz: 'Och bo‘yaluvchi yirik yadro markazida aniq yadrocha (nucleolus) ko‘rinadi.',
        en: 'Large pale vesicular nucleus with a prominent central nucleolus.',
      },
    },
    {
      id: 'nissl',
      name: { uz: 'Nissl tanachalari (donador ET)', la: 'Substantia chromatophilica', en: 'Nissl bodies (rough ER)' },
      note: {
        uz: 'Bazofil xromatofil modda — uzun akson uchun uzluksiz oqsil sintezi markazi.',
        en: 'Prominent basophilic rough ER stacks supporting metabolism along the long optic nerve axon.',
      },
    },
    {
      id: 'axon',
      name: { uz: 'Mielinsiz akson (NFL → n. opticus)', la: 'Axon (stratum neurofibrarum)', en: 'Unmyelinated axon (NFL)' },
      note: {
        uz: 'Nerv tolalari qavatida gorizontal burilib ko‘ruv nervi diskiga yo‘naladi (g‘alvirsimon plastinkadan keyin mielinlanadi).',
        en: 'Sweeps horizontally through the nerve fiber layer toward the optic disc, becoming myelinated past the lamina cribrosa.',
      },
    },
  ],

  build(ctx: CellCtx) {
    const { THREE, root } = ctx

    // 1) Large multipolar soma at (-12, -8, 0).
    const somaPos = new THREE.Vector3(-12, -8, 0)
    const soma = new THREE.Mesh(
      new THREE.SphereGeometry(16, 24, 18),
      ctx.material('ganglion', { transparent: true, opacity: 0.48 }),
    )
    soma.scale.set(1.06, 1.0, 0.98)
    soma.position.copy(somaPos)
    soma.userData.part = 'soma'
    root.add(soma)

    // 2) Large pale nucleus + dark nucleolus.
    const nuc = new THREE.Mesh(
      new THREE.SphereGeometry(9.2, 20, 16),
      ctx.material('r08-gcl', { transparent: true, opacity: 0.65 }),
    )
    nuc.position.copy(somaPos)
    nuc.userData.part = 'nucleus'
    root.add(nuc)

    const nucleolus = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 12), ctx.material('r04-onl'))
    nucleolus.position.set(somaPos.x + 1.5, somaPos.y + 1, somaPos.z + 1)
    nucleolus.userData.part = 'nucleus'
    root.add(nucleolus)

    // 3) Perinuclear Nissl bodies (rough ER clumps).
    const nisslMat = ctx.material('r06-inl')
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3
      const chunk = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), nisslMat)
      chunk.scale.set(1.4, 0.7, 0.9)
      chunk.position.set(somaPos.x + Math.cos(a) * 11.2, somaPos.y - 2 + (i % 2) * 3.5, somaPos.z + Math.sin(a) * 10.5)
      chunk.userData.part = 'nissl'
      root.add(chunk)
    }

    // 4) Rich dendritic arbor rising into IPL (+Y).
    const dendMat = ctx.material('r07-ipl')
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2
      const p0 = new THREE.Vector3(somaPos.x + Math.cos(a) * 10, somaPos.y + 10, somaPos.z + Math.sin(a) * 10)
      const p1 = new THREE.Vector3(somaPos.x + Math.cos(a) * 20, somaPos.y + 28, somaPos.z + Math.sin(a) * 20)
      const p2 = new THREE.Vector3(somaPos.x + Math.cos(a + 0.22) * 32, somaPos.y + 42, somaPos.z + Math.sin(a + 0.22) * 32)
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2)
      const dMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 1.55, 8, false), dendMat)
      dMesh.userData.part = 'dendrites'
      root.add(dMesh)

      const twigEnd = new THREE.Vector3(p1.x + Math.cos(a - 0.5) * 15, p1.y + 14, p1.z + Math.sin(a - 0.5) * 15)
      const twig = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p1, twigEnd), 6, 1.0, 6, false), dendMat)
      twig.userData.part = 'dendrites'
      root.add(twig)
    }

    // 5) Unmyelinated axon curving downward from soma then horizontally toward +X (optic disc).
    const axMat = ctx.material('r09-nfl')
    const axCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(somaPos.x + 2, somaPos.y - 14, 0),
      new THREE.Vector3(somaPos.x + 12, somaPos.y - 26, 2),
      new THREE.Vector3(somaPos.x + 34, somaPos.y - 28, 0),
      new THREE.Vector3(somaPos.x + 62, somaPos.y - 27, -2),
    ])
    const axon = new THREE.Mesh(new THREE.TubeGeometry(axCurve, 24, 1.75, 10, false), axMat)
    axon.userData.part = 'axon'
    root.add(axon)
  },
}

export default ganglionModel
