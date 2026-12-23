import { useEffect } from 'react'
import { sceneOrder } from '@/content/load'
import { hasScene, type SceneKey } from '@/scenes'
import { useOV } from '@/store/useOV'
import { BottomDock } from '@/ui/BottomDock'
import { DemoTour } from '@/ui/DemoTour'
import { DiffPanel } from '@/ui/DiffPanel'
import { Header } from '@/ui/Header'
import { Inspector } from '@/ui/Inspector'
import { MicroViewer } from '@/ui/MicroViewer'
import { Quiz } from '@/ui/Quiz'
import { ScaleBar } from '@/ui/ScaleBar'
import { SceneView } from '@/ui/SceneView'
import { SearchPanel } from '@/ui/SearchPanel'
import { Sidebar } from '@/ui/Sidebar'
import { SlidePanel } from '@/ui/SlidePanel'
import { t } from '@/ui/strings'

/** First scene: #<SceneId> in the URL, else the first built registry scene, else the template. */
function initialScene(): SceneKey {
  const h = decodeURIComponent(location.hash.slice(1))
  if (h && hasScene(h)) return h
  return sceneOrder.find((k) => hasScene(k)) ?? '_example'
}

export default function App() {
  const mode = useOV((s) => s.mode)
  const theme = useOV((s) => s.theme)
  const loading = useOV((s) => s.loading)
  const error = useOV((s) => s.error)
  const toast = useOV((s) => s.toast)
  const lang = useOV((s) => s.lang)

  useEffect(() => {
    useOV.getState().openScene(initialScene(), { push: false })
    const onHash = () => {
      const h = decodeURIComponent(location.hash.slice(1))
      if (h && hasScene(h)) useOV.getState().openScene(h, { push: false })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => useOV.getState().showToast(null), 2600)
    return () => clearTimeout(id)
  }, [toast])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) return
        e.preventDefault()
        const s = useOV.getState()
        if (s.tour != null) s.setTour(null)
        s.setPanel(s.panel === 'search' ? null : 'search')
        return
      }
      if (e.key !== 'Escape') return
      const s = useOV.getState()
      if (s.tour != null) s.setTour(null)
      else if (s.panel) s.setPanel(null)
      else s.select(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`studio ${theme === 'dark' ? 'dark' : 'light'}`} data-mode={mode} data-theme={theme}>
      <SceneView />
      {(loading || error) && <div className="status">{error ?? t(lang).loading}</div>}
      <Sidebar />
      <Header />
      <Inspector />
      <SearchPanel />
      <Quiz />
      <DiffPanel />
      <DemoTour />
      <SlidePanel />
      <BottomDock />
      <ScaleBar />
      <MicroViewer />
      {toast && <div className="toast glass dense">{toast}</div>}
    </div>
  )
}
