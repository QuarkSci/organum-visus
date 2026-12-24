// The 3D engine (CL-0): renderer, camera, controls, lights, SceneCtx for scene modules, material(sid) factory,
// picking (userData.sid, InstancedMesh too), hover/selection highlight, clip plane + section caps, explode,
// scene loading and zoom-in navigation, scene animations, the virtual H&E slide of the cut (CL-1, slide.ts).
// Exposed as window.__engine in dev.

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh'
import type { Lang, SceneAnimation, SceneCtx, ViewMode } from '@/contract'
import { hasScene, loadScene, type AnyScene, type SceneKey } from '@/scenes'
import { useOV, type SceneInfo } from '@/store/useOV'
import { isChunkError, reloadStaleTab } from '@/lib/staleTab'
import { t } from '@/ui/strings'
import { colorFor } from './palette'
import { applyMaterialMode, createTissueMaterial, setHighlight } from './materials'
import { LightAO } from './ao'
import { Caps, isShown } from './caps'
import { SlideRenderer } from './slide'
import { PointerTap } from './PointerTap'

THREE.Mesh.prototype.raycast = acceleratedRaycast
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree

const HOVER = new THREE.Color('#ffffff')
const SELECT = new THREE.Color('#4da3ff')
const hsl = { h: 0, s: 0, l: 0 }
/** Close to the accent blue in hue, so an accent tint would be invisible on it. */
function isAccentLike(c: THREE.Color) {
  c.getHSL(hsl, THREE.SRGBColorSpace)
  const chroma = 2 * hsl.s * Math.min(hsl.l, 1 - hsl.l) // bluish white (cornea) has a high s but no real colour
  return chroma > 0.2 && Math.abs(hsl.h - 0.586) < 0.09
}
const FAR = 1e9 // clip plane constant that clips nothing (the plane stays in clipPlanes: the array is never reassigned)

export interface ProjectedLayer {
  sid: string
  ax: number
  ay: number
  bx: number
  by: number
  visible: boolean
}

export interface EngineHooks {
  onHover?(sid: string | null, x: number, y: number): void
  onLayers?(items: ProjectedLayer[]): void
}

interface Pick {
  sid: string
  object: THREE.Object3D
  point: THREE.Vector3
}

interface CamTween {
  p0: THREE.Vector3
  t0: THREE.Vector3
  p1: THREE.Vector3
  t1: THREE.Vector3
  start: number
  dur: number
}

/** Aspect ratio scene frames are authored for (1280 × 760 desktop view). */
const FRAME_ASPECT = 1280 / 760

