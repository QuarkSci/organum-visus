// A deploy replaces the hashed chunk files, so a tab opened before it gets a 404 for every scene or cell it has not
// loaded yet. The page then reloads itself once, at the scene that was asked for.

const KEY = 'ov:reloaded'
const RETRY_MS = 60_000

/** True for "the chunk file could not be fetched" (Chrome, Firefox, Safari wording). */
export function isChunkError(e: unknown) {
  return /dynamically imported module|importing a module script failed|unable to preload/i.test(String((e as Error)?.message ?? e))
}

/** Reloads the page at `scene`; false when that cannot help (offline, or it was already tried a moment ago). */
export function reloadStaleTab(scene: string | null): boolean {
  if (!navigator.onLine) return false
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < RETRY_MS) return false
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch {
    return false // no storage: without the guard a missing file would reload for ever
  }
  if (scene) history.replaceState(null, '', `#${scene}`)
  location.reload()
  return true
}
