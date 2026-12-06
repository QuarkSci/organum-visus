#!/usr/bin/env node
/** Validate the content corpus without external dependencies. */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sources = process.env.OV_SOURCES ?? path.resolve(repo, '..', 'organum-visus-sources')
const registryPath = path.join(repo, 'content', 'registry.json')
const sourcePath = path.join(sources, 'toxtayev', 'toxtayev_eye.txt')
const errors = []
const fail = message => errors.push(message)
const readJson = file => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')) }
  catch (error) { fail(`${path.relative(repo, file)}: JSON o‘qilmadi (${error.message})`); return null }
}
const normalized = text => String(text).toLowerCase()
  .replace(/[её]/g, 'e').replace(/[о]/g, 'o').replace(/[а]/g, 'a')
  .replace(/[с]/g, 'c').replace(/[р]/g, 'p').replace(/[х]/g, 'x').replace(/[у]/g, 'y')
  .replace(/[ʻ’‘`]/g, "'").replace(/[‐‑–—-]/g, '')
  .replace(/\s+/g, '').trim()
const pages = new Map()
const captionRanges = new Map()
// Source-specific figure-caption boundaries; ordinary prose remains eligible for citation.
const captionMarkers = {
  383: [['Rasm 11.1.', null]],
  384: [['1 – fibroz qavat', 'Taraqqiyoti.']],
  385: [['Rasm 11.2.', 'Ko‘z bokali tеshigining']],
  391: [['Rasm 11.4.', null]],
  393: [['Rasm. 11.5.', 'Gavharni o‘z joyida']],
  397: [['Rasm 11.6.', 'Siliar mushak uchta']],
  400: [['Rasm 11.7.', 'Ko‘zning rеtsеptor apparati']],
  401: [['Rasm 11.8.', null]],
  402: [['4 – tashqi donador', '1. Pigmеntli qavat']],
  404: [['Rasm 11.9.', 'Tayoqchalar tashqi']],
  405: [['2. Bu holat', 'Kolbachalarning tashqi sеgmеnti']],
  411: [['Rasm 11.11.', 'hujayralarga o‘xshab']],
  413: [['Rasm 11.13.', 'Mushak tutamlari']],
}
try {
  const raw = fs.readFileSync(sourcePath, 'utf8')
  const parts = raw.split(/=== BET (\d+) ===/g)
  for (let i = 1; i < parts.length; i += 2) {
    const number = Number(parts[i]), content = normalized(parts[i + 1])
    pages.set(number, content)
    for (const [startMarker, endMarker] of captionMarkers[number] ?? []) {
      const start = content.indexOf(normalized(startMarker))
      const end = endMarker ? content.indexOf(normalized(endMarker), start) : content.length
      if (start < 0 || end < 0 || end <= start) fail(`Manba ${number}-betida rasm izohi chegarasi aniqlanmadi`)
      else captionRanges.set(number, [...(captionRanges.get(number) ?? []), [start, end]])
    }
  }
} catch (error) { fail(`To‘xtayev manbasi o‘qilmadi: ${sourcePath} (${error.message})`) }
for (let page = 382; page <= 416; page++) if (!pages.has(page) || !pages.get(page)) fail(`To‘xtayev manbasida ${page}-bet yo‘q yoki bo‘sh`)

const registry = readJson(registryPath)
const structures = Array.isArray(registry?.structures) ? registry.structures : []
const ids = new Set(structures.map(item => item.id))
if (structures.length !== 95 || ids.size !== 95) fail('registry: aynan 95 ta noyob tuzilma kerak')
const levels = new Map(structures.map(item => [item.id, item.level]))
const seen = new Map()
const quoteUses = new Map()

const checkRef = (ref, where) => {
  if (!ref || typeof ref !== 'object' || typeof ref.book !== 'string') return fail(`${where}: manba noto‘g‘ri`)
  if (ref.book === 'toxtayev') {
    if (!Number.isInteger(ref.page) || ref.page < 382 || ref.page > 416) fail(`${where}: To‘xtayev beti 382–416 bo‘lishi kerak`)
    if (typeof ref.quote !== 'string' || !ref.quote.trim()) return fail(`${where}: To‘xtayev quote majburiy`)
    const words = ref.quote.trim().split(/\s+/).filter(Boolean)
    if (words.length < 4 || words.length > 12) fail(`${where}: quote 4–12 so‘z bo‘lishi kerak`)
    const quoteKey = normalized(ref.quote)
    const uses = quoteUses.get(quoteKey) ?? []
    uses.push(where)
    quoteUses.set(quoteKey, uses)
    const page = pages.get(ref.page)
    if (!page) fail(`${where}: ${ref.page}-bet manbada topilmadi`)
    else {
      const quote = normalized(ref.quote)
      let pos = page.indexOf(quote), proseOccurrence = false
      while (pos >= 0) {
        if (!(captionRanges.get(ref.page) ?? []).some(([start, end]) => pos < end && pos + quote.length > start)) proseOccurrence = true
        pos = page.indexOf(quote, pos + 1)
      }
      if (!page.includes(quote)) fail(`${where}: quote ${ref.page}-betda topilmadi`)
      else if (!proseOccurrence) fail(`${where}: rasm izohidan iqtibos olish mumkin emas`)
    }
  } else if (ref.book === 'ross' || ref.book === 'junqueira') {
    if (ref.page !== undefined) fail(`${where}: ${ref.book} uchun bet raqami taqiqlangan`)
    if (typeof ref.chapter !== 'string' || !ref.chapter.trim()) fail(`${where}: ${ref.book} uchun chapter majburiy`)
  } else if (ref.book === 'yushkantseva') {
    if (!Number.isInteger(ref.page) || ref.page < 59 || ref.page > 62) fail(`${where}: atlas beti 59–62 bo‘lishi kerak`)
    if (typeof ref.fig !== 'string' || !ref.fig.trim()) fail(`${where}: atlas fig majburiy`)
    else if (!({59:['125','126'],60:['127','128'],61:['129','130'],62:['131','132']}[ref.page] ?? []).includes(ref.fig)) fail(`${where}: atlas rasmi ushbu betga tegishli emas`)
  } else fail(`${where}: noma’lum book`)
}
const checkFacts = (facts, where) => {
  if (!Array.isArray(facts) || !facts.length) return fail(`${where}: bo‘sh faktlar massivi`)
  facts.forEach((fact, i) => {
    if (!fact || typeof fact.uz !== 'string' || !fact.uz.trim()) fail(`${where}[${i}]: uz matni yo‘q`)
    if (typeof fact?.uz === 'string' && /tegishli anatomik-histologik tuzilmasi sifatida|qo‘shni tuzilmalar bilan birga ko‘zning qatlamli tashkilini|mikroskopik kesimda o‘z joylashuvi bilan farqlanadi|ko‘rish apparatining ishlashiga o‘z hissasini qo‘shadi|fotoretseptor hujayrasining farqlanadigan qismi hisoblanadi|ko‘ruv retseptori tuzilishida ajratib ko‘rsatiladi/.test(fact.uz)) fail(`${where}[${i}]: mazmunli fakt o‘rnida shablon matn`)
    if (fact?.tier !== 'exam' && fact?.tier !== 'extra') fail(`${where}[${i}]: tier exam yoki extra bo‘lishi kerak`)
    if (!Array.isArray(fact?.src) || !fact.src.length) fail(`${where}[${i}]: src majburiy`)
    if (Array.isArray(fact?.src)) {
      if (fact.tier === 'exam' && !fact.src.some(ref => ref?.book === 'toxtayev')) fail(`${where}[${i}]: exam uchun To‘xtayev manbasi majburiy`)
      if (fact.tier === 'extra' && !fact.src.some(ref => ref?.book === 'ross' || ref?.book === 'junqueira')) fail(`${where}[${i}]: extra uchun xalqaro manba majburiy`)
      fact.src.forEach((ref, j) => checkRef(ref, `${where}[${i}].src[${j}]`))
    }
  })
}

for (const file of fs.existsSync(path.join(repo, 'content', 'eye')) ? fs.readdirSync(path.join(repo, 'content', 'eye')).filter(name => name.endsWith('.json')) : []) {
  const entries = readJson(path.join(repo, 'content', 'eye', file))
  if (!Array.isArray(entries)) { fail(`content/eye/${file}: massiv bo‘lishi kerak`); continue }
  entries.forEach((entry, index) => {
    const where = `content/eye/${file}[${index}]`
    if (!entry || typeof entry.id !== 'string' || !ids.has(entry.id)) fail(`${where}: registryda yo‘q id`)
    else seen.set(entry.id, (seen.get(entry.id) ?? 0) + 1)
    if (typeof entry?.tissue?.uz !== 'string' || !entry.tissue.uz.trim()) fail(`${where}: tissue.uz majburiy`)
    checkFacts(entry?.histology, `${where}.histology`)
    checkFacts(entry?.function, `${where}.function`)
    const level = levels.get(entry?.id)
    if (level !== 3 && (entry?.histology?.length ?? 0) < 3) fail(`${where}: L0–L2 uchun kamida 3 histology fakt kerak`)
    if (level === 3 && ((entry?.histology?.length ?? 0) + (entry?.function?.length ?? 0) < 2)) fail(`${where}: L3 uchun kamida 2 fakt kerak`)
    if (!entry?.stain || typeof entry.stain.he !== 'string' || !/^#[0-9a-f]{6}$/i.test(entry.stain.he) || typeof entry.stain.look_uz !== 'string' || !entry.stain.look_uz.trim()) fail(`${where}: stain.he (#RRGGBB) va stain.look_uz majburiy`)
    ;['clinical', 'development'].forEach(key => entry?.[key] && checkFacts(entry[key], `${where}.${key}`))
    for (const key of ['numbers', 'diff']) if (entry?.[key] !== undefined && !Array.isArray(entry[key])) fail(`${where}.${key}: massiv bo‘lishi kerak`)
    if (Array.isArray(entry?.numbers)) entry.numbers.forEach((num, i) => { if (!num?.label?.uz || typeof num?.value !== 'string' || !num.value || !Array.isArray(num?.src) || !num.src.length) fail(`${where}.numbers[${i}]: label, value, src majburiy`); if (Array.isArray(num?.src)) num.src.forEach((ref, j) => checkRef(ref, `${where}.numbers[${i}].src[${j}]`)) })
    if (Array.isArray(entry?.diff)) entry.diff.forEach((diff, i) => { if (!diff?.topic?.uz || !diff?.toxtayev?.text || !Number.isInteger(diff?.toxtayev?.page) || diff.toxtayev.page < 382 || diff.toxtayev.page > 416 || !diff?.international?.text || !Array.isArray(diff?.international?.src) || !diff.international.src.length || !diff?.note_uz || !['typo','terminology','number','outdated','emphasis'].includes(diff?.kind)) fail(`${where}.diff[${i}]: discrepancy sxemasi noto‘g‘ri`); if (Array.isArray(diff?.international?.src)) diff.international.src.forEach((ref, j) => checkRef(ref, `${where}.diff[${i}].international.src[${j}]`)) })
  })
}
for (const id of ids) { const count = seen.get(id) ?? 0; if (count !== 1) fail(`${id}: qamrov ${count}, aynan 1 bo‘lishi kerak`) }

