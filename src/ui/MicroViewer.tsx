import { ChevronLeft, ChevronRight, ExternalLink, Minus, Plus, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from 'react'
import { micrographs } from '@/content/load'
import { isDrawing, microSrc } from '@/content/micro'
import { useOV } from '@/store/useOV'
import { stainLabel } from './MicroGallery'
import { t } from './strings'

const byId = new Map(micrographs.map((m) => [m.id, m]))
const MAX_ZOOM = 8

/** Full-screen micrograph viewer (CL-1b): wheel / buttons / double-click zoom, drag to pan, ←/→ to browse, Esc to close. */
export function MicroViewer() {
  const viewer = useOV((s) => s.viewer)
  const lang = useOV((s) => s.lang)
  const [view, setView] = useState({ z: 1, x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null)
  const S = t(lang)
  const m = viewer ? byId.get(viewer.ids[viewer.index]) : undefined
  const count = viewer?.ids.length ?? 0

  const go = (d: number) => {
    const v = useOV.getState().viewer
    if (!v || v.ids.length < 2) return
    useOV.getState().openViewer(v.ids, (v.index + d + v.ids.length) % v.ids.length)
  }

  // New picture → whole picture.
  useEffect(() => setView({ z: 1, x: 0, y: 0 }), [m?.id])

  useEffect(() => {
    if (!viewer) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') useOV.getState().closeViewer()
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
      else return
      e.preventDefault()
      e.stopImmediatePropagation() // Escape must not also clear the 3D selection (App's handler)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [viewer])

  if (!viewer || !m) return null

  const zoomAt = (factor: number, cx = 0, cy = 0) =>
    setView((v) => {
      const z = Math.max(1, Math.min(MAX_ZOOM, v.z * factor))
      if (z === 1) return { z: 1, x: 0, y: 0 }
      // Keep the point under (cx, cy) (relative to the stage centre) where it is.
      const k = z / v.z
      return { z, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }
    })
  const centre = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const r = e.currentTarget.getBoundingClientRect()
    return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2] as const
  }
  const onWheel = (e: RWheelEvent<HTMLDivElement>) => zoomAt(Math.exp(-e.deltaY * 0.0015), ...centre(e))
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (view.z === 1) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }
  }
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (d) setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }))
  }
  const onUp = () => (drag.current = null)

  const close = () => useOV.getState().closeViewer()
  const details = [m.magnification, S.species[m.species], m.wsi ? S.wsi : null].filter(Boolean).join(' · ')

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={m.title} onClick={close}>
      <div className="viewer-card glass dense" onClick={(e) => e.stopPropagation()}>
        <div
          className={`viewer-stage ${view.z > 1 ? 'zoomed' : ''}`}
          onWheel={onWheel}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onDoubleClick={(e) => (view.z > 1 ? setView({ z: 1, x: 0, y: 0 }) : zoomAt(2.5, ...centre(e)))}
        >
          <img src={microSrc(m)} alt={m.title} draggable={false} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }} />
          <div className="viewer-tools">
            <button className="icon-button" title={S.zoomIn} onClick={() => zoomAt(1.6)}>
              <Plus size={16} />
            </button>
            <button className="icon-button" title={S.zoomOut} onClick={() => zoomAt(1 / 1.6)}>
              <Minus size={16} />
            </button>
            <button className="icon-button" title={S.zoomReset} onClick={() => setView({ z: 1, x: 0, y: 0 })}>
              <RotateCcw size={15} />
            </button>
          </div>
          {count > 1 && (
            <>
              <button className="icon-button viewer-nav prev" title={S.prev} onClick={() => go(-1)}>
                <ChevronLeft size={20} />
              </button>
              <button className="icon-button viewer-nav next" title={S.next} onClick={() => go(1)}>
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>
        <div className="viewer-info">
          <div className="viewer-head">
            <span className={`micro-badge static ${isDrawing(m) ? 'drawing' : ''}`}>{stainLabel(m, lang)}</span>
            {details && <span className="viewer-details">{details}</span>}
            {count > 1 && (
              <span className="viewer-count">
                {viewer.index + 1} / {count}
              </span>
            )}
            <button className="icon-button" title={S.close} onClick={close}>
              <X size={17} />
            </button>
          </div>
          <p className="viewer-caption">{m.caption_uz}</p>
          <div className="viewer-credit">
            <span>
              «{m.title}»{m.author ? ` — ${S.author}: ${m.author}` : ''}
            </span>
            {m.license && (
              <span>
                {S.license}:{' '}
                {m.license_url ? (
                  <a href={m.license_url} target="_blank" rel="noopener noreferrer license">
                    {m.license}
                  </a>
                ) : (
                  m.license
                )}
              </span>
            )}
            <a href={m.url} target="_blank" rel="noopener noreferrer">
              {m.site} <ExternalLink size={12} />
            </a>
            {m.doi && (
              <a href={`https://doi.org/${m.doi.replace(/^https?:\/\/doi\.org\//, '')}`} target="_blank" rel="noopener noreferrer">
                doi:{m.doi.replace(/^https?:\/\/doi\.org\//, '')}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
