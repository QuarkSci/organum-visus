import type { Engine } from './Engine'

// The one engine instance (created by SceneView). UI reads it for camera actions and the scale bar.
let current: Engine | null = null

export const getEngine = () => current
export function setEngine(e: Engine | null) {
  current = e
  if (import.meta.env.DEV) (window as unknown as { __engine: Engine | null }).__engine = e
}
