import type { CellModel } from '@/contract'
import { cellSquamous, mulberry32 } from '@/engine/organic'

const model: CellModel = {
  sid: 'keratocyte',
  title: { uz: "Yassi o'simtali hujayra (keratosit)", la: "keratocytus", en: "Keratocyte" },
  size: '≈35–50 × 2–3 mkm',
  parts: [
    { id: 'body', name: { uz: "Yassi tana", la: "Corpus planum", en: "Flattened body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'process', name: { uz: "Tarmoqlangan o‘simtalar", la: "Processus ramosi", en: "Branching processes" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'keratocyte', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'keratocyte'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellSquamous({ radius: 18, height: 6 })

    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')
    const random = mulberry32(389)
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + random() * 0.3
      const point = (radius: number, turn: number) =>
        new THREE.Vector3(radius * Math.cos(a + turn), 0, radius * Math.sin(a + turn))
      const elbow = point(33, 0.12)
      for (const turn of [-0.15, 0.33]) {
        const curve = new THREE.QuadraticBezierCurve3(point(12, 0), elbow, point(47, turn))
        const branch = add('process', new THREE.TubeGeometry(curve, 14, 1.25, 8, false))
        branch.scale.y = 0.64
      }
    }
  },
}

export default model
