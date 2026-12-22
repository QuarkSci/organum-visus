import * as T from 'three'
import type { SceneCtx } from '@/contract'
import { instanceCells, scatter2D } from '@/engine/organic'
import { epithelialBase, surface } from './surfaces'

type Point = [number, number]

// Clip the window to the half-plane on this seed's side of each bisector.
function territory(site: Point, sites: Point[], boundary: Point[]) {
  let polygon = boundary
  for (const other of sites) {
    if (other === site) continue
    const dx = other[0] - site[0], dz = other[1] - site[1]
    const offset = (dx * (other[0] + site[0]) + dz * (other[1] + site[1])) / 2
    const next: Point[] = []
    polygon.forEach((a, i) => {
      const b = polygon[(i + 1) % polygon.length]
      const da = a[0] * dx + a[1] * dz - offset
      const db = b[0] * dx + b[1] * dz - offset
      if (da <= 0) next.push(a)
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db)
        next.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])])
      }
    })
    polygon = next
  }
  return polygon
}

export function epithelium(ctx: SceneCtx, left: number, right: number, back: number, front: number) {
  const boundary: Point[] = [[left, back], [left, front], [right, front], [right, back]]
  const levels = [0, 0.34, 0.56, 0.78, 0.90, 1]
  for (let row = 0; row < 5; row++) {
    const sid = row === 0 ? 'cornea-epi-basal' : row < 3 ? 'cornea-epi-wing' : 'cornea-epi-squam'
    const spacing = row === 0 ? 0.88 : row < 3 ? 2.25 : 3.25
    const seed = 301 + 17 * row
    const sites: Point[] = scatter2D({ w: right-left, d: front-back, minDist: spacing, seed })
      .map(([x,z]) => [x + (left+right)/2, z + (back+front)/2])
    // The broad wing-cell margins dip between the taller basal cell centres.
    const height = (x: number, z: number, level: number) => {
      const base = epithelialBase(x,z)
      return base + (surface(x,z) - base) * levels[level] +
        (level > 0 && level < 5 ? 0.12 * Math.sin(x * 0.7 + level) * Math.cos(z * 0.65) : 0)
    }
    // Each Voronoi footprint is unique. Batch its closed faces in one draw per row.
    const coords: number[] = []
    const indices: number[] = []
    for (const site of sites) {
      const corners = territory(site, sites, boundary)
      const start = coords.length / 3
      const relief = 1 + 0.15 * Math.sin(site[0] * 17 + site[1] * 31 + seed)
      for (const [x,z] of [site, ...corners]) {
        const center = coords.length / 3 === start
        const wingMargin = row > 0 && row < 3 && !center ? 0.23 * relief : 0
        coords.push(x, height(x,z,row) - (row ? 0.19 : 0) - wingMargin, z,
          x, height(x,z,row+1) + (center ? 0.08 * relief : 0), z)
      }
      for (let j = 0; j < corners.length; j++) {
        const a = start + 2 + 2*j, b = start + 2 + 2*((j+1) % corners.length)
        indices.push(start,b,a, start+1,a+1,b+1, a,b,b+1, a,b+1,a+1)
      }
    }
    const body = new T.BufferGeometry()
    body.setAttribute('position', new T.Float32BufferAttribute(coords,3))
    body.setIndex(indices)
    body.computeVertexNormals()
    const mesh = new T.Mesh(body, ctx.material(sid, { opacity: 0.68 }))
    Object.assign(mesh.userData, { sid, cellLayer: true })
    ctx.root.add(mesh)
    const nucleus = instanceCells(new T.IcosahedronGeometry(0.5), ctx.material('keratocyte'), sites, {
      sid, seed, jitter: 0.15, tilt: 0.035, scale: [spacing*0.64, row === 0 ? 1 : row < 3 ? 0.72 : 0.32, spacing*0.56],
      y: (x,z) => (height(x,z,row) + height(x,z,row+1)) / 2,
    })
    nucleus.userData.nucleus = true
    ctx.root.add(nucleus)
    if (row === 4) {
      const tips: Point[] = sites.flatMap(([x,z]) => [[x,z], [x+0.18,z], [x,z+0.18]] as Point[])
      ctx.root.add(instanceCells(new T.ConeGeometry(0.04,0.16,4), ctx.material(sid), tips,
        { sid, seed, y: (x,z) => surface(x,z)+0.12 }))
    }
  }
}
