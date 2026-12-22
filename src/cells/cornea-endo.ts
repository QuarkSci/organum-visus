import type { CellModel } from '@/contract'
import { cellHexPrism } from '@/engine/organic'

const model: CellModel = {
  sid: 'cornea-endo',
  title: { uz: "Orqa epiteliy (\"endoteliy\")", la: "epithelium posterius corneae", en: "Corneal endothelium" },
  size: '≈18–20 × 4–5 mkm',
  parts: [
    { id: 'body', name: { uz: "Olti burchakli tana", la: "Corpus hexagonale", en: "Hexagonal body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'mitochondria', name: { uz: "Mitoxondriyalar", la: "Mitochondria", en: "Mitochondria" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'cornea-endo', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'cornea-endo'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellHexPrism({ radius: 50, height: 23 })

    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')

    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5
      const organelle = add('mitochondria', new THREE.CapsuleGeometry(2, 6, 4, 8), 'm-ciliaris')
      organelle.position.set(27 * Math.cos(angle), -3 + 2 * Math.sin(angle), 27 * Math.sin(angle))
      organelle.rotation.z = 0.45 * Math.cos(angle)
    }
  },
}

export default model
