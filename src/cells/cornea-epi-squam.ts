import type { CellModel } from '@/contract'
import { cellSquamous, mulberry32 } from '@/engine/organic'

const model: CellModel = {
  sid: 'cornea-epi-squam',
  title: { uz: "Yuza yassi hujayralar", la: "cellulae squamosae", en: "Superficial squamous cells" },
  size: '≈40–50 × 5 mkm',
  parts: [
    { id: 'body', name: { uz: "Yassi hujayra tanasi", la: "Corpus planum", en: "Flattened cell body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'microvilli', name: { uz: "Apikal mikrovorsinkalar", la: "Microvilli apicales", en: "Apical microvilli" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'cornea-epi-squam', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'cornea-epi-squam'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellSquamous({ radius: 45, height: 10 })

    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')
    const random = mulberry32(388)
    for (let i = 0; i < 42; i++) {
      const angle = random() * 2 * Math.PI
      const r = Math.sqrt(random()) * 0.90
      const villus = add('microvilli', new THREE.CapsuleGeometry(0.65, 2, 3, 6))
      villus.position.set(51.75 * r * Math.cos(angle), 5 * Math.sqrt(1 - r * r) + 1, 41.4 * r * Math.sin(angle))
    }
  },
}

export default model
