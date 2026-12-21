import type { CellModel } from '@/contract'
import { cellSquamous } from '@/engine/organic'

const model: CellModel = {
  sid: 'cornea-epi-wing',
  title: { uz: "Qanotli (tikanakli) hujayralar", la: "cellulae alatae", en: "Wing cells" },
  size: '≈30–45 mkm',
  parts: [
    { id: 'body', name: { uz: "Qavariq hujayra tanasi", la: "Corpus cellulare", en: "Convex cell body" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'wings', name: { uz: "Yon qanotlar", la: "Processus laterales", en: "Lateral wings" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'cornea-epi-wing', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'cornea-epi-wing'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellSquamous({ radius: 26, height: 32 })

    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')
    // The lateral margins descend around the neighbouring basal cells.
    for (const side of [-1, 1]) {
      const wing = add('wings', new THREE.SphereGeometry(1, 24, 14), undefined, 0.68)
      wing.scale.set(23, 7, 17)
      wing.rotation.z = -side * 0.36
      wing.position.set(side * 28, -5, 0)
    }
  },
}

export default model
