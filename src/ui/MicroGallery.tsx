import { ExternalLink, Layers } from 'lucide-react'
import { useState } from 'react'
import type { Lang, Micrograph } from '@/contract'
import { nameOf } from '@/content/load'
import { figuresFor, isDrawing, microFor, microSrc } from '@/content/micro'
import { useOV } from '@/store/useOV'
import { srcLabel } from './srcLabel'
import { t } from './strings'

const THUMBS = 6
const LINKS = 3

export function stainLabel(m: Micrograph, lang: Lang): string {
  if (isDrawing(m)) return t(lang).drawing
  if (m.stain === 'other') return t(lang).otherStain
  return m.stain === 'HE' ? 'H&E' : m.stain
}

/**
 * "Real sections" (CL-1b): openly licensed micrographs of the selected structure (thumbnails → viewer),
 * link cards for copyrighted ones, and the textbook/atlas figures the facts cite.
 */
export function MicroGallery({ sid, lang }: { sid: string; lang: Lang }) {
  const [allLinks, setAllLinks] = useState(false)
  const S = t(lang)
  const set = microFor(sid)
  const figs = figuresFor(sid)
  const { embeds, links } = set
  const ids = embeds.map((m) => m.id)
  const shownLinks = allLinks ? links : links.slice(0, LINKS)

  return (
    <section className="insp-section micro">
      <h3>
        {S.micro}
        {embeds.length + links.length > 0 && <span className="count">{embeds.length + links.length}</span>}
      </h3>
      {set.sid !== sid && (embeds.length > 0 || links.length > 0) && (
        <div className="micro-from">
          {nameOf(set.sid, lang)} — {S.microOf}
        </div>
      )}
      {embeds.length === 0 && links.length === 0 && <div className="empty-note">{S.microNone}</div>}

      {embeds.length > 0 && (
        <div className="micro-grid">
          {embeds.slice(0, THUMBS).map((m, i) => (
            <button key={m.id} className="micro-thumb" title={m.caption_uz} onClick={() => useOV.getState().openViewer(ids, i)}>
              <img src={microSrc(m)} alt={m.title} loading="lazy" decoding="async" />
              <span className={`micro-badge ${isDrawing(m) ? 'drawing' : ''}`}>{stainLabel(m, lang)}</span>
              {i === THUMBS - 1 && embeds.length > THUMBS && <span className="micro-more">+{embeds.length - THUMBS}</span>}
            </button>
          ))}
        </div>
      )}

      {links.length > 0 && (
        <div className="micro-links">
          {shownLinks.map((m, i) => (
            <a key={m.id} className="micro-link" href={m.url} target="_blank" rel="noopener noreferrer">
              <div className="micro-link-head">
                <b>{m.site}</b>
                {m.wsi && (
                  <span className="pill wsi">
                    <Layers size={11} /> {S.wsi}
                  </span>
                )}
                <span className="pill">{stainLabel(m, lang)}</span>
                <ExternalLink size={13} className="go" />
              </div>
              <div className="micro-link-title">{m.title}</div>
              {/* The same caption is not repeated from card to card. */}
              {m.caption_uz && shownLinks.findIndex((x) => x.caption_uz === m.caption_uz) === i && <div className="micro-link-cap">{m.caption_uz}</div>}
            </a>
          ))}
          {links.length > LINKS && (
            <button className="micro-toggle" onClick={() => setAllLinks(!allLinks)}>
              {allLinks ? S.collapse : S.moreLinks.replace('{n}', String(links.length - LINKS))}
            </button>
          )}
        </div>
      )}

      {figs.length > 0 && (
        <div className="micro-figs">
          <span className="micro-figs-label">{S.figures}:</span>
          {figs.map((f, i) => (
            <span key={i} className="src-chip">
              {srcLabel(f)}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
