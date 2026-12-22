import { BufferGeometry, Float32BufferAttribute } from 'three'

// Closed, cupped sheet: broad root, concave underside and a narrow descending tip.
export function wingProcess(side: number, sections = 8, circumference = 8) {
  const positions: number[] = [], indices: number[] = []
  for (let i = 0; i <= sections; i++) {
    const t = i / sections
    for (let j = 0; j < circumference; j++) {
      const a = j * Math.PI * 2 / circumference
      const z = (0.37 - 0.34 * t * t) * Math.sin(a)
      positions.push(side * (0.20 + 0.78 * t), 0.08 - 0.46 * t * t - z * z +
        (0.15 - 0.13 * t) * Math.cos(a), z + 0.08 * Math.sin(t * Math.PI))
    }
  }
  const face = (a: number, b: number, c: number) => indices.push(...(side > 0 ? [a, b, c] : [a, c, b]))
  for (let j = 0; j < circumference; j++) {
    const k = (j + 1) % circumference
    for (let i = 0; i < sections; i++) {
      const r = i * circumference
      face(r + j, r + k, r + circumference + j)
      face(r + k, r + circumference + k, r + circumference + j)
    }
    if (j > 0 && j < circumference - 1) {
      face(0, k, j)
      face(sections * circumference, sections * circumference + j, sections * circumference + k)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
