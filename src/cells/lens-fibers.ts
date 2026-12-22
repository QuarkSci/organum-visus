import type { CellModel } from '@/contract'

const model: CellModel = {
  sid: 'lens-fibers',
  title: { uz: "Gavhar tolalari", la: "fibrae lentis", en: "Lens fibers" },
  size: '7–10 mm × 8–10 mkm × 2 mkm',
  parts: [
    { id: 'body', name: { uz: "Tolaning uzunlamasiga bo‘lagi", la: "Segmentum fibrae lentis", en: "Longitudinal fibre segment" } },
    { id: 'section', name: { uz: "Olti burchakli ko‘ndalang kesim", la: "Sectio transversalis hexagonalis", en: "Hexagonal cross-section" } },
  ],
  build({ THREE, root, material }) {
    function add(part: string, geometry: import('three').BufferGeometry, pigment = 'lens-fibers', opacity = 1) {
      const mesh = new THREE.Mesh(geometry, material(pigment, { transparent: opacity < 1, opacity }))
      mesh.userData.sid = 'lens-fibers'
      mesh.userData.part = part
      root.add(mesh)
      return mesh
    }

    // A short segment of a mature anucleate fibre preserves the 9:2 cross-sectional aspect.
    const profile = new THREE.Shape()
    profile.moveTo(-12, 0)
    profile.lineTo(-9, 2.7)
    profile.lineTo(9, 2.7)
    profile.lineTo(12, 0)
    profile.lineTo(9, -2.7)
    profile.lineTo(-9, -2.7)
    profile.closePath()
    const fibre = new THREE.ExtrudeGeometry(profile, { depth: 100, bevelEnabled: false })
    fibre.translate(0, 0, -50)
    fibre.rotateY(-Math.PI / 2)
    add('body', fibre)
    const face = new THREE.ShapeGeometry(profile)
    face.rotateY(Math.PI / 2)
    face.translate(50.05, 0, 0)
    add('section', face, 'lens-capsule')
  },
}

export default model
