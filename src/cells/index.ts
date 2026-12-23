// Single-cell model registry (AG-5).
// Every file `src/cells/<sid>.ts` that default-exports a `CellModel` is picked up automatically
// via `import.meta.glob('./*.ts')` (one lazy chunk per cell model).
//
// `_example.ts` is the AG-5 template cell (sid: 'keratocyte'). If a dedicated `keratocyte.ts`
// is added later (CX-7 B), it automatically takes precedence over `_example.ts`.

import type { CellModel } from '@/contract'
import { isChunkError, reloadStaleTab } from '@/lib/staleTab'
import { useOV } from '@/store/useOV'

const loaders = import.meta.glob<CellModel>('./*.ts', { import: 'default' })

const bySid = new Map<string, () => Promise<CellModel>>()
let exampleLoader: (() => Promise<CellModel>) | null = null

for (const [path, load] of Object.entries(loaders)) {
  const file = path.replace(/^\.\//, '').replace(/\.ts$/, '')
  if (file === 'index') continue
  if (file === '_example') {
    exampleLoader = load
    continue
  }
  bySid.set(file, load)
}

// Fallback mapping for the AG-5 example cell when no dedicated `keratocyte.ts` exists yet.
if (exampleLoader && !bySid.has('keratocyte')) {
  bySid.set('keratocyte', exampleLoader)
}

export function hasCellModel(sid: string | null | undefined): boolean {
  return !!sid && bySid.has(sid)
}

export async function loadCellModel(sid: string): Promise<CellModel> {
  const load = bySid.get(sid)
  if (!load) throw new Error(`No cell model registered for sid "${sid}"`)
  try {
    return await load()
  } catch (e) {
    if (isChunkError(e)) reloadStaleTab(useOV.getState().scene)
    throw e
  }
}

export function availableCellModels(): string[] {
  return [...bySid.keys()]
}
