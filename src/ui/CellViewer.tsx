// Single-cell 3D viewer modal (AG-5, atlas "inset" style).
// Opens when `useOV.getState().cellView` is set (triggered from Inspector's "Hujayrani ko'rish" button).
// Hosts its own lightweight Three.js renderer + OrbitControls + RoomEnvironment PMREM and draws
// live-projected SVG leader lines and clickable callout pills for every `CellPart`.

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RotateCcw, X } from 'lucide-react'
import type { CellCtx, CellModel, ViewMode } from '@/contract'
import { loadCellModel } from '@/cells'
import { l10n } from '@/content/load'
import { createTissueMaterial } from '@/engine/materials'
import { useOV } from '@/store/useOV'
import { t } from './strings'
import './v2.css'

const ACCENT = new THREE.Color('#4da3ff')

interface PartAnchor {
  id: string
  pos: THREE.Vector3
  meshes: THREE.Mesh[]
}

export function CellViewer() {
  const sid = useOV((s) => s.cellView)
  const lang = useOV((s) => s.lang)
  const mode = useOV((s) => s.mode)
  const theme = useOV((s) => s.theme)
  const cellMode: ViewMode = mode === 'atlas' ? 'atlas' : 'real'
  const [model, setModel] = useState<CellModel | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activePart, setActivePart] = useState<string | null>(null)
  const [hoveredPart, setHoveredPart] = useState<string | null>(null)

  const hostRef = useRef<HTMLDivElement>(null)
  const lineRefs = useRef<Record<string, SVGPolylineElement | null>>({})
  const dotRefs = useRef<Record<string, SVGCircleElement | null>>({})
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const activeRef = useRef<string | null>(null)
  const hoveredRef = useRef<string | null>(null)
  const resetCamRef = useRef<(() => void) | null>(null)

  activeRef.current = activePart
  hoveredRef.current = hoveredPart

  // Load the cell model module when `sid` changes.
  useEffect(() => {
    if (!sid) {
      setModel(null)
      setError(null)
      setActivePart(null)
      setHoveredPart(null)
      return
    }
    let alive = true
    setModel(null)
    setError(null)
    setActivePart(null)
    setHoveredPart(null)
    loadCellModel(sid)
      .then((m) => {
        if (alive) setModel(m)
      })
      .catch((e) => {
        if (alive) setError(String((e as Error).message ?? e))
      })
    return () => {
      alive = false
    }
  }, [sid])

  // Close on Escape (capture phase so App's Escape handler doesn't also clear scene selection).
  useEffect(() => {
    if (!sid) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        useOV.getState().openCell(null)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [sid])

  // Mount Three.js scene whenever a CellModel is loaded.
  useEffect(() => {
    if (!model || !hostRef.current) return
    const host = hostRef.current

    const isAtlas = cellMode === 'atlas'
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = isAtlas ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = isAtlas ? 0.92 : 0.88
    renderer.setClearColor(0x000000, 0)
    host.appendChild(renderer.domElement)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    const envRT = pmrem.fromScene(room, 0.04)
    room.dispose()
    pmrem.dispose()

    const scene = new THREE.Scene()
    scene.environment = envRT.texture

    const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 2000)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.75

    // Pause gentle auto-rotation once the user interacts.
    const stopRotate = () => {
      controls.autoRotate = false
    }
    controls.addEventListener('start', stopRotate)

    const isLight = theme === 'light'
    const hemi = new THREE.HemisphereLight(isLight ? '#f8fafd' : '#fffaf5', isLight ? '#647084' : '#4b5263', isLight ? (isAtlas ? 0.5 : 0.36) : isAtlas ? 0.52 : 0.34)
    const key = new THREE.DirectionalLight('#fff5ea', isLight ? (isAtlas ? 1.04 : 1.12) : isAtlas ? 1.1 : 1.2)
    key.position.set(1.1, 1.3, 0.8)
    const rim = new THREE.DirectionalLight(isLight ? '#7fa8e0' : '#b8d4ff', isLight ? (isAtlas ? 0.3 : 0.42) : isAtlas ? 0.36 : 0.6)
    rim.position.set(-0.95, 0.5, -0.85)
    camera.add(key, rim)
    scene.add(camera, hemi)

    const root = new THREE.Group()
    scene.add(root)

    // Material factory for CellCtx (each call returns a dedicated MeshPhysicalMaterial with clearcoat: 0).
    const ownMats: THREE.Material[] = []
    const ctx: CellCtx = {
      THREE,
      root,
      material(matSid, opts) {
        const m = createTissueMaterial(matSid, cellMode, opts)
        ownMats.push(m)
        return m
      },
      lang: () => useOV.getState().lang,
    }

    let modelDispose: void | (() => void)
    try {
      modelDispose = model.build(ctx)
    } catch (e) {
      console.error('[CellViewer] build failed:', e)
    }

    // Ensure every part has unique material instances so highlighting one part never tints another.
    root.updateMatrixWorld(true)
    const partMap = new Map<string, THREE.Mesh[]>()
    const allMeshes: THREE.Mesh[] = []
    root.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      allMeshes.push(m)
      const partId = partOf(m)
      if (!partId) return
      if (!Array.isArray(m.material)) {
        const cloned = m.material.clone()
        m.material = cloned
        ownMats.push(cloned)
      }
      const list = partMap.get(partId) ?? []
      list.push(m)
      partMap.set(partId, list)
    })

    // Compute a clean anchor point for each declared CellPart.
    // For multi-mesh symmetric parts (e.g. radiating processes or junction plaques), pick a representative
    // peripheral mesh so the leader line points directly to a visible feature instead of averaging to origin.
    const anchors: PartAnchor[] = model.parts.map((part) => {
      const meshes = partMap.get(part.id) ?? []
      let pos = new THREE.Vector3()
      if (meshes.length === 1) {
        const only = meshes[0]
        if (only instanceof THREE.InstancedMesh && only.count > 1) {
          // The middle of a repeated part is often empty or another part: point at its outermost copy instead.
          if (!only.geometry.boundingBox) only.geometry.computeBoundingBox()
          const mid = only.geometry.boundingBox!.getCenter(new THREE.Vector3())
          const m4 = new THREE.Matrix4()
          const c = new THREE.Vector3()
          let best = -1
          for (let i = 0; i < only.count; i++) {
            only.getMatrixAt(i, m4)
            c.copy(mid).applyMatrix4(m4).applyMatrix4(only.matrixWorld)
            if (c.lengthSq() > best) {
              best = c.lengthSq()
              pos.copy(c)
            }
          }
        } else {
          const box = new THREE.Box3().setFromObject(only)
          if (!box.isEmpty()) box.getCenter(pos)
        }
      } else if (meshes.length > 1) {
        let bestDist = -1
        for (const m of meshes) {
          const b = new THREE.Box3().setFromObject(m)
          if (b.isEmpty()) continue
          const c = b.getCenter(new THREE.Vector3())
          const d = c.lengthSq()
          if (d > bestDist) {
            bestDist = d
            pos = c
          }
        }
      }
      return { id: part.id, pos, meshes }
    })

    // Frame the cell model automatically from its bounding box to fill ~65% of the stage height/width
    // from a crisp 3/4 oblique viewing angle, leaving comfortable left/right margins for callout pills.
    const bounds = new THREE.Box3().setFromObject(root)
    const center = bounds.isEmpty() ? new THREE.Vector3() : bounds.getCenter(new THREE.Vector3())
    const size = bounds.isEmpty() ? new THREE.Vector3(80, 40, 80) : bounds.getSize(new THREE.Vector3())
    const radius = Math.max(8, size.length() * 0.5)
    const viewDir = new THREE.Vector3(0.56, 0.44, 0.7).normalize() // 3/4 oblique angle

    // On a phone, side labels would cover a model that is not much taller than wide: put them in rows above and below it instead.
    const slender = Math.hypot(size.x, size.z) < size.y * 0.6
    const half = Math.ceil(anchors.length / 2)
    const useRows = () => !slender && host.clientWidth < 560
    const rowsHeight = () => 16 + Math.ceil(half / 2) * 38

    const resetCamera = () => {
      const w = host.clientWidth || 800
      const h = host.clientHeight || 500
      const aspect = Math.max(0.5, w / h)
      const vFov = THREE.MathUtils.degToRad(camera.fov)
      const hFov = 2 * Math.atan(Math.tan(vFov * 0.5) * aspect)
      // Fit bounding sphere into ~65% of vertical height and ~52% of horizontal width (margins for labels).
      const rows = useRows()
      const fitV = radius / (Math.tan(vFov * 0.5) * (rows ? Math.max(0.3, 1 - (2 * rowsHeight()) / h) : 0.65))
      const fitH = radius / (Math.tan(hFov * 0.5) * (rows ? 0.94 : 0.52))
      const dist = Math.max(fitV, fitH)
      camera.position.copy(center).addScaledVector(viewDir, dist)
      controls.target.copy(center)
      camera.near = Math.max(0.1, dist * 0.01)
      camera.far = dist * 20
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      controls.minDistance = radius * 0.65
      controls.maxDistance = radius * 7
      controls.update()
    }
    resetCamera()
    resetCamRef.current = resetCamera

    // Raycasting for 3D part hover & click.
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downX = 0
    let downY = 0

    const pickPart = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect()
      if (!rect.width || !rect.height) return null
      pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(allMeshes, false)
      for (const h of hits) {
        const pid = partOf(h.object)
        if (pid) return pid
      }
      return null
    }

    const onDown = (e: PointerEvent) => {
      downX = e.clientX
      downY = e.clientY
    }
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return
      const pid = pickPart(e.clientX, e.clientY)
      setActivePart((cur) => (pid && cur === pid ? null : pid))
    }
    const onMove = (e: PointerEvent) => {
      if (e.buttons) return
      const pid = pickPart(e.clientX, e.clientY)
      if (pid !== hoveredRef.current) setHoveredPart(pid)
      renderer.domElement.style.cursor = pid ? 'pointer' : 'grab'
    }
    const onLeave = () => {
      if (hoveredRef.current) setHoveredPart(null)
    }

    const el = renderer.domElement
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)

    const resize = () => {
      const w = host.clientWidth || 1
      const h = host.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    /** Phone rows: two labels per row. Leaders run down (or up) the lane between the two columns, then to their part. */
    let rowPlan: string[][] | null = null // kept while the model turns, so the names do not jump; renewed after a drag
    const replan = () => {
      rowPlan = null
    }
    controls.addEventListener('end', replan)
    const layoutRows = (ids: string[], w: number, h: number, top: boolean) => {
      const lane = 7 // px between neighbouring leaders
      const heights: number[] = []
      for (let i = 0; i < ids.length; i += 2) heights.push(Math.max(...ids.slice(i, i + 2).map((id) => pillRefs.current[id]?.offsetHeight || 26)))
      // Keep the block close to the model: its inner edge a little outside the projected size of the model.
      const reach = (radius / camera.position.distanceTo(controls.target) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 0.8 * (h / 2)
      let y = Math.max(8, h / 2 - reach - 26 - heights.reduce((s, x) => s + x + 6, 0))
      let inner = 0
      const rows: { id: string; left: boolean; mid: number }[] = []
      for (let i = 0; i < ids.length; i += 2) {
        const pair = ids.slice(i, i + 2)
        const rowH = heights[i / 2]
        pair.forEach((id, k) => rows.push({ id, left: k === 0, mid: top ? y + rowH / 2 : h - y - rowH / 2 }))
        y += rowH + 6
      }
      inner = top ? y : h - y
      const perSide = heights.length
      rows.forEach(({ id, left, mid }, i) => {
        const pill = pillRefs.current[id]
        const a = anchors.find((x) => x.id === id)
        if (!pill || !a) return
        const pw = pill.offsetWidth
        const x = left ? 10 : w - 10 - pw
        pill.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(mid - pill.offsetHeight / 2)}px, 0)`
        proj.copy(a.pos).project(camera)
        const ax = (proj.x * 0.5 + 0.5) * w
        const ay = (-proj.y * 0.5 + 0.5) * h
        // The outermost row runs closest to the middle, so leaders of one side never cross each other in the lane.
        const step = Math.min(lane, 14 / perSide)
        const lx = w / 2 + (left ? -1 : 1) * (2 + (i >> 1) * step)
        const edge = left ? x + pw + 2 : x - 2
        lineRefs.current[id]?.setAttribute(
          'points',
          `${ax.toFixed(1)},${ay.toFixed(1)} ${lx.toFixed(1)},${inner.toFixed(1)} ${lx.toFixed(1)},${mid.toFixed(1)} ${edge.toFixed(1)},${mid.toFixed(1)}`,
        )
        const dot = dotRefs.current[id]
        dot?.setAttribute('cx', ax.toFixed(1))
        dot?.setAttribute('cy', ay.toFixed(1))
      })
    }

    // Animation loop: update controls, highlight active part, project callout leaders.
    const proj = new THREE.Vector3()
    const frame = () => {
      controls.update()

      // Highlight active / hovered part meshes.
      const focusId = hoveredRef.current ?? activeRef.current
      for (const a of anchors) {
        const isFocus = a.id === focusId
        for (const m of a.meshes) {
          const mat = m.material as THREE.MeshPhysicalMaterial
          if (mat && mat.emissive) {
            if (isFocus) mat.emissive.copy(ACCENT).multiplyScalar(0.32)
            else mat.emissive.setRGB(0, 0, 0)
          }
        }
      }

      renderer.render(scene, camera)

      // Project callout anchor points to 2D and route every leader outward to the nearest side
      // (left or right of the projected model center) so leader lines never cross over the cell.
      const w = host.clientWidth || 1
      const h = host.clientHeight || 1
      if (useRows()) {
        if (!rowPlan) {
          // Upper parts above, lower parts below; in each block the left half of the parts takes the left column.
          const at = anchors.map((a) => ({ id: a.id, p: a.pos.clone().project(camera) })).sort((a, b) => b.p.y - a.p.y)
          rowPlan = [at.slice(0, half), at.slice(half)].map((block) => {
            const byX = [...block].sort((a, b) => a.p.x - b.p.x).map((x) => x.id)
            const n = Math.ceil(byX.length / 2)
            return byX.slice(0, n).flatMap((id, i) => (byX[byX.length - 1 - i] !== id && n + i < byX.length ? [id, byX[byX.length - 1 - i]] : [id]))
          })
        }
        layoutRows(rowPlan[0], w, h, true)
        layoutRows(rowPlan[1], w, h, false)
        return
      }
      proj.copy(center).project(camera)
      const centerX = (proj.x * 0.5 + 0.5) * w
      const leftSide: { id: string; ax: number; ay: number }[] = []
      const rightSide: { id: string; ax: number; ay: number }[] = []
      const centerPool: { id: string; ax: number; ay: number }[] = []

      for (const a of anchors) {
        proj.copy(a.pos).project(camera)
        const ax = (proj.x * 0.5 + 0.5) * w
        const ay = (-proj.y * 0.5 + 0.5) * h
        if (Math.abs(ax - centerX) < 10) centerPool.push({ id: a.id, ax, ay })
        else if (ax < centerX) leftSide.push({ id: a.id, ax, ay })
        else rightSide.push({ id: a.id, ax, ay })
      }
      // Balance near-center anchors (e.g. soma/nucleus) onto whichever side has fewer pills.
      for (const it of centerPool) {
        if (leftSide.length <= rightSide.length) leftSide.push(it)
        else rightSide.push(it)
      }

      const layoutColumn = (items: { id: string; ax: number; ay: number }[], isLeft: boolean) => {
        items.sort((a, b) => a.ay - b.ay)
        // Long names wrap to a second line, so the distance depends on the two neighbours.
        const half = items.map((it) => (pillRefs.current[it.id]?.offsetHeight || 26) / 2)
        const gap = (i: number) => Math.max(32, half[i] + half[i - 1] + 6)
        const padTop = 26
        const padBot = h - 26
        const ys = items.map((it) => Math.max(padTop, Math.min(padBot, it.ay)))
        for (let i = 1; i < ys.length; i++) {
          if (ys[i] - ys[i - 1] < gap(i)) ys[i] = ys[i - 1] + gap(i)
        }
        for (let i = ys.length - 1; i >= 0; i--) {
          if (ys[i] > padBot) ys[i] = padBot
          if (i > 0 && ys[i] - ys[i - 1] < gap(i)) ys[i - 1] = Math.max(padTop, ys[i] - gap(i))
        }

        const marginX = isLeft ? 14 : w - 14
        for (let i = 0; i < items.length; i++) {
          const it = items[i]
          const ly = ys[i]
          const pill = pillRefs.current[it.id]
          const line = lineRefs.current[it.id]
          const dot = dotRefs.current[it.id]
          if (pill) {
            const pw = pill.offsetWidth || 110
            const ph = pill.offsetHeight || 26
            const px = isLeft ? marginX : marginX - pw
            pill.style.transform = `translate3d(${Math.round(px)}px, ${Math.round(ly - ph * 0.5)}px, 0)`
            const lx = isLeft ? px + pw + 4 : px - 4
            // Keep elbow strictly between the pill and the anchor so the leader never cuts back across the cell.
            const elbowX = isLeft ? Math.min(it.ax - 6, lx + 16) : Math.max(it.ax + 6, lx - 16)
            if (line) line.setAttribute('points', `${it.ax.toFixed(1)},${it.ay.toFixed(1)} ${elbowX.toFixed(1)},${ly.toFixed(1)} ${lx.toFixed(1)},${ly.toFixed(1)}`)
          }
          if (dot) {
            dot.setAttribute('cx', it.ax.toFixed(1))
            dot.setAttribute('cy', it.ay.toFixed(1))
          }
        }
      }

      layoutColumn(leftSide, true)
      layoutColumn(rightSide, false)
    }

    renderer.setAnimationLoop(frame)

    return () => {
      resetCamRef.current = null
      renderer.setAnimationLoop(null)
      ro.disconnect()
      controls.removeEventListener('start', stopRotate)
      controls.removeEventListener('end', replan)
      controls.dispose()
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      try {
        modelDispose?.()
      } catch (e) {
        console.error(e)
      }
      const geos = new Set<THREE.BufferGeometry>()
      root.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.geometry) geos.add(m.geometry)
      })
      for (const g of geos) g.dispose()
      for (const m of ownMats) m.dispose()
      envRT.dispose()
      renderer.dispose()
      el.remove()
    }
  }, [model, cellMode, theme])

  if (!sid) return null
  const S = t(lang)
  const focusId = hoveredPart ?? activePart
  const focusPart = model?.parts.find((p) => p.id === focusId) ?? null

  return (
    <div
      className="cell-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) useOV.getState().openCell(null)
      }}
    >
      <div className="cell-modal glass dense">
        <div className="cell-head">
          <div className="cell-head-title">
            <h2>{model ? l10n(model.title, lang) : sid}</h2>
            {model?.size && <span className="cell-size">{model.size}</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button className="icon-button" title={S.resetView} onClick={() => resetCamRef.current?.()}>
              <RotateCcw size={16} />
            </button>
            <button className="icon-button" title={S.close} onClick={() => useOV.getState().openCell(null)}>
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="cell-stage">
          <div ref={hostRef} className="cell-canvas-host" />
          {!model && <div className="cell-status">{error ?? S.cellLoading}</div>}
          {model && (
            <>
              <svg className="cell-overlay-svg" aria-hidden="true">
                {model.parts.map((p) => {
                  const isOn = p.id === focusId
                  return (
                    <g key={p.id}>
                      <polyline
                        ref={(el) => {
                          lineRefs.current[p.id] = el
                        }}
                        className={`cell-leader ${isOn ? 'active' : ''}`}
                      />
                      <circle
                        ref={(el) => {
                          dotRefs.current[p.id] = el
                        }}
                        r={isOn ? 4 : 3}
                        className={`cell-dot ${isOn ? 'active' : ''}`}
                      />
                    </g>
                  )
                })}
              </svg>
              {model.parts.map((p) => {
                const isOn = p.id === focusId
                return (
                  <button
                    key={p.id}
                    ref={(el) => {
                      pillRefs.current[p.id] = el
                    }}
                    className={`cell-callout ${isOn ? 'active' : ''}`}
                    onMouseEnter={() => setHoveredPart(p.id)}
                    onMouseLeave={() => setHoveredPart((cur) => (cur === p.id ? null : cur))}
                    onClick={() => setActivePart((cur) => (cur === p.id ? null : p.id))}
                  >
                    {l10n(p.name, lang)}
                  </button>
                )
              })}
            </>
          )}
        </div>

        <div className="cell-foot">
          {focusPart ? (
            <div className="cell-note">
              <b>{l10n(focusPart.name, lang)}</b>
              {focusPart.note ? l10n(focusPart.note, lang) : ''}
            </div>
          ) : (
            <div className="cell-hint">{S.cellHint}</div>
          )}
        </div>
      </div>
    </div>
  )
}

function partOf(o: THREE.Object3D | null): string | null {
  for (let x = o; x; x = x.parent) if (typeof x.userData.part === 'string') return x.userData.part
  return null
}
