import type { SourceRef } from '@/contract'

/** Short source chip text: "📘 To'xtayev s.401, 11.8-rasm". Ross/Junqueira never carry pages. */
export function srcLabel(s: SourceRef): string {
  const fig = s.fig ? `, ${s.fig}-rasm` : ''
  switch (s.book) {
    case 'toxtayev':
      return `📘 To'xtayev s.${s.page ?? '?'}${fig}`
    case 'yushkantseva':
      return `📙 Atlas s.${s.page ?? '?'}${fig}`
    case 'ross':
      return `📗 ${s.chapter ?? 'Ross 8e, Ch 24'}`
    case 'junqueira':
      return `📕 ${s.chapter ?? 'Junqueira 16e, Ch 23'}`
  }
}
