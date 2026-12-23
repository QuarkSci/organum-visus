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
  /** Bounds of the section in the plane's own (u, v) axes: only this part of the cap is drawn. */
  area: THREE.Box2
  capMat: THREE.MeshBasicMaterial
  /** Virtual-slide material (CL-1): same stencil test, procedural H&E texture. */
  slideMat: THREE.ShaderMaterial | null
  /** Source instances held by the stencil copies now, and the source matrix version they were copied from. */
  cut: number[]
  cutVersion: number
  /** Local bounds of a plain mesh, and the position version they were measured from (animations move vertices). */
  box: THREE.Box3
  boxVersion: number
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
      const area = new THREE.Box2()
      cap.onBeforeRender = (r, _s, cam) => this.scissor(r, cam, area)
      cap.onAfterRender = (r) => {
        r.state.setScissorTest(false)
        r.clearStencil()
      }
      cap.visible = this.visible
      this.group.add(cap)
      this.entries.push({ sid, stain: stainSid, object, stencil, cap, area, capMat, slideMat, cut: [], cutVersion: -1, box: new THREE.Box3(), boxVersion: -1 })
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

  private q = new THREE.Quaternion()
  private u = new THREE.Vector3()
  private v = new THREE.Vector3()
  private p = new THREE.Vector3()
  /** Bounds of the current section in the plane's own (u, v) axes. */
  private rect = new THREE.Box2()
  private corner = new THREE.Vector2()

  /**
   * Follow the clip plane. Runs every frame. Each cap is drawn only where its own object is cut (see scissor), and
   * objects off the plane draw nothing: dozens of quads larger than the screen, multisampled at DPR 2, cost most of
   * the frame. The quads themselves stay identical, so all caps have exactly the same depth and never z-fight.
   */
  sync() {
    if (!this.visible) return
    this.q.setFromUnitVectors(UP, this.plane.normal)
    this.u.set(1, 0, 0).applyQuaternion(this.q)
    this.v.set(0, 1, 0).applyQuaternion(this.q)
    this.plane.coplanarPoint(this.origin)
    for (const e of this.entries) {
      this.rect.makeEmpty()
      if (isShown(e.object)) {
        if ((e.object as THREE.InstancedMesh).isInstancedMesh) this.cullInstances(e)
        else this.boundMesh(e)
      }
      const on = !this.rect.isEmpty()
      e.cap.visible = on
      for (const s of e.stencil) s.visible = on
      if (!on) continue
      e.area.copy(this.rect)
      e.cap.quaternion.copy(this.q)
      e.cap.position.copy(this.origin)
    }
  }

  private origin = new THREE.Vector3()
  private view = new THREE.Vector4()

  /** Limits the next draw to the screen rectangle around a section (no limit when it reaches behind the camera). */
  private scissor(r: THREE.WebGLRenderer, cam: THREE.Camera, area: THREE.Box2) {
    let x0 = 1
    let y0 = 1
    let x1 = -1
    let y1 = -1
    for (let i = 0; i < 4; i++) {
      this.p
        .copy(this.plane.normal)
        .multiplyScalar(-this.plane.constant)
        .addScaledVector(this.u, i & 1 ? area.max.x : area.min.x)
        .addScaledVector(this.v, i & 2 ? area.max.y : area.min.y)
        .applyMatrix4(cam.matrixWorldInverse)
      if ((cam as THREE.PerspectiveCamera).isPerspectiveCamera && this.p.z > -(cam as THREE.PerspectiveCamera).near) return
      this.p.applyMatrix4(cam.projectionMatrix)
      x0 = Math.min(x0, this.p.x)
      y0 = Math.min(y0, this.p.y)
      x1 = Math.max(x1, this.p.x)
      y1 = Math.max(y1, this.p.y)
    }
    const { x, y, z: w, w: h } = r.getCurrentViewport(this.view)
    const px = (t: number, o: number, n: number) => o + ((Math.min(1, Math.max(-1, t)) + 1) / 2) * n
    const l = Math.max(0, Math.floor(px(x0, x, w)) - 2) // two spare pixels cover multisampled edges
    const b = Math.max(0, Math.floor(px(y0, y, h)) - 2)
    this.view.set(l, b, Math.max(1, Math.ceil(px(x1, x, w)) + 2 - l), Math.max(1, Math.ceil(px(y1, y, h)) + 2 - b))
    r.state.scissor(this.view)
    r.state.setScissorTest(true)
  }

  /** Section bounds of a plain mesh: its box projected on the plane, or nothing when the plane misses the box. */
  private boundMesh(e: Entry) {
    const pos = e.object.geometry.attributes.position as THREE.BufferAttribute
    if (e.boxVersion !== pos.version) {
      e.box.setFromBufferAttribute(pos)
      e.boxVersion = pos.version
    }
    e.object.updateWorldMatrix(true, false)
    let lo = Infinity
    let hi = -Infinity
    for (let i = 0; i < 8; i++) {
      this.p.set(i & 1 ? e.box.max.x : e.box.min.x, i & 2 ? e.box.max.y : e.box.min.y, i & 4 ? e.box.max.z : e.box.min.z).applyMatrix4(e.object.matrixWorld)
      const d = this.plane.distanceToPoint(this.p)
      lo = Math.min(lo, d)
      hi = Math.max(hi, d)
      this.rect.expandByPoint(this.corner.set(this.p.dot(this.u), this.p.dot(this.v)))
    }
    if (lo > 0 || hi < 0) this.rect.makeEmpty()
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
      if (Math.abs(this.plane.distanceToPoint(this.sphere.center)) <= this.sphere.radius) {
        cut.push(i)
        const { center, radius } = this.sphere
        const x = center.dot(this.u)
        const y = center.dot(this.v)
        this.rect.expandByPoint(this.corner.set(x - radius, y - radius))
        this.rect.expandByPoint(this.corner.set(x + radius, y + radius))
      }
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
    // sync() shows them one by one, every frame, because an object may appear or move while the cut is on.
    for (const e of this.entries) for (const o of [e.cap, ...e.stencil]) o.visible = false
    this.sync()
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

  /**
   * Adds the cut faces to a depth buffer that already holds the clipped scene (AO pass; the target needs a stencil).
   * Caps that are see-through on screen write no depth, so the shading of what lies behind them stays.
   */
  renderDepth(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    if (!this.visible) return
    const clear = this.entries.filter((e) => e.capMat.colorWrite === false && e.capMat.depthWrite)
    const layers = camera.layers.mask
    for (const e of clear) e.capMat.depthWrite = false
    camera.layers.set(SLIDE_LAYER)
    try {
      renderer.render(scene, camera)
    } finally {
      camera.layers.mask = layers
      for (const e of clear) e.capMat.depthWrite = true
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
