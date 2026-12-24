// Atlas-style numbered layer brackets (AG-5/AG-6, driven by SceneModule.layers).
// Projected 2D coordinates are pushed from Engine.frame() directly into SVG/DOM refs
// via the imperative handle, avoiding per-frame React state updates.

import { forwardRef, useImperativeHandle, useRef } from 'react'
import { nameOf } from '@/content/load'
import type { ProjectedLayer } from '@/engine/Engine'
import { useOV } from '@/store/useOV'
import './v2.css'

/** Above this many layers (S1-uvea has 21) full names would cover the model: badges only, name on hover / selection. */
const MAX_NAMED = 14

export interface LayerBracketsHandle {
  update(items: ProjectedLayer[]): void
}

/** Strip leading registry numbering like "1. " or "10. " so the badge number is not duplicated. */
function cleanLayerName(name: string): string {
  return name.replace(/^\d+\.\s*/, '')
}

/**
 * Badge per layer. Retinal layers keep their textbook number (registry name "9. ...") in every scene, so the nerve
 * fibre layer is 9 in the fovea too; unnumbered neighbours (choroid, sclera) get their initial. Scenes where
 * most layers have no number (cornea, eye wall) are simply counted 1, 2, 3...
 */
function layerBadges(numbered: string[], shown: string[]): string[] {
  const nums = numbered.map((n) => /^(\d+)\.\s/.exec(n)?.[1])
  if (nums.filter(Boolean).length * 2 < nums.length) return shown.map((_, i) => String(i + 1))
  return shown.map((n, i) => nums[i] ?? n.charAt(0).toUpperCase())
}

