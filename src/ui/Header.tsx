import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Layers, RotateCcw } from 'lucide-react'
import type { Lang, ViewMode } from '@/contract'
import { ancestry, l10n, nameOf, sceneMeta, sceneOrder } from '@/content/load'
import { getEngine } from '@/engine/instance'
import { availableScenes, hasScene, type SceneKey } from '@/scenes'
import { useOV } from '@/store/useOV'
import { t } from './strings'

const sceneTitle = (key: SceneKey) => (key === '_example' ? 'Namuna' : (sceneMeta[key]?.uz ?? key))

export function Header() {
  const lang = useOV((s) => s.lang)
  const S = t(lang)
  return (
    <header className="topbar">
      <Identity />
      <Breadcrumb />
      <div className="view-group glass lens">
        <ModeSeg />
        <div className="seg">
          {(['uz', 'la', 'en'] as Lang[]).map((l) => (
            <button key={l} className={l === lang ? 'active' : ''} onClick={() => useOV.getState().setLang(l)}>
              {l}
            </button>
          ))}
        </div>
        <button className="icon-button" title={S.resetView} onClick={() => getEngine()?.reset()}>
          <RotateCcw size={17} />
        </button>
      </div>
    </header>
  )
}

function ModeSeg() {
  const mode = useOV((s) => s.mode)
  const lang = useOV((s) => s.lang)
  const S = t(lang)
  const modes: [ViewMode, string][] = [
    ['real', S.modeReal],
    ['he', S.modeHE],
    ['schema', S.modeSchema],
  ]
  return (
    <div className={`seg ${mode === 'he' ? 'he-on' : ''}`}>
      {modes.map(([m, label]) => (
        <button key={m} className={`${m} ${m === mode ? 'active' : ''}`} onClick={() => useOV.getState().setMode(m)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** Logo + scene menu (all registry scenes; unbuilt ones are listed but disabled). */
function Identity() {
  const lang = useOV((s) => s.lang)
  const scene = useOV((s) => s.scene)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const S = t(lang)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [open])
  const keys: SceneKey[] = [...sceneOrder, ...(availableScenes().includes('_example') ? (['_example'] as SceneKey[]) : [])]
  return (
    <div className="identity" ref={ref}>
      <button className="identity-mark glass lens" title={S.scenes} onClick={() => setOpen(!open)}>
        <Layers size={19} color="#ec7c7d" />
      </button>
      <div className="identity-text">
        <h1>{S.app}</h1>
        <div className="identity-meta">{S.appMeta}</div>
      </div>
      {open && (
        <div className="menu glass dense">
          {keys.map((k) => {
            const built = hasScene(k)
            return (
              <button
                key={k}
                className={`menu-item ${k === scene ? 'active' : ''}`}
                disabled={!built}
                onClick={() => {
                  useOV.getState().openScene(k, { push: false })
                  setOpen(false)
                }}
              >
                {sceneTitle(k)}
                <span className="menu-trail">{built ? k : `${k} · ${S.notBuilt}`}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Scene trail (zoom path) › selected structure's registry ancestry inside the current scene (L0 → L3). */
function Breadcrumb() {
  const trail = useOV((s) => s.trail)
  const info = useOV((s) => s.info)
  const selected = useOV((s) => s.selected)
  const lang = useOV((s) => s.lang)
  const S = t(lang)
  const inScene = new Set(info?.sids ?? [])
  const path = selected ? ancestry(selected).filter((a) => inScene.has(a.id) || a.id === selected) : []
  return (
    <nav className="crumbs glass lens" aria-label="breadcrumb">
      {trail.map((k, i) => {
        const last = i === trail.length - 1
        const title = info?.key === k ? l10n(info.title, lang) : sceneTitle(k)
        return (
          <span key={k} style={{ display: 'contents' }}>
            {i > 0 && <ChevronRight size={14} className="crumb-sep" />}
            <button className={`crumb ${last && !path.length ? 'current' : ''}`} onClick={() => (last ? useOV.getState().select(null) : useOV.getState().back(i))}>
              {title}
            </button>
          </span>
        )
      })}
      {path.map((a) => (
        <span key={a.id} style={{ display: 'contents' }}>
          <ChevronRight size={14} className="crumb-sep" />
          <button className={`crumb sub ${a.id === selected ? 'current' : ''}`} onClick={() => useOV.getState().select(a.id)}>
            <span className="crumb-level">L{a.level}</span>
            {nameOf(a.id, lang)}
          </button>
        </span>
      ))}
      {!trail.length && <span className="crumb current">{S.loading}</span>}
    </nav>
  )
}