export class Engine {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(40, 1, 0.01, 1000)
  readonly controls: OrbitControls
  /** Scene module content goes here; replaced on every scene switch. */
  root = new THREE.Group()
  readonly clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), FAR)
  /** Shared with every material. NEVER reassign this array (materials hold the reference). */
  readonly clipPlanes: THREE.Plane[] = [this.clipPlane]
  readonly ctx: SceneCtx
  module: AnyScene | null = null

  private hemi = new THREE.HemisphereLight('#fffaf5', '#4b5263', 0.32)
  private key = new THREE.DirectionalLight('#fff5ea', 1.18)
  private rim = new THREE.DirectionalLight('#b8d4ff', 0.55)
  private envRT: THREE.WebGLRenderTarget
  /** Lightweight screen-space AO overlay (enabled in 'real' mode; configurable). */
  readonly ao: LightAO
  private mats = new Map<string, THREE.MeshPhysicalMaterial>()
  private modeSubs = new Set<(m: ViewMode) => void>()
  private cellSubs = new Set<(on: boolean) => void>()
  private caps = new Caps(this.clipPlane, this.clipPlanes)
  /** Virtual H&E slide of the current cut (side panel). */
  readonly slide = new SlideRenderer()
  private pickables: THREE.Object3D[] = []
  private bounds = new THREE.Box3()
  private cutBounds = new THREE.Box3() // range of the cut slider; its middle is the default cut
  private explodeBase = new Map<THREE.Object3D, { base: THREE.Vector3; off: THREE.Vector3 }>()
  private explodeNow = 0
  private projA = new THREE.Vector3()
  private projB = new THREE.Vector3()
  private tween: CamTween | null = null
  /** Pose the engine framed the scene with; while the camera is still there, a window resize frames it again. */
  private framed: { p: THREE.Vector3; t: THREE.Vector3 } | null = null
  /** Smoothed view offset (CSS px) that keeps the model clear of the phone bottom sheet and the open sidebar. */
  private viewOffset = new THREE.Vector2()
  private viewGoal = new THREE.Vector2()
  private viewGoalAt: number | null = null
  private viewKey = ''
  private clock = new THREE.Clock()
  private time = 0
  private raycaster = new THREE.Raycaster()
  private probe = new THREE.Raycaster()
  private tap = new PointerTap()
  private lastTap = { t: 0, sid: '' }
  private hoverQueued: { x: number; y: number } | null = null
  private anim: { a: SceneAnimation; start: number; step: number } | null = null
  private openSeq = 0
  private unsub: () => void
  private ro: ResizeObserver

  private host: HTMLElement
  private hooks: EngineHooks

  constructor(host: HTMLElement, hooks: EngineHooks = {}) {
    this.host = host
    this.hooks = hooks
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: false })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.localClippingEnabled = true
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.86
    this.renderer.setClearColor(0x000000, 0)
    host.appendChild(this.renderer.domElement)

    // Soft studio PMREM environment for realistic tissue shading in 'real' mode.
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    this.envRT = pmrem.fromScene(room, 0.04)
    room.dispose()
    pmrem.dispose()

    this.ao = new LightAO(this.clipPlanes)

    this.caps.slideMaterial = this.slide.material
    this.raycaster.firstHitOnly = false // clipped hits must be skippable
    this.probe.firstHitOnly = false // section parity needs every crossing

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.09
    this.controls.screenSpacePanning = true

    this.key.position.set(1.15, 1.35, 0.72)
    this.rim.position.set(-0.95, 0.5, -0.85)
    this.camera.add(this.key, this.rim) // key & rim follow the view for consistent sculptural depth
    this.scene.add(this.camera, this.hemi, this.root, this.caps.group)

    const store = useOV.getState()
    this.ctx = {
      THREE,
      root: this.root,
      camera: this.camera,
      material: (sid, opts) => this.material(sid, opts),
      mode: () => useOV.getState().mode,
      onMode: (cb) => {
        this.modeSubs.add(cb)
        return () => this.modeSubs.delete(cb)
      },
      clipPlanes: this.clipPlanes,
      lang: (): Lang => useOV.getState().lang,
      cells: () => useOV.getState().cells,
      onCells: (cb) => {
        this.cellSubs.add(cb)
        return () => this.cellSubs.delete(cb)
      },
    }
    this.applyMode(store.mode)

    this.unsub = useOV.subscribe((s, prev) => {
      if (s.scene !== prev.scene && s.scene) void this.open(s.scene)
      if (s.mode !== prev.mode || s.theme !== prev.theme) this.applyMode(s.mode)
      if (s.cells !== prev.cells) this.applyCells(s.cells)
      if (s.selected !== prev.selected || s.hovered !== prev.hovered) this.applyHighlight()
      if (s.selected !== prev.selected) this.slide.invalidate()
      if (s.clip !== prev.clip) this.applyClip()
      if (s.anim?.id !== prev.anim?.id) this.startAnim(s.anim?.id ?? null)
    })

    const el = this.renderer.domElement
    el.addEventListener('pointerdown', this.onDown)
    el.addEventListener('pointermove', this.onMove)
    el.addEventListener('pointerup', this.onUp)
    el.addEventListener('pointercancel', this.onCancel)
    el.addEventListener('pointerleave', this.onLeave)

    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(host)
    this.resize()
    this.renderer.setAnimationLoop(this.frame)
    if (store.scene) void this.open(store.scene)
  }

  /* ---------------------------------------------------------------- materials */

  material(sid: string, opts?: { transparent?: boolean; opacity?: number }): THREE.Material {
    const transparent = !!opts?.transparent || (opts?.opacity ?? 1) < 1
    const opacity = opts?.opacity ?? 1
    const key = `${sid}|${transparent ? 1 : 0}|${opacity}`
    let m = this.mats.get(key)
    if (!m) {
      const mode = useOV.getState().mode
      m = createTissueMaterial(sid, mode, { transparent, opacity, clipPlanes: this.clipPlanes }, useOV.getState().theme === 'light')
      m.userData.ovShared = true // cached across scenes: never disposed on scene switch
      this.mats.set(key, m)
    }
    return m
  }

  private colorOf = (sid: string) => {
    const c = new THREE.Color(colorFor(sid, useOV.getState().mode, useOV.getState().theme === 'light'))
    const { selected, mode } = useOV.getState()
    // H&E: brighten without shifting hue (the stain colour is the information); elsewhere tint toward the accent.
    if (sid !== selected) return c
    if (mode === 'he') return c.lerp(HOVER, 0.3)
    return isAccentLike(c) ? c.lerp(HOVER, 0.42) : c.lerp(SELECT, 0.65)
  }

  /** v2 cell level: toggle every object tagged userData.cellLayer, then tell the scene (it may swap detail). */
  private applyCells(on: boolean) {
    this.root.traverse((o) => {
      if (o.userData.cellLayer) o.visible = on
    })
    for (const cb of this.cellSubs) cb(on)
    this.slide.invalidate()
  }

  private applyMode(mode: ViewMode) {
    const isReal = mode === 'real'
    const isAtlas = mode === 'atlas'
    const isHE = mode === 'he'
    const isLight = useOV.getState().theme === 'light'
    for (const m of this.mats.values()) applyMaterialMode(m, mode, isLight)
    this.scene.environment = isReal || isAtlas ? this.envRT.texture : null
    // Real: ACESFilmic for soft fresh-tissue rolloff; Atlas: NeutralToneMapping so rich illustration hues never wash out.
    this.renderer.toneMapping = isReal ? THREE.ACESFilmicToneMapping : isAtlas ? THREE.NeutralToneMapping : THREE.NoToneMapping
    if (isLight) {
      // Light room: slightly deeper ground fill and balanced exposure so white tissues (sclera, cornea, lens) keep crisp form.
      this.renderer.toneMappingExposure = isReal ? 0.82 : isAtlas ? 0.9 : 1.0
      this.hemi.color.set(isHE ? '#fff8fa' : '#f8fafd')
      this.hemi.groundColor.set(isHE ? '#887882' : isReal ? '#5e6a7e' : '#748096')
      this.hemi.intensity = isHE ? 2.45 : isReal ? 0.34 : isAtlas ? 0.48 : 1.35
      this.key.intensity = isHE ? 1.05 : isReal ? 1.12 : isAtlas ? 1.04 : 1.65
      this.rim.color.set('#7fa8e0')
      this.rim.intensity = isHE ? 0 : isReal ? 0.42 : isAtlas ? 0.3 : 0.32
    } else {
      // Dark studio: unchanged from master.
      this.renderer.toneMappingExposure = isReal ? 0.86 : isAtlas ? 0.92 : 1.0
      this.hemi.color.set('#fffaf5')
      this.hemi.groundColor.set('#4b5263')
      this.hemi.intensity = isHE ? 2.9 : isReal ? 0.32 : isAtlas ? 0.52 : 1.55
      this.key.intensity = isHE ? 1.1 : isReal ? 1.18 : isAtlas ? 1.08 : 1.75
      this.rim.color.set('#b8d4ff')
      this.rim.intensity = isHE ? 0 : isReal ? 0.55 : isAtlas ? 0.34 : 0.35
    }
    this.applyHighlight()
    for (const cb of this.modeSubs) cb(mode)
  }

  private applyHighlight(pulse = 0) {
    const { selected, hovered, anim, mode } = useOV.getState()
    const he = mode === 'he'
    const animSid = anim && this.module?.animations?.find((a) => a.id === anim.id)?.steps[anim.step]?.sid
    for (const m of this.mats.values()) {
      const sid = m.userData.sid
      // H&E: lighten without shifting hue (the stain colour is the information); elsewhere tint toward the accent.
      // A structure that is blue itself (some schema / atlas colours) is lightened too: the blue tint would not show.
      const white = he || isAccentLike(m.color)
      const k = sid === selected ? 1 : sid === animSid ? 0.3 + 0.5 * pulse : sid === hovered ? 0.3 : 0
      setHighlight(m, white ? HOVER : SELECT, k * (he ? 0.3 : white ? 0.42 : 0.8), white ? 0 : mode === 'schema' ? 0.5 : 1)
    }
    this.caps.recolor(this.colorOf)
  }

  /* ---------------------------------------------------------------- scenes */

  async open(key: SceneKey) {
    const seq = ++this.openSeq
    useOV.setState({ loading: true, ready: false })
    let mod: AnyScene
    try {
      mod = await loadScene(key)
    } catch (e) {
      if (seq !== this.openSeq) return
      const stale = isChunkError(e)
      if (stale && reloadStaleTab(key)) return // keeps "loading" on screen until the page is back
      console.error(e)
      useOV.setState({ loading: false, error: t(useOV.getState().lang)[stale ? 'loadFailed' : 'sceneFailed'] })
      return
    }
    if (seq !== this.openSeq) return
    this.unload()
    this.module = mod
    try {
      await mod.build(this.ctx)
    } catch (e) {
      console.error(e)
      useOV.setState({ loading: false, error: `Sahna qurilmadi: ${(e as Error).message}` })
      return
    }
    if (seq !== this.openSeq) return
    this.applyCells(useOV.getState().cells)
    this.afterBuild(mod, key)
    this.applyMode(useOV.getState().mode)
    this.applyClip()
    this.applyHighlight()
    // Two frames so the first render is on screen before scripts take screenshots.
    requestAnimationFrame(() => requestAnimationFrame(() => seq === this.openSeq && useOV.setState({ loading: false, ready: true })))
  }

  private afterBuild(mod: AnyScene, key: SceneKey) {
    this.root.updateMatrixWorld(true)
    const size = new THREE.Box3().setFromObject(this.root).getSize(new THREE.Vector3()).length() || 1
    // The cut slider spans the main view only: a scene may hold a second, usually hidden view of another size
    // (a direct child of root with userData.altView, e.g. the whole anterior segment shown during a cornea animation).
    this.bounds.makeEmpty()
    for (const o of this.root.children) if (!o.userData.altView) this.bounds.expandByObject(o)
    // A scene can widen the cut range so that the default cut (its middle) goes through the part that matters.
    this.cutBounds.copy(this.bounds)
    for (const o of this.root.children) if (o.userData.cutBox) this.cutBounds.union(o.userData.cutBox)

    // Pickables: meshes that carry (or inherit) a sid; not engine-internal helpers.
    this.pickables = []
    const capped: { object: THREE.Mesh; sid: string; stain?: string }[] = []
    const sids = new Set<string>()
    let hasCells = false
    this.root.traverse((o) => {
      if (o.userData.cellLayer) hasCells = true
      if (!(o as THREE.Mesh).isMesh || o.userData.ovInternal || o.userData.helper) return
      const sid = sidOf(o)
      if (!sid) return
      this.pickables.push(o)
      sids.add(sid)
      const mesh = o as THREE.Mesh
      const g = mesh.geometry
      if (g.index ? g.index.count / 3 > 4000 : (g.attributes.position?.count ?? 0) / 3 > 4000) g.computeBoundsTree()
      if (!o.userData.noCap) capped.push({ object: mesh, sid, stain: o.userData.stain })
    })
    this.caps.build(capped, size * 4, this.colorOf)
    this.ao.radius = Math.max(0.5, size * 0.04)
    this.slide.invalidate()

    // Explode: direct children of root whose sid has an offset.
    this.explodeBase.clear()
    this.explodeNow = 0
    if (mod.explode)
      for (const o of this.root.children) {
        const off = o.userData.sid && mod.explode[o.userData.sid]
        if (off) this.explodeBase.set(o, { base: o.position.clone(), off: new THREE.Vector3(...off) })
      }

    // Camera framing (frames are authored for a landscape desktop view; narrow screens back the camera off).
    const { p, t } = this.framePose(mod.frame)
    const dist = p.distanceTo(t) || size
    this.camera.near = dist / 500
    this.camera.far = dist * 60
    this.camera.updateProjectionMatrix()
    this.controls.minDistance = dist * 0.03
    this.controls.maxDistance = dist * 5
    this.framed = { p, t }
    this.flyTo(p, t, this.camera.position.lengthSq() === 0 ? 0 : 0.7)

    const info: SceneInfo = {
      key,
      title: mod.title,
      scale: mod.scale,
      zoomTo: mod.zoomTo ?? {},
      hasExplode: this.explodeBase.size > 0,
      hasCells,
      layers: mod.layers ?? [],
      animations: (mod.animations ?? []).map((a) => ({ id: a.id, title: a.title, duration: a.duration, steps: a.steps })),
      sids: [...sids],
    }
    useOV.setState({ info })
  }

  private unload() {
    this.stopAnim()
    try {
      this.module?.dispose?.()
    } catch (e) {
      console.error(e)
    }
    this.caps.clear()
    const geos = new Set<THREE.BufferGeometry>()
    const own = new Set<THREE.Material>()
    this.root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.geometry) geos.add(mesh.geometry)
      for (const m of [mesh.material ?? []].flat()) if (!m.userData.ovShared) own.add(m)
    })
    for (const g of geos) {
      g.disposeBoundsTree?.()
      g.dispose()
    }
    for (const m of own) m.dispose() // module-made helper materials; shared ctx.material() ones stay cached
    this.root.clear()
    this.pickables = []
    this.explodeBase.clear()
    this.module = null
  }

  /* ---------------------------------------------------------------- clip + explode */

  private applyClip() {
    this.slide.invalidate()
    const { clip } = useOV.getState()
    const axis = new THREE.Vector3(clip.axis === 'x' ? 1 : 0, clip.axis === 'y' ? 1 : 0, clip.axis === 'z' ? 1 : 0)
    if (!clip.on || this.bounds.isEmpty()) {
      this.clipPlane.set(axis.clone().negate(), FAR)
      this.caps.setVisible(false)
      return
    }
    const c = this.cutBounds.getCenter(new THREE.Vector3())
    const half = this.cutBounds.getSize(new THREE.Vector3()).multiplyScalar(0.5)
    const coord = c.dot(axis) + clip.pos * half.dot(axis) * 1.02
    // Kept side: coordinate <= cut (flip: >=). three.js discards points with negative signed distance.
    const n = clip.flip ? axis : axis.clone().negate()
    this.clipPlane.set(n, clip.flip ? -coord : coord)
    this.caps.setVisible(true)
    this.caps.sync()
  }

  private stepExplode(dt: number) {
    const target = useOV.getState().explode
    if (Math.abs(target - this.explodeNow) < 1e-4) return
    this.explodeNow += (target - this.explodeNow) * Math.min(1, dt * 7)
    if (Math.abs(target - this.explodeNow) < 1e-3) this.explodeNow = target
    const e = easeInOut(this.explodeNow)
    for (const [o, { base, off }] of this.explodeBase) o.position.copy(base).addScaledVector(off, e)
    this.slide.invalidate()
  }

  /* ---------------------------------------------------------------- animations */

  private startAnim(id: string | null) {
    this.stopAnim()
    if (!id) {
      this.applyHighlight() // drop the highlight of the last step
      return
    }
    const a = this.module?.animations?.find((x) => x.id === id)
    if (!a) return
    // Finish a running camera move first: an animation may set its own view, which the tween would overwrite.
    if (this.tween) {
      this.camera.position.copy(this.tween.p1)
      this.controls.target.copy(this.tween.t1)
      this.tween = null
    }
    a.play()
    this.anim = { a, start: this.time, step: 0 }
    this.applyHighlight()
  }

  private stopAnim() {
    if (!this.anim) return
    try {
      this.anim.a.stop()
    } catch (e) {
      console.error(e)
    }
    this.anim = null
  }

  private stepAnim() {
    if (!this.anim) return
    const { a, start } = this.anim
    const el = this.time - start
    if (el >= a.duration) {
      this.stopAnim()
      useOV.setState({ anim: null }) // -> startAnim(null) restores the highlight
      return
    }
    let step = 0
    a.steps.forEach((s, i) => {
      if (s.t <= el) step = i
    })
    const progress = el / a.duration
    const cur = useOV.getState().anim
    if (cur && (cur.step !== step || Math.abs(cur.progress - progress) > 0.01)) useOV.setState({ anim: { ...cur, step, progress } })
    this.anim.step = step
    this.applyHighlight(0.5 + 0.5 * Math.sin(this.time * 5))
  }

  /* ---------------------------------------------------------------- camera */

  flyTo(p: THREE.Vector3, t: THREE.Vector3, dur = 0.7) {
    if (dur <= 0) {
      this.camera.position.copy(p)
      this.controls.target.copy(t)
      this.controls.update()
      this.tween = null
      return
    }
    this.tween = { p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1: p.clone(), t1: t.clone(), start: this.time, dur }
  }

  /** Zoom the camera onto one structure (double-click on a structure that has no zoomTo scene). */
  focus(object: THREE.Object3D) {
    const b = new THREE.Box3().setFromObject(object)
    if (b.isEmpty()) return
    const c = b.getCenter(new THREE.Vector3())
    const r = b.getSize(new THREE.Vector3()).length() / 2
    const dir = this.camera.position.clone().sub(this.controls.target).normalize()
    const d = Math.max(r / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)), this.controls.minDistance * 1.5)
    this.flyTo(c.clone().addScaledVector(dir, d * 1.1), c)
  }

  reset() {
    if (!this.module) return
    const { p, t } = this.framePose(this.module.frame)
    this.framed = { p, t }
    this.flyTo(p, t)
  }

  /** The window changed shape (rotated tablet, resized window): frame the scene again, unless the user has moved the camera. */
  private reframe() {
    if (!this.module || !this.framed) return
    const { p: p0, t: t0 } = this.framed
    const eps = p0.distanceTo(t0) * 0.02 // leftover orbit damping from the previous scene is not a user move
    if ((this.tween?.p1 ?? this.camera.position).distanceTo(p0) > eps || (this.tween?.t1 ?? this.controls.target).distanceTo(t0) > eps) return
    const { p, t } = this.framePose(this.module.frame)
    this.framed = { p, t }
    this.flyTo(p, t, 0)
  }

  /**
   * Scene frames are authored at ~1280 × 760 (aspect FRAME_ASPECT). On a narrower screen (portrait phone / iPad) the
   * horizontal field of view shrinks and the model gets cut at the sides. Keep the same horizontal coverage as on the
   * authored desktop view: project the scene box from the authored pose, and if its half-width no longer fits, move the
   * camera back along the view direction. Scenes already narrow enough on the current screen are left untouched.
   */
  private framePose(frame: { position: [number, number, number]; target: [number, number, number] }) {
    const p = new THREE.Vector3(...frame.position)
    const t = new THREE.Vector3(...frame.target)
    const aspect = this.camera.aspect
    if (aspect >= FRAME_ASPECT) return { p, t }
    const box = new THREE.Box3().setFromObject(this.root)
    if (box.isEmpty()) return { p, t }
    const cam = new THREE.PerspectiveCamera(this.camera.fov, FRAME_ASPECT, this.camera.near, this.camera.far)
    cam.position.copy(p)
    cam.lookAt(t)
    cam.updateMatrixWorld()
    let xRef = 0
    const v = new THREE.Vector3()
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam)
      if (v.z < 1) xRef = Math.max(xRef, Math.abs(v.x))
    }
    // Same camera at the current aspect: NDC x grows by FRAME_ASPECT / aspect. Allowed half-width: what the desktop showed
    // (models that were cropped on purpose stay cropped the same way), but at least 0.92 of the screen.
    let k = Math.max(1, ((FRAME_ASPECT / aspect) * xRef) / Math.max(xRef, 0.92))
    // Phone: a tall model must also fit between the breadcrumb and the dock with its option row open (98 + 177 px).
    const h = this.host.clientHeight || 1
    if (this.host.clientWidth <= 767) {
      cam.position.copy(t).add(p.clone().sub(t).multiplyScalar(k))
      cam.updateMatrixWorld()
      let [lo, hi] = [1, -1]
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam)
        lo = Math.min(lo, v.y)
        hi = Math.max(hi, v.y)
      }
      const tall = (hi - lo) / 2 / Math.max(0.3, 1 - 275 / h)
      if (tall > 1 && hi - lo < 2) k *= tall
    }
    if (k === 1) return { p, t }
    return { p: t.clone().add(p.clone().sub(t).multiplyScalar(k)), t }
  }

  /** World units per CSS pixel at the orbit target (for the scale bar). */
  unitsPerPixel(): number {
    const d = this.camera.position.distanceTo(this.controls.target)
    const h = this.host.clientHeight || 1
    return (2 * d * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / h
  }

  /* ---------------------------------------------------------------- picking */

  pick(clientX: number, clientY: number): Pick | null {
    const r = this.renderer.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
    this.raycaster.setFromCamera(ndc, this.camera)
    const clipOn = useOV.getState().clip.on
    const hits = this.raycaster.intersectObjects(this.pickables, false)
    let first: Pick | null = null
    let firstDist = Infinity
    for (const h of hits) {
      if (!isShown(h.object)) continue
      if (clipOn && this.clipPlane.distanceToPoint(h.point) < 0) continue
      const sid = sidOf(h.object)
      if (sid) {
        first = { sid, object: h.object, point: h.point }
        firstDist = h.distance
        break
      }
    }
    // A section cap in front of the first surface hit: pick the structure that is cut there.
    if (clipOn) {
      const ray = this.raycaster.ray.clone()
      const p = ray.intersectPlane(this.clipPlane, new THREE.Vector3())
      if (p && p.distanceTo(ray.origin) < firstDist) {
        const sid = this.caps.sectionAt(p, ray.direction, this.probe)
        const object = sid && this.pickables.find((o) => sidOf(o) === sid)
        if (sid && object) return { sid, object, point: p }
      }
    }
    if (first) return first
    return null
  }

  private onDown = (e: PointerEvent) => {
    this.tap.down(e.pointerId, e.clientX, e.clientY, e.pointerType === 'touch' ? 10 : 5)
  }

  private onMove = (e: PointerEvent) => {
    this.tap.move(e.pointerId, e.clientX, e.clientY)
    if (e.buttons) return
    this.hoverQueued = { x: e.clientX, y: e.clientY }
  }

  private onUp = (e: PointerEvent) => {
    if (!this.tap.up(e.pointerId, e.clientX, e.clientY)) return
    const hit = this.pick(e.clientX, e.clientY)
    const now = performance.now()
    const dbl = !!hit && now - this.lastTap.t < 350 && this.lastTap.sid === hit.sid
    this.lastTap = { t: dbl ? 0 : now, sid: hit?.sid ?? '' }
    const store = useOV.getState()
    if (!hit) {
      store.select(null)
      return
    }
    if (!dbl) {
      store.select(hit.sid)
      return
    }
    const target = this.module?.zoomTo?.[hit.sid]
    if (target) this.zoomInto(target)
    else this.focus(hit.object)
  }

  /** Open the child scene (zoom-in navigation); shows a toast if that scene is not built yet. */
  zoomInto(target: SceneKey) {
    const store = useOV.getState()
    if (hasScene(target)) store.openScene(target)
    else store.showToast(`${target}: sahna hali tayyor emas`)
  }

  private onCancel = (e: PointerEvent) => this.tap.cancel(e.pointerId)

  private onLeave = () => {
    this.hoverQueued = null
    if (useOV.getState().hovered) useOV.setState({ hovered: null })
    this.hooks.onHover?.(null, 0, 0)
  }

  private processHover() {
    if (!this.hoverQueued) return
    const { x, y } = this.hoverQueued
    this.hoverQueued = null
    const hit = this.pick(x, y)
    const sid = hit?.sid ?? null
    if (useOV.getState().hovered !== sid) useOV.setState({ hovered: sid }) // only on change: no per-move React work
    const r = this.host.getBoundingClientRect()
    this.hooks.onHover?.(sid, x - r.left, y - r.top)
    this.renderer.domElement.style.cursor = sid ? 'pointer' : ''
  }

  /* ---------------------------------------------------------------- loop */

  private resize() {
    const w = this.host.clientWidth || 1
    const h = this.host.clientHeight || 1
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.applyViewOffset(w, h)
    const dpr = this.renderer.getPixelRatio()
    this.ao.resize(Math.round(w * dpr), Math.round(h * dpr))
    this.reframe()
  }

  /** Shift the projection (CSS px) so the model sits in the part of the screen no panel covers. */
  private applyViewOffset(w: number, h: number) {
    const { x, y } = this.viewOffset
    if (Math.abs(x) > 0.5 || Math.abs(y) > 0.5) this.camera.setViewOffset(w, h, x, y, w, h)
    else this.camera.clearViewOffset()
    this.camera.updateProjectionMatrix()
  }

  /**
   * Where the model should sit: above the bottom sheet on a phone, right of the open sidebar on a wide screen
   * (below 1024 px the sidebar is an overlay and moves nothing), and on a phone clear of the option row above the dock. offsetTop / offsetLeft ignore the panels' own slide-in animation.
   */
  private viewOffsetGoal(w: number, h: number, sheet: boolean, sidebar: boolean, options: boolean) {
    const goal = new THREE.Vector2()
    const panel = document.querySelector<HTMLElement>('.inspector')
    if ((sheet && panel) || options) {
      const crumbs = document.querySelector<HTMLElement>('.crumbs')
      const top = crumbs ? crumbs.offsetTop + crumbs.offsetHeight + 6 : 0
      // Never push the top of the model under the breadcrumb.
      const cam = this.camera.clone()
      cam.clearViewOffset()
      cam.position.copy(this.tween?.p1 ?? this.camera.position)
      cam.lookAt(this.tween?.t1 ?? this.controls.target)
      cam.updateMatrixWorld()
      const { min, max } = this.bounds
      let ndcTop = -1
      let ndcBottom = 1
      const v = new THREE.Vector3()
      for (let i = 0; i < 8; i++) {
        v.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).project(cam)
        ndcTop = Math.max(ndcTop, v.y)
        ndcBottom = Math.min(ndcBottom, v.y)
      }
      const modelTop = ((1 - ndcTop) / 2) * h
      if (sheet && panel) goal.y = h / 2 - (top + panel.offsetTop) / 2
      else goal.y = ((1 - ndcBottom) / 2) * h - (document.querySelector<HTMLElement>('.bottom-dock')?.offsetTop ?? h) + 8
      if (modelTop > top) goal.y = Math.min(goal.y, modelTop - top)
      goal.y = Math.max(0, Math.round(goal.y))
    } else if (sidebar) {
      const bar = document.querySelector<HTMLElement>('.sidebar')
      const left = bar ? bar.offsetLeft + bar.offsetWidth : 0
      goal.x = Math.round(((panel ? w - panel.offsetLeft : 0) - left) / 2)
    }
    return goal
  }

  private stepViewOffset(dt: number) {
    const w = this.host.clientWidth || 1
    const h = this.host.clientHeight || 1
    const st = useOV.getState()
    const panel = st.selected !== null || st.panel !== null
    const sheet = w <= 767 && panel
    const sidebar = w >= 1024 && st.sidebar
    const options = w <= 767 && !panel && !!document.querySelector('.tool-options')
    const key = [w, h, sheet, options, sidebar, sidebar && panel, st.panel, st.scene, st.ready].join()
    if (key !== this.viewKey) {
      this.viewKey = key
      // A tap opens the panel: hold the model still until a double tap can no longer follow, or its second tap would miss.
      this.viewGoalAt = this.time + (st.selected !== null ? 0.38 : 0)
    }
    if (this.viewGoalAt !== null && this.time >= this.viewGoalAt) {
      this.viewGoalAt = null
      this.viewGoal.copy(this.viewOffsetGoal(w, h, sheet, sidebar, options))
    }
    if (this.viewOffset.equals(this.viewGoal)) return
    this.viewOffset.lerp(this.viewGoal, Math.min(1, dt * 11))
    if (this.viewOffset.distanceTo(this.viewGoal) < 0.5) this.viewOffset.copy(this.viewGoal)
    this.applyViewOffset(w, h)
  }

  private frame = () => {
    const dt = Math.min(this.clock.getDelta(), 0.1)
    this.time += dt
    this.stepViewOffset(dt)
    if (this.tween) {
      const k = Math.min(1, (this.time - this.tween.start) / this.tween.dur)
      const e = easeInOut(k)
      this.camera.position.lerpVectors(this.tween.p0, this.tween.p1, e)
      this.controls.target.lerpVectors(this.tween.t0, this.tween.t1, e)
      if (k >= 1) this.tween = null
    }
    this.controls.update(dt)
    this.stepExplode(dt)
    this.processHover()
    this.stepAnim()
    try {
      this.module?.update?.(dt, this.time)
    } catch (e) {
      console.error(e)
    }
    this.caps.sync()
    this.renderer.render(this.scene, this.camera)
    const st = useOV.getState()
    if (st.mode === 'real' || st.mode === 'atlas') this.ao.apply(this.renderer, this.scene, this.camera, this.caps)
    this.projectLayers()
    if (st.clip.on && this.slide.attached) {
      if (this.anim) this.slide.invalidate() // modules move things during their animations
      this.slide.maybeRender(performance.now(), this.renderer, this.scene, this.root, this.caps, this.clipPlane, {
        scale: this.module?.scale,
        selected: st.selected,
        axis: st.clip.axis,
      })
    }
  }

  private projectLayers() {
    const cb = this.hooks.onLayers
    if (!cb) return
    const layers = this.module?.layers
    if (!layers?.length) {
      cb([])
      return
    }
    const w = this.host.clientWidth || 1
    const h = this.host.clientHeight || 1
    const e = easeInOut(this.explodeNow)
    const explodeMap = this.module?.explode
    const clipOn = useOV.getState().clip.on
    const clampToClip = (v: THREE.Vector3) => {
      if (!clipOn) return
      const d = this.clipPlane.distanceToPoint(v)
      if (d < 0) v.addScaledVector(this.clipPlane.normal, -d)
    }
    const out: ProjectedLayer[] = layers.map((l) => {
      this.projA.set(l.a[0], l.a[1], l.a[2])
      this.projB.set(l.b[0], l.b[1], l.b[2])
      const off = explodeMap?.[l.sid]
      if (off && e > 0) {
        this.projA.x += off[0] * e
        this.projA.y += off[1] * e
        this.projA.z += off[2] * e
        this.projB.x += off[0] * e
        this.projB.y += off[1] * e
        this.projB.z += off[2] * e
      }
      clampToClip(this.projA)
      clampToClip(this.projB)
      this.projA.project(this.camera)
      this.projB.project(this.camera)
      const visible = this.projA.z > -1 && this.projA.z < 1 && this.projB.z > -1 && this.projB.z < 1
      return {
        sid: l.sid,
        ax: (this.projA.x * 0.5 + 0.5) * w,
        ay: (-this.projA.y * 0.5 + 0.5) * h,
        bx: (this.projB.x * 0.5 + 0.5) * w,
        by: (-this.projB.y * 0.5 + 0.5) * h,
        visible,
      }
    })
    cb(out)
  }

  /** Which structure is cut at (x, y) of the slide canvas (0..1)? */
  slidePick(x: number, y: number): string | null {
    if (!useOV.getState().clip.on) return null
    const { p, dir } = this.slide.pointAt(x, y)
    return this.caps.sectionAt(p, dir, this.probe)
  }

  dispose() {
    this.unsub()
    this.ro.disconnect()
    this.renderer.setAnimationLoop(null)
    this.unload()
    this.caps.dispose()
    this.ao.dispose()
    this.envRT.dispose()
    this.slide.dispose()
    for (const m of this.mats.values()) m.dispose()
    this.controls.dispose()
    const el = this.renderer.domElement
    el.removeEventListener('pointerdown', this.onDown)
    el.removeEventListener('pointermove', this.onMove)
    el.removeEventListener('pointerup', this.onUp)
    el.removeEventListener('pointercancel', this.onCancel)
    el.removeEventListener('pointerleave', this.onLeave)
    this.renderer.dispose()
    el.remove()
  }
}

function sidOf(o: THREE.Object3D | null): string | null {
  for (let x = o; x; x = x.parent) if (typeof x.userData.sid === 'string') return x.userData.sid
  return null
}

function easeInOut(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
