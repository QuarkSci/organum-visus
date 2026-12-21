import type { CellModel } from '@/contract'
import { cellCuboidal } from '@/engine/organic'

const model: CellModel = {
  sid: 'lens-epi',
  title: { uz: "Subkapsulyar epiteliy", la: "epithelium lentis", en: "Subcapsular epithelium" },
  size: '≈10–14 mkm',
  parts: [
    { id: 'body', name: { uz: "Kubsimon epiteliotsit", la: "Epitheliocytus cuboideus", en: "Cuboidal epithelial cell" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'basal', name: { uz: "Kapsulaga qaragan bazal yuza", la: "Facies basalis", en: "Capsule-facing basal surface" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'lens-epi', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'lens-epi'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellCuboidal({ size: 90 })
    const positions = body.attributes.position
    for (let i = 0; i < positions.count; i++) {
      positions.setY(i, Math.max(-30, positions.getY(i)))
    }
    body.computeVertexNormals()
    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')
    const basal = add('basal', new THREE.CylinderGeometry(32, 32, 1.3, 24), 'lens-capsule')
    basal.position.y = -30
  },
}

export default model
