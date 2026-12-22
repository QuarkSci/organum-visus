// Virtual slide (CL-1): the current cut seen face-on as an H&E preparation.
//
// An orthographic camera looks at the clip plane from the removed side, along the plane normal. It renders only
// SLIDE_LAYER (the stencil copies and caps of caps.ts), with every cap swapped to a procedural H&E material
// (slideShader.ts), into an off-screen target. The pixels are read back into a 2D canvas in the side panel.
// The slide is re-rendered only when something changes (cut, scene, explode, selection, animation, size), at most
// ~12 times a second. It is always H&E, whatever the 3D view mode is.

import * as THREE from 'three'
import { heColor, stainClass } from './palette'
import { SLIDE_LAYER, type Caps } from './caps'
import { ANGLE_OVERRIDE, PATTERN, PATTERN_OF_CLASS, PATTERN_OVERRIDE, slideFragment, slideVertex } from './slideShader'

const HEMATOXYLIN = '#592275' // atlas fig. 129, ONL nuclei
const GLASS = '#fbf3f3'
const MIN_INTERVAL = 80 // ms between renders while something keeps changing
const MIN_FEATURE_PX = 2.6
const MAX_ZOOM = 60 // a 0.4 mm iris in a 12 mm field needs ~20×

export interface SlideInfo {
  /** Real micrometres per CSS pixel of the slide canvas. */
  umPerCssPx: number
  /** Cut axis label for the caption. */
  axis: string
}

/** "1 birlik = 10 mkm" → µm per world unit. */
export function umPerUnit(scale: string | undefined): number {
  const m = scale && /=\s*([\d.,]+)\s*(\S+)/.exec(scale)
  if (!m) return 1
  const v = parseFloat(m[1].replace(',', '.'))
  const u = m[2].toLowerCase()
  if (u.startsWith('mm')) return v * 1000
  if (u.startsWith('nm')) return v / 1000
  if (u === 'm') return v * 1e6
  return v // mkm / µm
}

function srgb(hex: string): THREE.Vector3 {
  const c = new THREE.Color(hex)
  const o = { r: 0, g: 0, b: 0 }
  c.getRGB(o, THREE.SRGBColorSpace)
  return new THREE.Vector3(o.r, o.g, o.b)
}

function seedOf(sid: string): number {
  let h = 2166136261
  for (let i = 0; i < sid.length; i++) h = Math.imul(h ^ sid.charCodeAt(i), 16777619)
  return ((h >>> 0) % 1000) / 1000
}

