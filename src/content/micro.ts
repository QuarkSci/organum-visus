// Real micrographs per structure (CL-1b): picks and orders content/micrographs.json (AG-0) for the gallery,
// the viewer and the "compare" pane, plus the textbook/atlas figure references from the structure's facts.

import type { Micrograph, SourceRef } from '@/contract'
import { content, micrographs, structures } from './load'

/** AG-0 marks drawings/engravings as stain 'other' with a caption starting "Sxematik chizma"; other 'other's are
 *  real micrographs in a non-standard technique (immunofluorescence, confocal, specular microscopy). */
export function isDrawing(m: Micrograph): boolean {
  return m.stain === 'other' && /^sxematik/i.test(m.caption_uz.trim())
}

const SPECIES_RANK: Record<Micrograph['species'], number> = { human: 0, monkey: 1, rodent: 2, other: 3 }

/** H&E first, then other real techniques, schematic drawings last; human before animal; pictures *about*
 *  the structure (it is early in `sids`) before pictures where it is only visible. */
function rank(m: Micrograph, sid: string): number {
  const stain = m.stain === 'HE' ? 0 : isDrawing(m) ? 2 : 1
  const at = m.sids.indexOf(sid)
  return stain * 1000 + SPECIES_RANK[m.species] * 100 + Math.min(at < 0 ? 9 : at, 9)
}

export interface MicroSet {
  /** The structure the pictures were found for (the selected sid, or the nearest ancestor that has any). */
  sid: string
  embeds: Micrograph[]
  links: Micrograph[]
}

const cache = new Map<string, MicroSet>()

function direct(sid: string): Micrograph[] {
  return micrographs.filter((m) => m.sids.includes(sid))
}

/** Micrographs for a structure; falls back to the nearest ancestor so a small layer still shows its organ. */
export function microFor(sid: string): MicroSet {
  const hit = cache.get(sid)
  if (hit) return hit
  let at: string | null = sid
  let list: Micrograph[] = []
  while (at) {
    list = direct(at)
    if (list.length) break
    at = structures.get(at)?.parent ?? null
  }
  const found = at ?? sid
  const sorted = [...list].sort((a, b) => rank(a, found) - rank(b, found))
  const set = { sid: found, embeds: sorted.filter((m) => m.kind === 'embed' && m.file), links: sorted.filter((m) => m.kind === 'link') }
  cache.set(sid, set)
  return set
}

/** Real section photos only (no drawings): what the compare pane shows next to the virtual slide. */
export function photosFor(sid: string): Micrograph[] {
  return microFor(sid).embeds.filter((m) => !isDrawing(m))
}

export function microSrc(m: Micrograph): string {
  return `${import.meta.env.BASE_URL}${m.file ?? ''}`
}

/** Distinct textbook/atlas figures cited in the structure's content: "📘 To'xtayev s.401, 11.8-rasm". */
export function figuresFor(sid: string): SourceRef[] {
  const c = content.get(sid)
  if (!c) return []
  const all = [c.histology, c.function, c.clinical, c.development, c.numbers].flatMap((list) => (list ?? []).flatMap((f) => f.src))
  const seen = new Set<string>()
  const out: SourceRef[] = []
  for (const s of all) {
    if (!s.fig || (s.book !== 'toxtayev' && s.book !== 'yushkantseva')) continue
    const k = `${s.book}:${s.page}:${s.fig}`
    if (seen.has(k)) continue
    seen.add(k)
    out.push({ book: s.book, page: s.page, fig: s.fig })
  }
  return out.sort((a, b) => (a.book === b.book ? (a.page ?? 0) - (b.page ?? 0) : a.book === 'toxtayev' ? -1 : 1))
}
