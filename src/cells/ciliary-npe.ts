import type { CellModel } from '@/contract'
import { cellCuboidal } from '@/engine/organic'

const model: CellModel = {
  sid: 'ciliary-npe',
  title: { uz: "Kiprikli tananing pigmentsiz epiteliysi", la: "epithelium non pigmentosum corporis ciliaris", en: "Non-pigmented ciliary epithelium" },
  size: '',
  parts: [
    { id: 'body', name: { uz: "Pigmentsiz hujayra tanasi", la: "Corpus non pigmentosum", en: "Non-pigmented cell body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'mitochondria', name: { uz: "Mitoxondriyalar", la: "Mitochondria", en: "Mitochondria" } },
    { id: 'junction', name: { uz: "Apikolateral zich tutashuv", la: "Zonula occludens", en: "Apicolateral tight junction" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'ciliary-npe', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'ciliary-npe'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellCuboidal({ size: 75 })
    body.scale(0.90, 1.28, 0.90)
    nucleus.scale(0.90, 1.15, 0.90)
    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')

    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5
      const organelle = add('mitochondria', new THREE.CapsuleGeometry(2, 6, 4, 8), 'm-ciliaris')
      organelle.position.set(18 * Math.cos(angle), -19 + 2 * Math.sin(angle), 18 * Math.sin(angle))
      organelle.rotation.z = 0.45 * Math.cos(angle)
    }
    // Sample a contour of the actual cell surface at the apicolateral border.
    const points = body.attributes.position
    const ring = new Map<number, import('three').Vector3>()
    for (let i = 0; i < points.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(points, i)
      if (p.y > 25 && p.y < 34) {
        const angle = Math.atan2(p.z, p.x)
        ring.set(Math.round(angle * 100), p.multiplyScalar(1.01))
      }
    }
    const outline = [...ring.entries()].sort(([a], [b]) => a - b).map(([, p]) => p)
    const junction = new THREE.CatmullRomCurve3(outline, true)
    add('junction', new THREE.TubeGeometry(junction, 48, 1.1, 8, true), 'bowman')
  },
}

export default model
