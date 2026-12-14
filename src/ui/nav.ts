// Small navigation helpers shared by the quiz, the source-differences panel and the demo tour.

import { structures } from '@/content/load'
import { hasScene, type SceneKey } from '@/scenes'
import { useOV } from '@/store/useOV'

/** Runs `cb` once the current scene has finished building (immediately if it already has). Returns a cancel function. */
export function whenReady(cb: () => void): () => void {
  if (useOV.getState().ready) {
    cb()
    return () => {}
  }
  const unsub = useOV.subscribe((s) => {
    if (!s.ready) return
    unsub()
    cb()
  })
  return unsub
}

/** Scene that shows `sid`: the current one if it has a pickable mesh for it, else the registry scene (if built). */
export function sceneFor(sid: string): SceneKey | null {
  const st = useOV.getState()
  if (st.info?.sids.includes(sid)) return st.info.key
  const reg = structures.get(sid)?.scene
  return reg && hasScene(reg) ? reg : null
}

/** Opens the scene that shows `sid` and selects it there. */
export function goTo(sid: string) {
  const key = sceneFor(sid)
  if (!key) return
  const st = useOV.getState()
  if (key !== st.scene) st.openScene(key, { push: false })
  return whenReady(() => useOV.getState().select(sid))
}
