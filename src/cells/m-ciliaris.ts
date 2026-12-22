import type { CellModel } from '@/contract'
import { cellSpindle } from '@/engine/organic'

const model: CellModel = {
  sid: 'm-ciliaris',
  title: { uz: "Kiprikli mushak (meridional, radial, sirkulyar)", la: "m. ciliaris", en: "Ciliary muscle" },
  size: '',
  parts: [
    { id: 'body', name: { uz: "Duksimon miotsit", la: "Myocytus fusiformis", en: "Spindle-shaped myocyte" } },
    { id: 'nucleus', name: { uz: "Cho‘zinchoq markaziy yadro", la: "Nucleus centralis elongatus", en: "Elongated central nucleus" } },
    { id: 'filaments', name: { uz: "Qisqaruvchi filamentlar", la: "Myofilamenta", en: "Contractile filaments" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'm-ciliaris', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'm-ciliaris'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    const { body, nucleus } = cellSpindle({ length: 100, radius: 5.2 })

    add('body', body, undefined, 0.54)
    add('nucleus', nucleus, 'keratocyte')
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * Math.PI / 5
      const path = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-39, 0.6 * Math.cos(a), 1.3 * Math.sin(a)),
        new THREE.Vector3(0, 4.4 * Math.cos(a), 6.7 * Math.sin(a)),
        new THREE.Vector3(39, 0.6 * Math.cos(a), 1.3 * Math.sin(a)),
      )
      add('filaments', new THREE.TubeGeometry(path, 20, 0.34, 6, false), 'm-ciliaris')
    }
  },
}

export default model
