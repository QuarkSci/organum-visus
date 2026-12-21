import type { CellModel } from '@/contract'
import { cellColumnar } from '@/engine/organic'

const model: CellModel = {
  sid: 'cornea-epi-basal',
  title: { uz: "Bazal (germinativ) hujayralar", la: "cellulae basales", en: "Basal cells" },
  size: 'Ø 10–15 mkm',
  parts: [
    { id: 'body', name: { uz: "Ustunsimon tana", la: "Corpus columnare", en: "Columnar body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'base', name: { uz: "Bazal yuza", la: "Facies basalis", en: "Basal surface" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'cornea-epi-basal', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'cornea-epi-basal'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellColumnar({ radius: 26, height: 96 })
    // Flatten the basal pole where it attaches to the basement membrane.
    const positions = body.attributes.position
    for (let i = 0; i < positions.count; i++) {
      positions.setY(i, Math.max(-35, positions.getY(i)))
    }
    body.computeVertexNormals()
    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')
    const base = add('base', new THREE.CylinderGeometry(18, 17, 1.8, 20), 'bowman')
    base.position.y = -35
  },
}

export default model
