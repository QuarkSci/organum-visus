import * as T from 'three'
import type { SceneCtx } from '@/contract'
import { SLIDE_LAYER } from '@/engine/caps'

// Display value of the slide's nuclear stain (HEMATOXYLIN in engine/slide.ts), kept unconverted.
const hematoxylin = new T.Color().setStyle('#592275', T.LinearSRGBColorSpace)

// The generic cap uses the cell's picking ID for its stain as well. Add the
// actual nuclear cross-section in nuclear stain, preserving that picking ID.
export function nuclearSection(ctx: SceneCtx, nuclei: T.InstancedMesh) {
  const edgeGeometry = new T.EdgesGeometry(nuclei.geometry)
  const edges = Array.from({ length: edgeGeometry.attributes.position.count },
    (_, i) => new T.Vector3().fromBufferAttribute(edgeGeometry.attributes.position, i))
  edgeGeometry.dispose()
  const transforms = Array.from({ length: nuclei.count }, (_, i) => {
    const matrix = new T.Matrix4()
    nuclei.getMatrixAt(i, matrix)
    return matrix
  })
  const base = nuclei.geometry
  base.computeBoundingSphere()
  const bounds = transforms.map(matrix => base.boundingSphere!.clone().applyMatrix4(matrix))
  // Unlit: the slide camera sees neither the lights nor scene materials on layer 0. One material per surface, so that
  // the colour set in onBeforeRender is uploaded for every draw.
  const lit = ctx.material('keratocyte') as T.MeshPhysicalMaterial
  const ink = new T.MeshBasicMaterial({
    side: T.DoubleSide, transparent: true,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
  const empty = new T.BufferGeometry()
  empty.setAttribute('position', new T.Float32BufferAttribute([], 3))
  const surface = new T.Mesh(empty, ink)
  surface.userData.helper = true
  surface.layers.enable(SLIDE_LAYER)
  surface.visible = false
  surface.renderOrder = 10000
  surface.onBeforeRender = (_renderer, _scene, view) => {
    // The slide is always H&E and writes display values straight to its canvas; the 3D view follows the mode.
    if ((view as T.OrthographicCamera).isOrthographicCamera) ink.color.copy(hematoxylin)
    else ink.color.copy(lit.color)
  }
  nuclei.add(surface)
  const local = new T.Plane(), previous = new T.Plane(new T.Vector3(), Infinity)
  const inverse = new T.Matrix4()
  const a = new T.Vector3(), b = new T.Vector3()
  return (plane?: T.Plane) => {
    surface.visible = !!plane
    if (!plane || !nuclei.visible || !nuclei.parent?.visible) return
    local.copy(plane).applyMatrix4(inverse.copy(nuclei.matrixWorld).invert())
    if (local.equals(previous)) return
    previous.copy(local)
    const outward = local.normal.clone().negate()
    const u = new T.Vector3(0, 1, 0)
    if (Math.abs(u.dot(outward)) > 0.9) u.set(1, 0, 0)
    u.cross(outward).normalize()
    const v = outward.clone().cross(u)
    const positions: number[] = []
    transforms.forEach((matrix, i) => {
      if (!local.intersectsSphere(bounds[i])) return
      const ring: T.Vector3[] = []
      for (let j = 0; j < edges.length; j += 2) {
        a.copy(edges[j]).applyMatrix4(matrix)
        b.copy(edges[j + 1]).applyMatrix4(matrix)
        const da = local.distanceToPoint(a), db = local.distanceToPoint(b)
        if ((da > 0) === (db > 0)) continue
        const p = a.clone().lerp(b, da / (da - db))
        if (!ring.some(q => q.distanceToSquared(p) < 1e-12)) ring.push(p)
      }
      if (ring.length < 3) return
      const center = ring.reduce((sum, p) => sum.add(p), new T.Vector3()).divideScalar(ring.length)
      const angle = (p: T.Vector3) => Math.atan2(p.dot(v) - center.dot(v), p.dot(u) - center.dot(u))
      ring.sort((p, q) => angle(p) - angle(q))
      for (let j = 1; j + 1 < ring.length; j++) {
        for (const p of [ring[0], ring[j], ring[j+1]]) {
          // Keep rounding at the shared clipping plane on the retained side.
          positions.push(p.x + 1e-5 * local.normal.x, p.y + 1e-5 * local.normal.y, p.z + 1e-5 * local.normal.z)
        }
      }
    })
    surface.geometry.dispose()
    surface.geometry = new T.BufferGeometry()
    surface.geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    surface.geometry.computeVertexNormals()
  }
}
