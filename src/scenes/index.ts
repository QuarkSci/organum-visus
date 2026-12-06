// Scene registry. Every folder src/scenes/<SceneId>/index.ts that default-exports a SceneModule is picked up
// automatically (one lazy chunk per scene), so scene owners never need to edit this file.
//
// '_example' is the template scene (CL-0). It is not a SceneId in src/contract.ts (the contract stays untouched),
// so it gets its own type here: the same module shape with id '_example'.

import type { SceneId, SceneModule } from '@/contract'

export type ExampleModule = Omit<SceneModule, 'id'> & { id: '_example' }
export type AnyScene = SceneModule | ExampleModule
export type SceneKey = SceneId | '_example'

const loaders = import.meta.glob<AnyScene>('./*/index.ts', { import: 'default' })

const byKey = new Map<SceneKey, () => Promise<AnyScene>>()
for (const [path, load] of Object.entries(loaders)) {
  const key = path.split('/')[1] as SceneKey
  byKey.set(key, load)
}

export function hasScene(key: string): key is SceneKey {
  return byKey.has(key as SceneKey)
}

export async function loadScene(key: SceneKey): Promise<AnyScene> {
  const load = byKey.get(key)
  if (!load) throw new Error(`Scene ${key} is not built yet`)
  const mod = await load()
  if (mod.id !== key) console.warn(`[scenes] folder ${key} exports id ${mod.id}`)
  return mod
}

export const availableScenes = (): SceneKey[] => [...byKey.keys()]
