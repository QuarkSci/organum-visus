import * as T from 'three'
import type { SceneCtx } from '@/contract'
import { scatter2D, instanceCells } from '@/engine/organic'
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
      pos.setXYZ(i, x, yAt(x, z, pos.getY(i)), z)
    }
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, ctx.material(sid))
    mesh.userData.sid = sid
    ctx.root.add(mesh)
    return geo
  }
  volume('limbus', outline)
  const lining = new T.Shape()
  lining.absellipse(sinusX, sinusY, rx, ry, 0, 2 * Math.PI, false, 0)
  const bore = new T.Path()
  bore.absellipse(sinusX, sinusY, rx - 0.42, ry - 0.006, 0, 2 * Math.PI, true, 0)
  lining.holes.push(bore)
  const wall = volume('schlemm', lining)
  wall.computeBoundingBox()
  const plateCeiling = wall.boundingBox!.min.y - 0.1

  // Fenestrated plates run toward the sinus. Pores in successive sheets are offset.
  for (let k = 0; k < 4; k++) {
    const length = 16.5 - 1.3 * k
    const geo = perforatedPlate(length, 391 + k)
    geo.rotateZ(0.42)
    const x = 39 + 2.75 * k
    geo.translate(x, yAt(x, 0, 0.097 + k * 0.033), 0)
    // Shorten the inclined sheet about its inlet. A planar bound holds between
    // vertices too, including along every pore edge and through the full depth.
    geo.computeBoundingBox()
    const box = geo.boundingBox!.clone()
    if (box.max.y > plateCeiling) {
      const factor = (plateCeiling - box.min.y) / (box.max.y - box.min.y)
      geo.translate(-box.min.x, -box.min.y, 0)
      geo.scale(factor, factor, 1)
      geo.translate(box.min.x, box.min.y, 0)
    }
    const mesh = new T.Mesh(geo, ctx.material('trabecular-meshwork'))
    mesh.userData.sid = 'trabecular-meshwork'
    ctx.root.add(mesh)
  }
  const nuclei = scatter2D({ w: 23, d: 9, minDist: 2.6, seed: 398 }).map(([u, v]): [number, number] => [sinusX + u, front - 5 + v])
  const liningCells = instanceCells(new T.SphereGeometry(0.5, 8, 4), ctx.material('keratocyte'), nuclei, {
    sid: 'schlemm', scale: [1.45, 0.32, 1.05], noCap: false,
    y: (x, z) => yAt(x, z, sinusY - (ry - 0.006) * Math.sqrt(1 - ((x - sinusX) / (rx - 0.42)) ** 2)),
  })
  ctx.root.add(liningCells)
}