export const LayerBrackets = forwardRef<LayerBracketsHandle>(function LayerBrackets(_, ref) {
  const layers = useOV((s) => s.info?.layers)
  const selected = useOV((s) => s.selected)
  const hovered = useOV((s) => s.hovered)
  const lang = useOV((s) => s.lang)
  const hideNames = useOV((s) => s.hideNames)
  const panel = useOV((s) => s.panel)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const pathRefs = useRef<Record<string, SVGPathElement | null>>({})
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  useImperativeHandle(
    ref,
    () => ({
      update(items: ProjectedLayer[]) {
        if (!items.length) return
        const root = rootRef.current
        const W = root?.clientWidth || window.innerWidth
        const H = root?.clientHeight || window.innerHeight
        const narrow = W <= 767
        const dense = items.length > MAX_NAMED
        const compact = W <= 680 || dense

        if (root) {
          if (compact) root.dataset.compact = 'true'
          else delete root.dataset.compact
          if (dense) root.dataset.dense = 'true'
          else delete root.dataset.dense
        }

        const tick = compact ? 5 : 8
        const arm = compact ? 8 : 12

        // Safe vertical band measured from actual TabBar / Breadcrumb / BottomDock bounds.
        const topbarBot = document.querySelector('.tab-bar')?.getBoundingClientRect().bottom ?? 0
        const crumbsBot = document.querySelector('.crumbs')?.getBoundingClientRect().bottom ?? 0
        const dock = document.querySelector('.bottom-dock')?.getBoundingClientRect()
        const dockTop = dock?.height ? dock.top : H // hidden (height 0) while a phone sheet is open
        const sidebarRect = W >= 1024 ? document.querySelector('.sidebar.open')?.getBoundingClientRect() : undefined
        const leftWall = sidebarRect ? sidebarRect.right + 8 : 8
        // The virtual slide covers the top left corner: labels that would end up behind it move to its right edge,
        // or below it when it takes the whole width (side-by-side comparison on a phone).
        const slide = document.querySelector('.slide-panel')?.getBoundingClientRect()
        const ruler = document.querySelector('.scale-bar')?.getBoundingClientRect()
        const slideWide = !!slide && slide.right + 8 + (compact ? 25 : 150) > W
        const safeTop = Math.max(narrow ? 104 : 74, topbarBot + 14, crumbsBot + 12, slideWide ? slide.bottom + 16 : 0)
        // The open side panel (a bottom sheet on a phone): layers behind it get no label, the other labels stay clear of it.
        const side = document.querySelector('.inspector')?.getBoundingClientRect()
        const sheet = !!side && side.left < W * 0.3
        const safeBot = Math.max(safeTop + 80, Math.min(H - (narrow ? 120 : 84), dockTop - 18, sheet ? side.top - 18 : H))
        const isVisible = (it: ProjectedLayer) => {
          if (!it.visible) return false
          const y = (it.ay + it.by) * 0.5
          if (sidebarRect && Math.max(it.ax, it.bx) < sidebarRect.right - 60) return false
          if (!side) return true
          return sheet ? y < side.top : Math.max(it.ax, it.bx) < side.left || y < side.top || y > side.bottom
        }

        // Sort visible items top-to-bottom by midpoint Y for collision-free label stacking.
        const vis = items
          .map((it, idx) => ({ it, idx, midY: (it.ay + it.by) * 0.5 }))
          .filter((x) => isVisible(x.it))
          .sort((a, b) => a.midY - b.midY)

        // A sheet or the slide leaves a short band on a phone: when the numbers cannot all fit, keep only the selected layer's label.
        if (narrow && (vis.length - 1) * 20 > safeBot - safeTop) {
          const sel = useOV.getState().selected
          for (let k = vis.length - 1; k >= 0; k--) if (vis[k].it.sid !== sel) vis.splice(k, 1)
        }
        const shown = new Set(vis.map((x) => x.idx))

        const maxGap = vis.length > 1 ? Math.floor((safeBot - safeTop) / (vis.length - 1)) : 28
        const minGap = Math.max(20, Math.min(compact ? 26 : 28, maxGap))

        // Two-pass vertical relaxation: push down to prevent overlap, then pull up into [safeTop, safeBot].
        const ys: number[] = []
        let prevY = safeTop - minGap
        for (const x of vis) {
          const y = Math.max(x.midY, prevY + minGap)
          ys.push(y)
          prevY = y
        }
        let nextY = safeBot + minGap
        for (let k = ys.length - 1; k >= 0; k--) {
          const y = Math.min(ys[k], nextY - minGap)
          ys[k] = Math.max(safeTop, y)
          nextY = ys[k]
        }

        const labelY = new Map<number, number>()
        for (let k = 0; k < vis.length; k++) labelY.set(vis[k].idx, ys[k])

        for (let i = 0; i < items.length; i++) {
          const it = items[i]
          const path = pathRefs.current[`${i}:${it.sid}`]
          const label = labelRefs.current[`${i}:${it.sid}`]
          if (!shown.has(i)) {
            if (path) path.setAttribute('d', '')
            if (label) label.style.transform = 'translate3d(-9999px, -9999px, 0)'
            continue
          }

          // Between the slide and the side panel the room can be narrower than the name: shorten the name, never cover it.
          if (label) {
            const beside = !!slide && !!side && !sheet && !slideWide && (labelY.get(i) ?? 0) - 17 < slide.bottom
            label.style.maxWidth = beside ? `${Math.max(60, side.left - slide.right - 16)}px` : ''
          }
          const lw = label?.offsetWidth || (compact ? 25 : 150)
          const lh = label?.offsetHeight || (compact ? 25 : 26)
          const maxLabelX = Math.max(8, (side && !sheet ? side.left : W) - lw - 8)

          const rawBx = Math.max(it.ax, it.bx) + (compact ? 6 : 10)
          const rawTipX = rawBx + tick + arm

          const topY = Math.min(it.ay, it.by)
          const botY = Math.max(it.ay, it.by)
          const midY = (topY + botY) * 0.5
          const ly = Math.max(safeTop, Math.min(safeBot, labelY.get(i) ?? midY))
          let labelX = Math.max(leftWall, Math.min(rawTipX + 4, maxLabelX))
          if (slide && ly - lh / 2 < slide.bottom + 4 && ly + lh / 2 > slide.top - 4 && labelX < slide.right + 8) labelX = Math.min(slide.right + 8, maxLabelX)
          if (ruler?.width && ly - lh / 2 < ruler.bottom + 4 && ly + lh / 2 > ruler.top - 4 && labelX < ruler.right + 8 && labelX + lw > ruler.left - 8)
            labelX = Math.min(ruler.right + 8, maxLabelX)
          const tipX = Math.min(rawTipX, labelX - 3)
          const bracketX = Math.min(rawBx + tick, Math.max(Math.max(it.ax, it.bx) + 3, tipX - 4))

          // Draw "]" bracket + short leader to the label pill.
          if (path) {
            const d = `M ${it.ax.toFixed(1)} ${it.ay.toFixed(1)} L ${bracketX.toFixed(1)} ${topY.toFixed(1)} L ${bracketX.toFixed(1)} ${botY.toFixed(1)} L ${it.bx.toFixed(1)} ${it.by.toFixed(1)} M ${bracketX.toFixed(1)} ${midY.toFixed(1)} L ${tipX.toFixed(1)} ${ly.toFixed(1)}`
            path.setAttribute('d', d)
          }
          if (label) {
            label.style.transform = `translate3d(${Math.round(labelX)}px, ${Math.round(ly - lh * 0.5)}px, 0)`
          }
        }
      },
    }),
    [],
  )

  if (!layers?.length || hideNames || panel === 'quiz') return null

  const names = layers.map((l) => nameOf(l.sid, lang))
  // Only the Uzbek registry names carry the number, so it is read from there in every language.
  const badges = layerBadges(
    layers.map((l) => nameOf(l.sid, 'uz')),
    names,
  )

  return (
    <div ref={rootRef} className="layer-brackets">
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
        const clean = cleanLayerName(names[i])
        return (
          <button
            key={key}
            ref={(el) => {
              labelRefs.current[key] = el
            }}
            className={`lb-label ${active ? 'active' : ''}`}
            title={clean}
            aria-label={`${badges[i]}. ${clean}`}
            onClick={() => useOV.getState().select(l.sid)}
          >
            <span className="lb-num">{badges[i]}</span>
            <span className="lb-text">{clean}</span>
          </button>
        )
      })}
    </div>
  )
})
