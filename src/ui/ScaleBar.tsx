import { useEffect, useRef } from 'react'
import { getEngine } from '@/engine/instance'
import { useOV } from '@/store/useOV'

/** Parse "1 birlik = 10 mkm" / "1 birlik = 0.1 mm" → { value: 10, unit: 'mkm' }. */
export function parseScale(s: string): { value: number; unit: string } | null {
  const m = /=\s*([\d.,]+)\s*(\S+)/.exec(s)
  return m ? { value: parseFloat(m[1].replace(',', '.')), unit: m[2] } : null
}

const NICE = [1, 2, 5]

/** Live scale bar: picks a round length that is ~90–110 px on screen at the orbit target. DOM-only updates. */
export function ScaleBar() {
  const scale = useOV((s) => s.info?.scale)
  const rule = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const parsed = scale ? parseScale(scale) : null
    if (!parsed) return
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 150) return
      last = now
      const e = getEngine()
      if (!e || !rule.current || !text.current) return
      const realPerPx = e.unitsPerPixel() * parsed.value // real length per CSS pixel
      const target = realPerPx * 100
      const p = Math.pow(10, Math.floor(Math.log10(target)))
      const n = NICE.map((k) => k * p).reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a), p)
      let unit = parsed.unit
      let shown = n
      if (unit === 'mkm' && n >= 1000) [shown, unit] = [n / 1000, 'mm']
      if (unit === 'mm' && n < 0.1) [shown, unit] = [n * 1000, 'mkm']
      if (unit === 'mkm' && n < 1) [shown, unit] = [n * 1000, 'nm']
      rule.current.style.width = `${n / realPerPx}px`
      text.current.textContent = `${+shown.toPrecision(3)} ${unit}`
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [scale])

  if (!scale) return null
  return (
    <div className="scale-bar glass dense">
      <span ref={text} />
      <div ref={rule} className="rule" />
      <span className="unit">{scale}</span>
    </div>
  )
}
