import type { CellModel } from '@/contract'
import { cellColumnar, mulberry32 } from '@/engine/organic'

const model: CellModel = {
  sid: 'ciliary-pig-epi',
  title: { uz: "Kiprikli tananing pigmentli epiteliysi", la: "epithelium pigmentosum corporis ciliaris", en: "Pigmented ciliary epithelium" },
  size: '',
  parts: [
    { id: 'body', name: { uz: "Pigmentli ustunsimon tana", la: "Corpus columnare pigmentosum", en: "Pigmented columnar body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'melanin', name: { uz: "Melanosomalar", la: "Melanosomata", en: "Melanosomes" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'ciliary-pig-epi', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'ciliary-pig-epi'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellColumnar({ radius: 32, height: 96 })

    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')

    const random = mulberry32(79)
    for (let i = 0; i < 35; i++) {
      const angle = random() * 2 * Math.PI
      const radius = Math.sqrt(random()) * 22
      const granule = add('melanin', new THREE.SphereGeometry(1.8, 10, 8), 'melanocyte-iris')
      granule.scale.set(0.76, 1.55, 0.8)
      granule.rotation.z = random() * Math.PI
      granule.position.set(radius * Math.cos(angle), 5 + random() * 25, radius * Math.sin(angle))
    }
  },
}

export default model
