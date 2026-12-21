// Atlas-style numbered layer brackets (AG-5, driven by SceneModule.layers).
// Projected 2D coordinates are pushed from Engine.frame() directly into SVG/DOM refs
// via the imperative handle, avoiding per-frame React state updates.

import { forwardRef, useImperativeHandle, useRef } from 'react'
import { nameOf } from '@/content/load'
import type { ProjectedLayer } from '@/engine/Engine'
import { useOV } from '@/store/useOV'
import './v2.css'

export interface LayerBracketsHandle {
  update(items: ProjectedLayer[]): void
}

export const LayerBrackets = forwardRef<LayerBracketsHandle>(function LayerBrackets(_, ref) {
  const layers = useOV((s) => s.info?.layers)
  const selected = useOV((s) => s.selected)
  const hovered = useOV((s) => s.hovered)
  const lang = useOV((s) => s.lang)
  const hideNames = useOV((s) => s.hideNames)
  const panel = useOV((s) => s.panel)

  const pathRefs = useRef<Record<string, SVGPathElement | null>>({})
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  useImperativeHandle(
    ref,
    () => ({
      update(items: ProjectedLayer[]) {
        if (!items.length) return
        const tick = 8
        const arm = 12
        const minGap = 28

        // Sort visible items top-to-bottom by midpoint Y for collision-free label stacking.
        const vis = items
          .map((it, idx) => ({ it, idx, midY: (it.ay + it.by) * 0.5 }))
          .filter((x) => x.it.visible)
          .sort((a, b) => a.midY - b.midY)

        const labelY = new Map<number, number>()
        let prevY = -Infinity
        for (const x of vis) {
          const y = Math.max(x.midY, prevY + minGap)
          labelY.set(x.idx, y)
          prevY = y
        }

        for (let i = 0; i < items.length; i++) {
          const it = items[i]
          const path = pathRefs.current[`${i}:${it.sid}`]
          const label = labelRefs.current[`${i}:${it.sid}`]
          if (!it.visible) {
            if (path) path.setAttribute('d', '')
            if (label) label.style.transform = 'translate3d(-9999px, -9999px, 0)'
            continue
          }
          const bx = Math.max(it.ax, it.bx) + 10
          const topY = Math.min(it.ay, it.by)
          const botY = Math.max(it.ay, it.by)
          const midY = (topY + botY) * 0.5
          const ly = labelY.get(i) ?? midY
          const tipX = bx + tick + arm

          // Draw "]" bracket + short leader to the label pill.
          if (path) {
            const d = `M ${it.ax.toFixed(1)} ${it.ay.toFixed(1)} L ${(bx + tick).toFixed(1)} ${topY.toFixed(1)} L ${(bx + tick).toFixed(1)} ${botY.toFixed(1)} L ${it.bx.toFixed(1)} ${it.by.toFixed(1)} M ${(bx + tick).toFixed(1)} ${midY.toFixed(1)} L ${tipX.toFixed(1)} ${ly.toFixed(1)}`
            path.setAttribute('d', d)
          }
          if (label) {
            const lh = label.offsetHeight || 25
            label.style.transform = `translate3d(${Math.round(tipX + 4)}px, ${Math.round(ly - lh * 0.5)}px, 0)`
          }
        }
      },
    }),
    [],
  )

  if (!layers?.length || hideNames || panel === 'quiz') return null

  return (
    <div className="layer-brackets">
      <svg className="layer-brackets-svg" aria-hidden="true">
        {layers.map((l, i) => {
          const key = `${i}:${l.sid}`
          const active = selected === l.sid || hovered === l.sid
          return (
            <path
              key={key}
              ref={(el) => {
                pathRefs.current[key] = el
              }}
              className={`lb-path ${active ? 'active' : ''}`}
            />
          )
        })}
      </svg>
      {layers.map((l, i) => {
        const key = `${i}:${l.sid}`
        const active = selected === l.sid || hovered === l.sid
        return (
          <button
            key={key}
            ref={(el) => {
              labelRefs.current[key] = el
            }}
            className={`lb-label ${active ? 'active' : ''}`}
            onClick={() => useOV.getState().select(l.sid)}
          >
            <span className="lb-num">{i + 1}</span>
            <span>{nameOf(l.sid, lang)}</span>
          </button>
        )
      })}
    </div>
  )
})