export class SlideRenderer {
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10)
  private rt: THREE.WebGLRenderTarget | null = null
  private buf = new Uint8Array(4)
  private canvas: HTMLCanvasElement | null = null
  private ctx2d: CanvasRenderingContext2D | null = null
  private img: ImageData | null = null
  private dirty = true
  private last = 0
  private listeners = new Set<(i: SlideInfo) => void>()
  private info: SlideInfo = { umPerCssPx: 1, axis: 'z' }
  /** User zoom/pan (CL-1b): zoom ≥ 1; pan = offset of the view centre in fitted half-widths (−1..1). */
  private view = { zoom: 1, px: 0, py: 0 }

  // Shared uniforms (same object in every slide material).
  private shared = {
    uU: { value: new THREE.Vector3(1, 0, 0) },
    uV: { value: new THREE.Vector3(0, 1, 0) },
    uUm: { value: 1 },
    uMinFeat: { value: 1 },
    uHem: { value: srgb(HEMATOXYLIN) },
    uGlass: { value: srgb(GLASS) },
  }

  // Plane basis of the last render (for picking).
  private center = new THREE.Vector3()
  private u = new THREE.Vector3()
  private v = new THREE.Vector3()
  private n = new THREE.Vector3()
  private halfW = 1
  private halfH = 1

  constructor() {
    this.camera.layers.set(SLIDE_LAYER)
  }

  /** Material factory handed to Caps: one per capped sid. */
  material = (sid: string): THREE.ShaderMaterial => {
    const cls = stainClass(sid)
    const pattern = PATTERN_OVERRIDE[sid] ?? (cls ? PATTERN_OF_CLASS[cls] : 'plain')
    const m = new THREE.ShaderMaterial({
      uniforms: {
        ...this.shared,
        uColor: { value: srgb(heColor(sid)) },
        uPattern: { value: PATTERN[pattern] },
        uSeed: { value: seedOf(sid) },
        uAng: { value: ANGLE_OVERRIDE[sid] ?? (seedOf(sid) - 0.5) * 0.3 },
        uSel: { value: 0 },
      },
      vertexShader: slideVertex,
      fragmentShader: slideFragment,
    })
    m.userData.sid = sid
    return m
  }

  attach(canvas: HTMLCanvasElement | null) {
    this.canvas = canvas
    this.ctx2d = canvas?.getContext('2d') ?? null
    this.img = null
    this.dirty = true
  }

  get attached() {
    return !!this.canvas
  }

  invalidate() {
    this.dirty = true
  }

  get zoom() {
    return this.view.zoom
  }

  setView(zoom: number, px: number, py: number) {
    const c = (v: number) => Math.max(-1, Math.min(1, v))
    const z = Math.max(1, Math.min(MAX_ZOOM, zoom))
    this.view = z === 1 ? { zoom: 1, px: 0, py: 0 } : { zoom: z, px: c(px), py: c(py) }
    this.dirty = true
  }

  resetView() {
    this.setView(1, 0, 0)
  }

  /** Zoom by `factor` keeping the canvas point (x, y in 0..1) where it is. */
  zoomAt(factor: number, x = 0.5, y = 0.5) {
    const { zoom, px, py } = this.view
    const z = Math.max(1, Math.min(MAX_ZOOM, zoom * factor))
    const pu = px + (2 * x - 1) / zoom
    const pv = py + (1 - 2 * y) / zoom
    this.setView(z, pu - (2 * x - 1) / z, pv - (1 - 2 * y) / z)
  }

  /** Drag the slide by (dx, dy) canvas fractions. */
  panBy(dx: number, dy: number) {
    const { zoom, px, py } = this.view
    if (zoom === 1) return
    this.setView(zoom, px - (2 * dx) / zoom, py + (2 * dy) / zoom)
  }

  onRender(cb: (i: SlideInfo) => void) {
    this.listeners.add(cb)
    cb(this.info)
    return () => void this.listeners.delete(cb)
  }

  /** Called once per engine frame; renders only when dirty and not too soon after the last render. */
  maybeRender(
    now: number,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    root: THREE.Object3D,
    caps: Caps,
    plane: THREE.Plane,
    opts: { scale?: string; selected: string | null; axis: string },
  ) {
    if (!this.dirty || !this.canvas || !this.ctx2d || caps.count === 0) return
    if (now - this.last < MIN_INTERVAL) return
    const w = this.canvas.width
    const h = this.canvas.height
    if (w < 2 || h < 2) return
    this.dirty = false
    this.last = now

    // Frame: the part of the model's bounds that lies in the cut plane, fitted into the canvas.
    const box = new THREE.Box3()
    // traverseVisible skips whole hidden groups (cell layer off, a scene's alternative view), not just hidden meshes.
    root.traverseVisible((o) => {
      if ((o as THREE.Mesh).isMesh && !o.userData.ovInternal && !o.userData.helper) box.expandByObject(o)
    })
    if (box.isEmpty()) return
    this.n.copy(plane.normal) // kept side is +n
    plane.coplanarPoint(this.center)
    const up = Math.abs(this.n.y) > 0.9 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)
    this.u.crossVectors(up, this.n).normalize() // camera right when looking along +n
    this.u.negate()
    this.v.crossVectors(this.n, this.u).normalize()
    this.v.negate()
    let minU = Infinity,
      maxU = -Infinity,
      minV = Infinity,
      maxV = -Infinity
    const c = new THREE.Vector3()
    for (let i = 0; i < 8; i++) {
      c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(this.center)
      const a = c.dot(this.u)
      const b = c.dot(this.v)
      minU = Math.min(minU, a)
      maxU = Math.max(maxU, a)
      minV = Math.min(minV, b)
      maxV = Math.max(maxV, b)
    }
    const cu = (minU + maxU) / 2
    const cv = (minV + maxV) / 2
    this.center.addScaledVector(this.u, cu).addScaledVector(this.v, cv)
    const aspect = w / h
    let hw = ((maxU - minU) / 2) * 1.08
    let hh = ((maxV - minV) / 2) * 1.08
    if (hw / hh > aspect) hh = hw / aspect
    else hw = hh * aspect
    // User zoom/pan on top of the fitted frame.
    this.center.addScaledVector(this.u, this.view.px * hw).addScaledVector(this.v, this.view.py * hh)
    hw /= this.view.zoom
    hh /= this.view.zoom
    this.halfW = hw
    this.halfH = hh

    const depth = box.getSize(new THREE.Vector3()).length() + 1
    const cam = this.camera
    cam.left = -hw
    cam.right = hw
    cam.top = hh
    cam.bottom = -hh
    cam.near = depth * 0.01
    cam.far = depth * 3
    cam.position.copy(this.center).addScaledVector(this.n, -depth)
    cam.up.copy(this.v)
    cam.lookAt(this.center)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()

    const um = umPerUnit(opts.scale)
    const umPerPx = ((2 * hw) / w) * um
    this.shared.uU.value.copy(this.u)
    this.shared.uV.value.copy(this.v)
    this.shared.uUm.value = um
    this.shared.uMinFeat.value = umPerPx * MIN_FEATURE_PX
    caps.forEachSlideMaterial((sid, m) => {
      m.uniforms.uSel.value = sid === opts.selected ? 1 : 0
    })

    // Off-screen pass.
    if (!this.rt || this.rt.width !== w || this.rt.height !== h) {
      this.rt?.dispose()
      this.rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: true, samples: 4 })
      this.buf = new Uint8Array(w * h * 4)
      this.img = null
    }
    const prevTarget = renderer.getRenderTarget()
    const prevBg = scene.background
    scene.background = null
    renderer.setRenderTarget(this.rt)
    renderer.clear(true, true, true)
    caps.withSlideMaterials(() => renderer.render(scene, cam))
    renderer.setRenderTarget(prevTarget)
    scene.background = prevBg
    renderer.readRenderTargetPixels(this.rt, 0, 0, w, h, this.buf)

    // Flip rows into the 2D canvas.
    if (!this.img || this.img.width !== w || this.img.height !== h) this.img = this.ctx2d.createImageData(w, h)
    const row = w * 4
    const out = this.img.data
    for (let y = 0; y < h; y++) out.set(this.buf.subarray((h - 1 - y) * row, (h - y) * row), y * row)
    this.ctx2d.putImageData(this.img, 0, 0)

    const cssW = this.canvas.clientWidth || w
    this.info = { umPerCssPx: ((2 * hw) / cssW) * um, axis: opts.axis }
    for (const cb of this.listeners) cb(this.info)
  }

  /** World point on the cut plane under (x, y) in 0..1 canvas coordinates of the last render. */
  pointAt(x: number, y: number): { p: THREE.Vector3; dir: THREE.Vector3 } {
    const p = this.center
      .clone()
      .addScaledVector(this.u, (x * 2 - 1) * this.halfW)
      .addScaledVector(this.v, (1 - y * 2) * this.halfH)
    return { p, dir: this.n.clone() }
  }

  dispose() {
    this.rt?.dispose()
    this.listeners.clear()
  }
}
