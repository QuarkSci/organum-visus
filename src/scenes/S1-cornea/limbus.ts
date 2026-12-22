import * as T from 'three'
import type { SceneCtx } from '@/contract'
import { scatter2D, instanceCells, organicSlab } from '@/engine/organic'
import { epithelialBase, junction, right, front, posterior } from './surfaces'

export function perforatedPlate(length: number, seed: number) {
  const sheet = new T.Shape()
  sheet.moveTo(-length / 2, -front)
  sheet.lineTo(length / 2, -front)
  sheet.lineTo(length / 2, front)
  sheet.lineTo(-length / 2, front)
  sheet.closePath()
  for (const [x, z] of scatter2D({ w: length, d: front * 2, minDist: 3.9, pad: 2.2, seed })) {
    const hole = new T.Path()
    hole.absellipse(x, z, 1.5, 1.05, 0, Math.PI * 2, true, 0.27 * seed)
    sheet.holes.push(hole)
  }
  const geo = new T.ExtrudeGeometry(sheet, { depth: 0.38, bevelEnabled: false, curveSegments: 4 })
  geo.rotateX(Math.PI / 2)
  return geo
}

// Extrude the same lumen contour through the specimen and wrap its entire wall.
export function buildLimbus(ctx: SceneCtx) {
  const sinusX = 56, sinusY = 0.27, rx = 14, ry = 0.038
  const lumen = new T.Path()
  lumen.absellipse(sinusX, sinusY, rx, ry, 0, 2 * Math.PI, true, 0)
  // The open iridocorneal angle faces the inner margin of the trabecular sheets.
  const outline = new T.Shape()
  outline.moveTo(junction, 1)
  outline.lineTo(right, 1)
  outline.lineTo(right, 0.10)
  outline.quadraticCurveTo(65, 0.025, 43, 0.042)
  outline.lineTo(46, 0.065)
  outline.quadraticCurveTo(51, 0.12, 62, 0.221)
  outline.quadraticCurveTo(54, 0.228, 48, 0.235)
  outline.quadraticCurveTo(35, 0.23, 29, 0.035)
  outline.lineTo(junction, 0)
  outline.closePath()
  outline.holes.push(lumen)
  function yAt(x: number, z: number, fraction: number) {
    return posterior(x, z) + (epithelialBase(x, z) - posterior(x, z)) * fraction
  }
  function volume(sid: string, path: T.Shape) {
    const geo = new T.ExtrudeGeometry(path, { depth: 2 * front, bevelEnabled: false, curveSegments: 14 })
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i) - front
      const fraction = pos.getY(i)
      pos.setXYZ(i, x, fraction === 1 ? 12 : yAt(x, z, fraction), z)
    }
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, ctx.material(sid))
    mesh.userData.sid = sid
    ctx.root.add(mesh)
  }
  volume('limbus', outline)
  // Continue the planar roof with a sampled cap following the epithelial base.
  // The overlap also covers the bevel at the exposed edge of the epithelium.
  const center = (junction + right) / 2
  const roof = organicSlab({
    w: right - junction, d: 2 * front, bevel: 0, segX: 21, segZ: 10,
    top: (x, z) => epithelialBase(x + center, z) + 0.24, bottom: () => 11.98,
  }).translate(center, 0, 0)
  const roofMesh = new T.Mesh(roof, ctx.material('limbus'))
  roofMesh.userData.sid = 'limbus'
  ctx.root.add(roofMesh)
  const lining = new T.Shape()
  lining.absellipse(sinusX, sinusY, rx, ry, 0, 2 * Math.PI, false, 0)
  const bore = new T.Path()
  bore.absellipse(sinusX, sinusY, rx - 0.42, ry - 0.006, 0, 2 * Math.PI, true, 0)
  lining.holes.push(bore)
  volume('schlemm', lining)

  // All four fenestrated sheets approach the corneal side of the wall.
  // The ellipse and its lining lie entirely beyond x = sinusX - rx at every z.
  const tip = sinusX - rx - 0.12
  for (let k = 0; k < 4; k++) {
    const start = 29 + k
    const length = tip - start
    const geo = perforatedPlate(length, 391 + k)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getX(i) / length + 0.5
      const x = start + t * length, z = pos.getZ(i)
      const fraction = T.MathUtils.lerp(0.035 + k * 0.038, 0.238 + k * 0.01, t)
      pos.setXYZ(i, x, yAt(x, z, fraction) + pos.getY(i), z)
    }
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, ctx.material('trabecular-meshwork'))
    mesh.userData.sid = 'trabecular-meshwork'
    ctx.root.add(mesh)
  }
  const nuclei = scatter2D({ w: 23, d: 9, minDist: 2.6, seed: 398 }).map(([u, v]): [number, number] => [sinusX + u, front - 5 + v])
  const liningCells = instanceCells(new T.SphereGeometry(0.5, 8, 4), ctx.material('keratocyte'), nuclei, {
    sid: 'schlemm', scale: [1.45, 0.32, 1.05], noCap: false,
    y: (x, z) => yAt(x, z, sinusY - (ry - 0.006) * Math.sqrt(1 - ((x - sinusX) / (rx - 0.42)) ** 2)),
  })
  liningCells.userData.nucleus = true
  ctx.root.add(liningCells)
}