const quizPath = path.join(repo, 'content', 'quiz.json')
const quiz = readJson(quizPath)
if (!Array.isArray(quiz) || quiz.length < 60) fail('content/quiz.json: kamida 60 savol kerak')
else {
  const quizIds = new Set()
  quiz.forEach((item, i) => {
    const where = `content/quiz.json[${i}]`
    if (typeof item?.id !== 'string' || !item.id.trim() || quizIds.has(item.id)) fail(`${where}: noyob id majburiy`)
    else quizIds.add(item.id)
    if (!ids.has(item?.sid)) fail(`${where}: sid registryda yo‘q`)
    if (!['identify-3d','mcq','order-layers','he-slide'].includes(item?.type)) fail(`${where}: noto‘g‘ri type`)
    if (typeof item?.q?.uz !== 'string' || !item.q.uz.trim() || typeof item?.explain?.uz !== 'string' || !item.explain.uz.trim() || !Array.isArray(item?.src) || !item.src.length) fail(`${where}: q, explain, src majburiy`)
    if (Array.isArray(item?.src)) item.src.forEach((ref, j) => checkRef(ref, `${where}.src[${j}]`))
    if (!Array.isArray(item?.options) || item.options.length < 2 || item.options.some(option => typeof option?.uz !== 'string' || !option.uz.trim())) fail(`${where}: kamida ikki matnli variant kerak`)
    else if (item.type === 'order-layers') {
      if (!Array.isArray(item.answer) || item.answer.length !== item.options.length || new Set(item.answer).size !== item.options.length || item.answer.some(n => !Number.isInteger(n) || n < 0 || n >= item.options.length)) fail(`${where}: tartib javobi variantlar indekslarining to‘liq almashinuvi bo‘lishi kerak`)
    } else if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= item.options.length) fail(`${where}: javob mavjud variant indeksi bo‘lishi kerak`)
    if (item?.type !== 'order-layers' && Array.isArray(item?.options) && item.options.length !== 4) fail(`${where}: tanlov savolida aynan 4 variant bo‘lishi kerak`)
    if (Array.isArray(item?.options) && item.options.every(option => typeof option?.uz === 'string') && new Set(item.options.map(option => option.uz.trim().toLocaleLowerCase('uz'))).size !== item.options.length) fail(`${where}: variantlar takrorlanmasligi kerak`)
  })
  for (const [sid, count] of [['cornea',5],['retina',10],['choroidea',4],['iris',5]]) if (!quiz.some(item => item?.sid === sid && item.type === 'order-layers' && item.options?.length === count)) fail(`content/quiz.json: ${sid} uchun ${count} qavatli tartiblash kerak`)
  for (const structure of structures.filter(item => item.level === 1)) if (!quiz.some(item => item?.sid === structure.id)) fail(`content/quiz.json: ${structure.id} uchun savol yo‘q`)
}
if (Array.isArray(quiz) && quiz.filter(item => item.type === 'he-slide').length < 10) fail('content/quiz.json: kamida 10 he-slide kerak')

