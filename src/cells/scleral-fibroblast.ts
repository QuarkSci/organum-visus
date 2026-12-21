import type { CellModel } from '@/contract'
import { cellSpindle } from '@/engine/organic'

const model: CellModel = {
  sid: 'scleral-fibroblast',
  title: { uz: "Sklera fibroblasti", la: "fibroblastus sclerae", en: "Scleral fibroblast" },
  size: '',
  parts: [
    { id: 'body', name: { uz: "Yassi duksimon tana", la: "Corpus fusiforme", en: "Flattened spindle body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'rer', name: { uz: "Donador endoplazmatik to‘r", la: "Reticulum endoplasmicum granulosum", en: "Rough endoplasmic reticulum" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'scleral-fibroblast', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'scleral-fibroblast'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellSpindle({ length: 100, radius: 12 })

    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')
    for (let i = 0; i < 4; i++) {
      const cisterna = add('rer', new THREE.SphereGeometry(1, 16, 8), 'm-ciliaris')
      cisterna.scale.set(10 - i, 0.45, 2.6)
      cisterna.position.set(17, i - 1.5, 2)
    }
  },
}

export default model
