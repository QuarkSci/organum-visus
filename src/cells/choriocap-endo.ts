import type { CellModel } from '@/contract'

const model: CellModel = {
  sid: 'choriocap-endo',
  title: { uz: "Xoriokapillyarlarning fenestrali endoteliysi", la: "endothelium fenestratum", en: "Fenestrated choriocapillary endothelium" },
  size: '',
  parts: [
    { id: 'body', name: { uz: "Yupqa endotelial plastinka", la: "Lamina endothelialis", en: "Thin endothelial sheet" } },
    { id: 'nucleus', name: { uz: "Yadro", la: "Nucleus", en: "Nucleus" } },
    { id: 'fenestrae', name: { uz: "Fenestralar diafragmasi", la: "Diaphragmata fenestrarum", en: "Fenestral diaphragms" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'choriocap-endo', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'choriocap-endo'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    // En-face patch of the attenuated wall. The perforations pass through its full thickness.
    const outline = new THREE.Shape()
    outline.absellipse(0, 0, 50, 32, 0, Math.PI * 2, false, 0)
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 7 + 3 + (row % 2) * 2
        const z = row * 7
        const hole = new THREE.Path()
        hole.absarc(x, z, 2.2, 0, Math.PI * 2, true)
        outline.holes.push(hole)
        const diaphragm = add('fenestrae', new THREE.CircleGeometry(2.15, 16), 'descemet', 0.42)
        diaphragm.rotation.x = -Math.PI / 2
        diaphragm.position.set(x, 0.6, -z)
      }
    }
    const sheet = new THREE.ExtrudeGeometry(outline, { depth: 1.3, bevelEnabled: false, curveSegments: 16 })
    sheet.rotateX(-Math.PI / 2)
    add('body', sheet, undefined, 0.65)
    const bulge = add('body', new THREE.SphereGeometry(1, 24, 14), undefined, 0.44)
    bulge.scale.set(16, 5, 12)
    bulge.position.x = -19
    const nucleus = add('nucleus', new THREE.SphereGeometry(1, 24, 14), 'keratocyte')
    nucleus.scale.set(12, 3.5, 8)
    nucleus.position.x = -19
  },
}

export default model