const microPath = path.join(repo, 'content', 'micrographs.json')
if (fs.existsSync(microPath)) {
  const micro = readJson(microPath)
  if (!Array.isArray(micro)) fail('content/micrographs.json: massiv bo‘lishi kerak')
  else {
    const microIds = new Set()
    micro.forEach((item, i) => {
      const where = `content/micrographs.json[${i}]`
      if (typeof item?.id !== 'string' || !item.id.trim() || microIds.has(item.id)) fail(`${where}: noyob id majburiy`)
      else microIds.add(item.id)
      if (!['embed','link'].includes(item?.kind) || !Array.isArray(item?.sids) || !item.sids.length || item.sids.some(id => !ids.has(id))) fail(`${where}: kind yoki sids noto‘g‘ri`)
      for (const key of ['url','site','title','caption_uz']) if (typeof item?.[key] !== 'string' || !item[key].trim()) fail(`${where}.${key}: matn majburiy`)
      if (!['HE','PAS','Masson','silver','toluidine','EM','other'].includes(item?.stain)) fail(`${where}: stain noto‘g‘ri`)
      if (!['human','monkey','rodent','other'].includes(item?.species)) fail(`${where}: species noto‘g‘ri`)
      if (item?.kind === 'embed') {
        const publicRoot=path.resolve(repo,'public'); const file=typeof item.file === 'string' ? path.resolve(publicRoot,item.file) : ''
        if (!file.startsWith(`${publicRoot}${path.sep}`) || !fs.existsSync(file) || !fs.statSync(file).isFile()) fail(`${where}: embed fayli public ichida topilmadi`)
        if (typeof item.author !== 'string' || !item.author.trim() || typeof item.license !== 'string' || !item.license.trim() || /\bND\b|nonderivative|no.?derivatives/i.test(item.license)) fail(`${where}: embed uchun author, ND bo‘lmagan license kerak`)
      }
    })
  }
}
for (const uses of quoteUses.values()) if (uses.length > 2) fail(`Iqtibos ${uses.length} marta ishlatilgan (ko‘pi bilan 2): ${uses.join(', ')}`)
if (errors.length) { console.error(`❌ ${errors.length} xato`); errors.forEach(error => console.error(`- ${error}`)); process.exitCode = 1 } else console.log(`✅ Kontent valid: ${ids.size}/${ids.size} id, ${quiz.length} savol`)
