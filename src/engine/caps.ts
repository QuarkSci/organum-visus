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
 *
 * Transparent structures (cornea, lens, chambers in S0) are capped too: on screen their cap keeps the object's
 * opacity (nearly clear ones get none), on the virtual slide they are always drawn. The cap must stay in the opaque render list (right after its own
 * stencil copies), so it blends with CustomBlending instead of `transparent: true`.
 */

interface Entry {
  sid: string
  /** Structure whose stain and colour the cap takes: `userData.stain` of the object, normally the same as `sid`. */
  stain: string
  object: THREE.Mesh
  stencil: THREE.Mesh[]
  cap: THREE.Mesh
  capMat: THREE.MeshBasicMaterial
  /** Virtual-slide material (CL-1): same stencil test, procedural H&E texture. */
  slideMat: THREE.ShaderMaterial | null
  /** Source instances held by the stencil copies now, and the source matrix version they were copied from. */
  cut: number[]
  cutVersion: number
}

/** Layer that the virtual-slide camera renders: stencil copies + caps only. */
export const SLIDE_LAYER = 1

/** Stencil test shared by the on-screen cap and the slide cap. */
const CAP_STENCIL = {
  stencilWrite: true,
  stencilRef: 0,
  stencilFunc: THREE.NotEqualStencilFunc,
  stencilFail: THREE.ReplaceStencilOp,
  stencilZFail: THREE.ReplaceStencilOp,
  stencilZPass: THREE.ReplaceStencilOp,
} as const

const UP = new THREE.Vector3(0, 0, 1)

