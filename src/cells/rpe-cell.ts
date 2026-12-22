import type { CellModel } from '@/contract'
import { cellHexPrism, mulberry32 } from '@/engine/organic'

const model: CellModel = {
  sid: 'rpe-cell',
  title: { uz: "Pigment epiteliotsit", la: "epitheliocytus pigmentosus", en: "RPE cell" },
  size: '≈16 × 14 mkm',
  parts: [
    { id: 'body', name: { uz: "Olti burchakli tana", la: "Corpus hexagonale", en: "Hexagonal body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'microvilli', name: { uz: "Apikal mikrovorsinkalar", la: "Microvilli apicales", en: "Apical microvilli" } },
    { id: 'melanin', name: { uz: "Melanosomalar", la: "Melanosomata", en: "Melanosomes" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'rpe-cell', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'rpe-cell'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellHexPrism({ radius: 44, height: 63 })
    nucleus.translate(0, -13, 0)
    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')

    const random = mulberry32(79)
    for (let i = 0; i < 25; i++) {
      const angle = random() * 2 * Math.PI
      const radius = Math.sqrt(random()) * 28
      const granule = add('melanin', new THREE.SphereGeometry(1.8, 10, 8), 'melanocyte-iris')
      granule.scale.set(0.76, 1.55, 0.8)
      granule.rotation.z = random() * Math.PI
      granule.position.set(radius * Math.cos(angle), 9 + random() * 18, radius * Math.sin(angle))
    }
    for (let i = 0; i < 40; i++) {
      const angle = random() * Math.PI * 2
      const radius = Math.sqrt(random()) * 32
      const height = 10 + random() * 10
      const villus = add('microvilli', new THREE.CapsuleGeometry(1.25, height, 4, 7))
      villus.position.set(radius * Math.cos(angle), 31 + height / 2, radius * Math.sin(angle))
      villus.rotation.z = 0.16 * Math.cos(angle)
    }
  },
}

export default model
