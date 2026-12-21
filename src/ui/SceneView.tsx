import { useEffect, useRef } from 'react'
import { Engine } from '@/engine/Engine'
import { setEngine } from '@/engine/instance'
import { nameOf } from '@/content/load'
import { useOV } from '@/store/useOV'
import { CellViewer } from './CellViewer'
import { LayerBrackets, type LayerBracketsHandle } from './LayerBrackets'

/** Hosts the canvas. Hover label and layer brackets are updated via direct DOM writes (no React state per frame). */
export function SceneView() {
  const host = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLDivElement>(null)
  const brackets = useRef<LayerBracketsHandle>(null)

  useEffect(() => {
    const el = host.current!
    const engine = new Engine(el, {
      onHover(sid, x, y) {
        const l = label.current
        if (!l) return
        if (!sid || useOV.getState().hideNames) return void l.classList.remove('on')
        l.textContent = nameOf(sid, useOV.getState().lang)
        l.style.left = `${x}px`
        l.style.top = `${y}px`
        l.classList.add('on')
      },
      onLayers(items) {
        brackets.current?.update(items)
      },
    })
    setEngine(engine)
    return () => {
      setEngine(null)
      engine.dispose()
    }
  }, [])

  return (
    <>
      <div ref={host} className="scene" />
      <LayerBrackets ref={brackets} />
      <div ref={label} className="hover-label glass" />
      <CellViewer />
    </>
  )
}
