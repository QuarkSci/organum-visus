import { Layers, X } from 'lucide-react'
import { nameOf, sceneMeta, sceneOrder } from '@/content/load'
import { colorFor } from '@/engine/palette'
import { availableScenes, hasScene, type SceneKey } from '@/scenes'
import { useOV } from '@/store/useOV'
import { t } from './strings'

const sceneTitle = (key: SceneKey) => (key === '_example' ? 'Namuna' : (sceneMeta[key]?.uz.replace(/ \(ixtiyoriy.*\)$/, '') ?? key))

/** Strip leading registry numbering like "1. " so badge numbers are not duplicated. */
function cleanLayerName(name: string): string {
  return name.replace(/^\d+\.\s*/, '')
}

/** Matches LayerBrackets numbering: textbook numbers for retina/fovea, sequential 1..N elsewhere. */
function layerBadges(numbered: string[], shown: string[]): string[] {
  const nums = numbered.map((n) => /^(\d+)\.\s/.exec(n)?.[1])
  if (nums.filter(Boolean).length * 2 < nums.length) return shown.map((_, i) => String(i + 1))
  return shown.map((n, i) => nums[i] ?? n.charAt(0).toUpperCase())
}

/** Phone and upright iPad: the sidebar is an overlay that closes after a choice. */
const isOverlay = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches

/**
 * Collapsible left sidebar (NeuroAtlas pattern): brand mark, scene list, and current scene's layers.
 * Floats on the left on desktop; opens as an overlay on phones and upright iPads.
 */
export function Sidebar() {
  const open = useOV((s) => s.sidebar)
  const scene = useOV((s) => s.scene)
  const info = useOV((s) => s.info)
  const selected = useOV((s) => s.selected)
  const mode = useOV((s) => s.mode)
  const light = useOV((s) => s.theme === 'light')
  const lang = useOV((s) => s.lang)
  const hideNames = useOV((s) => s.hideNames)
  const S = t(lang)

  const keys: SceneKey[] = [...sceneOrder, ...(import.meta.env.DEV && availableScenes().includes('_example') ? (['_example'] as SceneKey[]) : [])]
  const layers = info?.layers ?? []
  const layerNames = layers.map((l) => nameOf(l.sid, lang))
  const badges = layerBadges(
    layers.map((l) => nameOf(l.sid, 'uz')),
    layerNames,
  )

  const closeOverlay = () => {
    if (isOverlay()) useOV.getState().setSidebar(false)
  }

  return (
    <>
      {open && <div className="sidebar-backdrop" aria-hidden="true" onClick={() => useOV.getState().setSidebar(false)} />}
      <aside className={`sidebar glass dense ${open ? 'open' : ''}`} aria-label={S.sidebar} aria-hidden={!open}>
        <div className="side-head">
          <div className="side-mark" aria-hidden="true">
            <Layers size={18} color="#ec7c7d" />
          </div>
          <div className="side-brand">
            <strong>{S.app}</strong>
            <span>{S.appMeta}</span>
          </div>
          <button className="icon-button" title={S.close} aria-label={S.close} onClick={() => useOV.getState().setSidebar(false)}>
            <X size={17} />
          </button>
        </div>

        <div className="side-scroll">
          <div className="side-title">{S.scenes}</div>
          <div className="side-list">
            {keys.map((k) => {
              const built = hasScene(k)
              return (
                <button
                  key={k}
                  className={`side-item ${k === scene ? 'active' : ''}`}
                  disabled={!built}
                  onClick={() => {
                    useOV.getState().openScene(k, { push: false })
                    closeOverlay()
                  }}
                >
                  <span className="side-item-label">{sceneTitle(k)}</span>
                  {!built && <span className="side-item-meta">{S.notBuilt}</span>}
                </button>
              )
            })}
          </div>

          {layers.length > 0 && !hideNames && (
            <>
              <div className="side-title">
                <span>{S.sceneLayers}</span>
                <span className="side-count">{layers.length}</span>
              </div>
              <div className="side-list">
                {layers.map((l, i) => {
                  const active = selected === l.sid
                  return (
                    <button
                      key={`${i}:${l.sid}`}
                      className={`side-item side-layer ${active ? 'active' : ''}`}
                      onClick={() => {
                        useOV.getState().select(l.sid)
                        closeOverlay()
                      }}
                    >
                      <span className="side-badge">{badges[i]}</span>
                      <span className="side-swatch" style={{ background: colorFor(l.sid, mode, light) }} />
                      <span className="side-item-label">{cleanLayerName(layerNames[i])}</span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  )
}