/** Is the object really on screen? A hidden ancestor hides it too, while its own `visible` stays true. */
export function isShown(o: THREE.Object3D | null): boolean {
  for (let x = o; x; x = x.parent) if (!x.visible) return false
  return true
}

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

  /** Builds the slide material of one capped sid (set by the engine's SlideRenderer). */
  slideMaterial: ((sid: string) => THREE.ShaderMaterial) | null = null

  build(objects: { object: THREE.Mesh; sid: string; stain?: string }[], size: number, colorOf: (sid: string) => THREE.Color) {
    this.clear()
    const vol = (o: THREE.Object3D) => {
      const b = new THREE.Box3().setFromObject(o)
      const s = b.getSize(new THREE.Vector3())
      return s.x * s.y * s.z
    }
    const sorted = objects.map((e) => ({ ...e, v: vol(e.object) })).sort((a, b) => b.v - a.v)
    this.planeGeo.dispose()
    this.planeGeo = new THREE.PlaneGeometry(size, size)
    sorted.forEach(({ object, sid, stain: own }, i) => {
      const stainSid = own ?? sid
      const order = 1 + i * 2
      // Both stencil copies share one matrix buffer that holds only the instances on the plane (see cullInstances).
      const src = object as THREE.InstancedMesh
      const cutMatrix = src.isInstancedMesh ? new THREE.InstancedBufferAttribute(new Float32Array(src.instanceMatrix.array.length), 16) : null
      cutMatrix?.setUsage(THREE.DynamicDrawUsage)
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
        if (cutMatrix) {
          const im = new THREE.InstancedMesh(object.geometry, m, 0)
          im.instanceMatrix = cutMatrix
          s = im
        } else s = new THREE.Mesh(object.geometry, m)
        s.frustumCulled = false
        s.renderOrder = order
        s.userData.ovInternal = true
        s.layers.enable(SLIDE_LAYER)
        s.visible = this.visible
        object.add(s)
        return s
      })
      const base = object.material as THREE.Material
      const see = base.transparent && base.opacity < 1
      const capMat = new THREE.MeshBasicMaterial({ color: colorOf(stainSid), side: THREE.DoubleSide, ...CAP_STENCIL })
      // Nearly clear parts (chambers, vitreous) are empty space on screen: no visible cap, the stencil is still
      // reset. Their slide cap shows them as the faint precipitate of a fluid-filled space.
      if (see && base.opacity < 0.5) capMat.colorWrite = false
      else if (see)
        Object.assign(capMat, {
          opacity: base.opacity,
          depthWrite: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.SrcAlphaFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
        })
      const slideMat = this.slideMaterial?.(stainSid) ?? null
      if (slideMat) Object.assign(slideMat, { side: THREE.DoubleSide, ...CAP_STENCIL })
      const cap = new THREE.Mesh(this.planeGeo, capMat)
      cap.renderOrder = order + 0.5
      cap.frustumCulled = false
      cap.userData.ovInternal = true
      cap.userData.sid = sid
      cap.layers.enable(SLIDE_LAYER)
      cap.raycast = () => {}
      cap.onAfterRender = (r) => r.clearStencil()
      cap.visible = this.visible
      this.group.add(cap)
      this.entries.push({ sid, stain: stainSid, object, stencil, cap, capMat, slideMat, cut: [], cutVersion: -1 })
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
      if (!isShown(e.object)) continue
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
      if (this.visible && (e.object as THREE.InstancedMesh).isInstancedMesh && isShown(e.object)) this.cullInstances(e)
    }
  }

  private m4 = new THREE.Matrix4()
  private sphere = new THREE.Sphere()

  /**
   * An instance that the plane does not touch adds nothing to the stencil (its faces cancel out, or all are clipped),
   * so only the instances on the plane are drawn. Runs every frame: the plane, explode offsets, instance matrices and
   * instance count may all change; the buffer is uploaded only when the result does.
   */
  private cullInstances(e: Entry) {
    const src = e.object as THREE.InstancedMesh
    if (!src.geometry.boundingSphere) src.geometry.computeBoundingSphere()
    src.updateWorldMatrix(true, false)
    const cut: number[] = []
    for (let i = 0; i < src.count; i++) {
      this.m4.fromArray(src.instanceMatrix.array, i * 16).premultiply(src.matrixWorld)
      this.sphere.copy(src.geometry.boundingSphere!).applyMatrix4(this.m4)
      if (Math.abs(this.plane.distanceToPoint(this.sphere.center)) <= this.sphere.radius) cut.push(i)
    }
    const version = src.instanceMatrix.version
    if (version === e.cutVersion && cut.length === e.cut.length && cut.every((v, k) => v === e.cut[k])) return
    e.cut = cut
    e.cutVersion = version
    const [a, b] = e.stencil as THREE.InstancedMesh[]
    cut.forEach((i, k) => {
      for (let j = 0; j < 16; j++) a.instanceMatrix.array[k * 16 + j] = src.instanceMatrix.array[i * 16 + j]
    })
    a.instanceMatrix.needsUpdate = true
    a.count = b.count = cut.length
    a.boundingSphere = b.boundingSphere = null // raycast() caches it
  }

  setVisible(on: boolean) {
    this.visible = on
    for (const e of this.entries) {
      // Not tied to the object's own visibility, which may change while the cut is on (cell layer, animations): a hidden
      // object leaves the stencil at zero, so its cap draws nothing.
      e.cap.visible = on
      for (const s of e.stencil) s.visible = on
    }
  }

  /** Swap every cap to its slide material for one render (the slide pass), then back. */
  withSlideMaterials(fn: () => void) {
    for (const e of this.entries) if (e.slideMat) e.cap.material = e.slideMat
    try {
      fn()
    } finally {
      for (const e of this.entries) e.cap.material = e.capMat
    }
  }

  forEachSlideMaterial(fn: (sid: string, m: THREE.ShaderMaterial) => void) {
    for (const e of this.entries) if (e.slideMat) fn(e.sid, e.slideMat)
  }

  get count() {
    return this.entries.length
  }

  recolor(colorOf: (sid: string) => THREE.Color) {
    for (const e of this.entries) e.capMat.color.copy(colorOf(e.stain))
  }

  clear() {
    for (const e of this.entries) {
      for (const s of e.stencil) {
        s.removeFromParent()
        ;(s.material as THREE.Material).dispose()
      }
      e.cap.removeFromParent()
      e.capMat.dispose()
      e.slideMat?.dispose()
    }
    this.entries = []
  }

  dispose() {
    this.clear()
    this.planeGeo.dispose()
  }
}
