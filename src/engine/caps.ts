import * as THREE from 'three'

/**
 * Section caps (stencil method, as in three.js `webgl_clipping_stencil`).
 *
 * A clipped closed mesh is hollow. For every capped object we count its own back faces (+1) and front faces (−1)
 * into the stencil buffer through the clip plane; where the count is non-zero the plane is inside the solid, and a
 * flat plane in the part's color is drawn there (then the stencil is cleared for the next object). Objects are capped
 * biggest first, so a nucleus cap lands on top of the cell or stroma that holds it — the look of a stained section.
 *
 * Works for InstancedMesh too (the stencil copy shares the instanceMatrix). Stencil copies are children of the
 * object, so explode offsets carry them along. Only closed (watertight) geometry gives a correct cap.
 */

interface Entry {
  sid: string
  object: THREE.Mesh
  stencil: THREE.Mesh[]
  cap: THREE.Mesh
  capMat: THREE.MeshBasicMaterial
}

const UP = new THREE.Vector3(0, 0, 1)

export class Caps {
  readonly group = new THREE.Group()
  private entries: Entry[] = []
  private planeGeo = new THREE.PlaneGeometry(1, 1)
  private visible = false

  private plane: THREE.Plane
  private planes: THREE.Plane[]

  constructor(plane: THREE.Plane, planes: THREE.Plane[]) {
    this.plane = plane
    this.planes = planes
    this.group.name = 'ov-caps'
  }

  build(objects: { object: THREE.Mesh; sid: string }[], size: number, colorOf: (sid: string) => THREE.Color) {
    this.clear()
    const vol = (o: THREE.Object3D) => {
      const b = new THREE.Box3().setFromObject(o)
      const s = b.getSize(new THREE.Vector3())
      return s.x * s.y * s.z
    }
    const sorted = objects
      .filter(({ object }) => !(object.material as THREE.Material).transparent)
      .map((e) => ({ ...e, v: vol(e.object) }))
      .sort((a, b) => b.v - a.v)
    this.planeGeo.dispose()
    this.planeGeo = new THREE.PlaneGeometry(size, size)
    sorted.forEach(({ object, sid }, i) => {
      const order = 1 + i * 2
      const stencil = [THREE.BackSide, THREE.FrontSide].map((side) => {
        const op = side === THREE.BackSide ? THREE.IncrementWrapStencilOp : THREE.DecrementWrapStencilOp
        const m = new THREE.MeshBasicMaterial({
          side,
          depthWrite: false,
          depthTest: false,
          colorWrite: false,
          stencilWrite: true,
          stencilFunc: THREE.AlwaysStencilFunc,
          stencilFail: op,
          stencilZFail: op,
          stencilZPass: op,
          clippingPlanes: this.planes,
        })
        let s: THREE.Mesh
        if ((object as THREE.InstancedMesh).isInstancedMesh) {
          const src = object as THREE.InstancedMesh
          const im = new THREE.InstancedMesh(src.geometry, m, src.count)
          im.instanceMatrix = src.instanceMatrix
          s = im
        } else s = new THREE.Mesh(object.geometry, m)
        s.frustumCulled = false
        s.renderOrder = order
        s.userData.ovInternal = true
        s.visible = this.visible
        object.add(s)
        return s
      })
      const capMat = new THREE.MeshBasicMaterial({
        color: colorOf(sid),
        side: THREE.DoubleSide,
        stencilWrite: true,
        stencilRef: 0,
        stencilFunc: THREE.NotEqualStencilFunc,
        stencilFail: THREE.ReplaceStencilOp,
        stencilZFail: THREE.ReplaceStencilOp,
        stencilZPass: THREE.ReplaceStencilOp,
      })
      const cap = new THREE.Mesh(this.planeGeo, capMat)
      cap.renderOrder = order + 0.5
      cap.frustumCulled = false
      cap.userData.ovInternal = true
      cap.userData.sid = sid
      cap.raycast = () => {}
      cap.onAfterRender = (r) => r.clearStencil()
      cap.visible = this.visible
      this.group.add(cap)
      this.entries.push({ sid, object, stencil, cap, capMat })
    })
    this.sync()
  }

  /**
   * Which capped structure is cut at point P of the clip plane? Same parity test as the stencil: along a ray from P,
   * a point inside a closed solid sees one more back face than front faces. Smallest solid first (it is drawn on top).
   */
  sectionAt(p: THREE.Vector3, dir: THREE.Vector3, raycaster: THREE.Raycaster): string | null {
    if (!this.visible) return null
    raycaster.set(p, dir)
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const e = this.entries[i]
      if (!e.object.visible) continue
      const back = raycaster.intersectObject(e.stencil[0], false)
      const front = raycaster.intersectObject(e.stencil[1], false)
      if (e.stencil[0] instanceof THREE.InstancedMesh) {
        // Per instance: count only the instance that the ray leaves through.
        const n = new Map<number, number>()
        for (const h of back) n.set(h.instanceId!, (n.get(h.instanceId!) ?? 0) + 1)
        for (const h of front) n.set(h.instanceId!, (n.get(h.instanceId!) ?? 0) - 1)
        for (const v of n.values()) if (v > 0) return e.sid
      } else if (back.length > front.length) return e.sid
    }
    return null
  }

  /** Follow the clip plane. Call after the plane changes. */
  sync() {
    const p = this.plane.coplanarPoint(new THREE.Vector3())
    const q = new THREE.Quaternion().setFromUnitVectors(UP, this.plane.normal)
    for (const e of this.entries) {
      e.cap.position.copy(p)
      e.cap.quaternion.copy(q)
      // Instance count may change at runtime (modules can grow/shrink instanced sets).
      for (const s of e.stencil) if ((s as THREE.InstancedMesh).isInstancedMesh) (s as THREE.InstancedMesh).count = (e.object as THREE.InstancedMesh).count
    }
  }

  setVisible(on: boolean) {
    this.visible = on
    for (const e of this.entries) {
      e.cap.visible = on && e.object.visible
      for (const s of e.stencil) s.visible = on
    }
  }

  recolor(colorOf: (sid: string) => THREE.Color) {
    for (const e of this.entries) e.capMat.color.copy(colorOf(e.sid))
  }

  clear() {
    for (const e of this.entries) {
      for (const s of e.stencil) {
        s.removeFromParent()
        ;(s.material as THREE.Material).dispose()
      }
      e.cap.removeFromParent()
      e.capMat.dispose()
    }
    this.entries = []
  }

  dispose() {
    this.clear()
    this.planeGeo.dispose()
  }
}
