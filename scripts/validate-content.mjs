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
const isText = value => typeof value === 'string' && value.trim().length > 0
const isL10n = value => isText(value?.uz) &&
  ['en', 'la'].every(lang => value[lang] === undefined || isText(value[lang]))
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
const pageBoundaries = new Map()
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
    const number = Number(parts[i])
    const text = parts[i + 1]
    const content = normalized(text)
    pages.set(number, content)
    // Keep lexical boundaries after stripping spaces and hyphens for matching.
    const boundaries = new Set([0])
    let offset = 0
    for (const token of text.matchAll(/[\p{L}\p{N}\p{M}]+(?:['‘’ʻ`][\p{L}\p{N}\p{M}]+)*|[^\s]/gu)) {
      offset += normalized(token[0]).length
      boundaries.add(offset)
    }
    pageBoundaries.set(number, boundaries)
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
const structures = Array.isArray(registry?.structures)
  ? registry.structures.filter(item => isText(item?.id))
  : []
const ids = new Set(structures.map(item => item.id))
// v2 (CL-5): the id count is no longer fixed; ids marked `pending` (content not written yet) are exempt from coverage and quiz.
if (!structures.length || ids.size !== registry?.structures?.length) fail('registry: tuzilmalar noyob bo‘lishi kerak')
const pendingIds = new Set(structures.filter(item => item.pending).map(item => item.id))
const structureById = new Map(structures.map(item => [item.id, item]))
for (const { id, level, scene } of structures) {
  if (![0, 1, 2, 3].includes(level) || typeof scene !== 'string' || !Object.hasOwn(registry?.scenes ?? {}, scene)) {
    fail(`registry: ${id} uchun level yoki scene noto‘g‘ri`)
  }
}
const seen = new Map()
const quoteUses = new Map()

const checkRef = (ref, where) => {
  if (!ref || typeof ref !== 'object' || typeof ref.book !== 'string') return fail(`${where}: manba noto‘g‘ri`)
  for (const key of ['chapter', 'fig', 'quote']) {
    if (ref[key] !== undefined && !isText(ref[key])) fail(`${where}.${key}: matn bo‘lishi kerak`)
  }
  if (ref.book === 'toxtayev') {
    if (!Number.isInteger(ref.page) || ref.page < 382 || ref.page > 416) fail(`${where}: To‘xtayev beti 382–416 bo‘lishi kerak`)
    if (typeof ref.quote !== 'string' || !ref.quote.trim()) return fail(`${where}: To‘xtayev quote majburiy`)
    const words = ref.quote.trim().split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word))
    if (words.length < 4 || words.length > 12) fail(`${where}: quote 4–12 so‘z bo‘lishi kerak`)
    const quoteKey = normalized(ref.quote)
    if (!quoteKey) return
    const uses = quoteUses.get(quoteKey) ?? []
    uses.push(where)
    quoteUses.set(quoteKey, uses)
    const page = pages.get(ref.page)
    if (!page) fail(`${where}: ${ref.page}-bet manbada topilmadi`)
    else {
      const boundaries = pageBoundaries.get(ref.page)
      let pos = page.indexOf(quoteKey)
      let wholeOccurrence = false
      let proseOccurrence = false
      while (pos >= 0) {
        const endPos = pos + quoteKey.length
        if (boundaries.has(pos) && boundaries.has(endPos)) {
          wholeOccurrence = true
          if (!(captionRanges.get(ref.page) ?? []).some(([start, end]) => pos < end && endPos > start)) {
            proseOccurrence = true
            break
          }
        }
        pos = page.indexOf(quoteKey, pos + 1)
      }
      if (!wholeOccurrence) fail(`${where}: quote ${ref.page}-betda butun so‘zlar bilan topilmadi`)
      else if (!proseOccurrence) fail(`${where}: rasm izohidan iqtibos olish mumkin emas`)
    }
  } else if (ref.book === 'ross' || ref.book === 'junqueira') {
    if (ref.page !== undefined) fail(`${where}: ${ref.book} uchun bet raqami taqiqlangan`)
    if (ref.fig !== undefined || ref.quote !== undefined) fail(`${where}: ${ref.book} uchun faqat chapter ko‘rsatiladi`)
    if (!isText(ref.chapter)) fail(`${where}: ${ref.book} uchun chapter majburiy`)
  } else if (ref.book === 'yushkantseva') {
    if (!Number.isInteger(ref.page) || ref.page < 59 || ref.page > 62) fail(`${where}: atlas beti 59–62 bo‘lishi kerak`)
    if (typeof ref.fig !== 'string' || !ref.fig.trim()) fail(`${where}: atlas fig majburiy`)
    else if (!({59:['125','126'],60:['127','128'],61:['129','130'],62:['131','132']}[ref.page] ?? []).includes(ref.fig)) fail(`${where}: atlas rasmi ushbu betga tegishli emas`)
  } else fail(`${where}: noma’lum book`)
}
const checkFacts = (facts, where) => {
  if (!Array.isArray(facts)) return fail(`${where}: faktlar massivi bo‘lishi kerak`)
  facts.forEach((fact, i) => {
    if (!fact || typeof fact.uz !== 'string' || !fact.uz.trim()) fail(`${where}[${i}]: uz matni yo‘q`)
    if (fact?.en !== undefined && !isText(fact.en)) fail(`${where}[${i}].en: matn bo‘lishi kerak`)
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
    const structure = structureById.get(entry?.id)
    if (!structure) fail(`${where}: registryda yo‘q id`)
    else {
      seen.set(entry.id, (seen.get(entry.id) ?? 0) + 1)
      if (typeof structure.scene === 'string') {
        const expectedFile = `${structure.scene.replace(/^S\d+-/, '')}.json`
        if (file !== expectedFile) fail(`${where}: ${entry.id} ${expectedFile} faylida bo‘lishi kerak`)
      }
    }
    if (entry?.tissue !== undefined && !isL10n(entry.tissue)) fail(`${where}: tissue tarjimasi noto‘g‘ri`)
    checkFacts(entry?.histology, `${where}.histology`)
    checkFacts(entry?.function, `${where}.function`)
    const histologyCount = Array.isArray(entry?.histology) ? entry.histology.length : 0
    const functionCount = Array.isArray(entry?.function) ? entry.function.length : 0
    if (structure?.level !== 3 && (histologyCount < 3 || functionCount < 1)) fail(`${where}: L0–L2 uchun 3 histology va 1 function fakti kerak`)
    if (structure?.level === 3 && histologyCount + functionCount < 2) fail(`${where}: L3 uchun kamida 2 fakt kerak`)
    if (!entry?.stain || typeof entry.stain.he !== 'string' || !/^#[0-9a-f]{6}$/i.test(entry.stain.he) || typeof entry.stain.look_uz !== 'string' || !entry.stain.look_uz.trim()) fail(`${where}: stain.he (#RRGGBB) va stain.look_uz majburiy`)
    for (const key of ['clinical', 'development']) if (entry?.[key] !== undefined) checkFacts(entry[key], `${where}.${key}`)
    for (const key of ['numbers', 'diff']) if (entry?.[key] !== undefined && !Array.isArray(entry[key])) fail(`${where}.${key}: massiv bo‘lishi kerak`)
    if (Array.isArray(entry?.numbers)) entry.numbers.forEach((num, i) => {
      const location = `${where}.numbers[${i}]`
      if (!isL10n(num?.label) || !isText(num?.value) || !Array.isArray(num?.src) || !num.src.length) fail(`${location}: label, value, src majburiy`)
      if (num?.unit !== undefined && typeof num.unit !== 'string') fail(`${location}.unit: matn bo‘lishi kerak`)
      if (Array.isArray(num?.src)) num.src.forEach((ref, j) => checkRef(ref, `${location}.src[${j}]`))
    })
    if (Array.isArray(entry?.diff)) entry.diff.forEach((diff, i) => {
      const location = `${where}.diff[${i}]`
      const page = diff?.toxtayev?.page
      const refs = diff?.international?.src
      if (!isL10n(diff?.topic) || !isText(diff?.toxtayev?.text) || !Number.isInteger(page) || page < 382 || page > 416 ||
          !isText(diff?.international?.text) || !Array.isArray(refs) || !refs.length || !isText(diff?.note_uz) ||
          !['typo', 'terminology', 'number', 'outdated', 'emphasis'].includes(diff?.kind)) {
        fail(`${location}: discrepancy sxemasi noto‘g‘ri`)
      }
      if (Array.isArray(refs)) refs.forEach((ref, j) => checkRef(ref, `${location}.international.src[${j}]`))
    })
  })
}
for (const id of ids) { const count = seen.get(id) ?? 0; if (pendingIds.has(id) ? count > 1 : count !== 1) fail(`${id}: qamrov ${count}, aynan 1 bo‘lishi kerak`) }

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
    if (!isL10n(item?.q) || !isL10n(item?.explain) || !Array.isArray(item?.src) || !item.src.length) fail(`${where}: q, explain, src majburiy`)
    if (Array.isArray(item?.src)) item.src.forEach((ref, j) => checkRef(ref, `${where}.src[${j}]`))
    if (!Array.isArray(item?.options) || item.options.length < 2 || !item.options.every(isL10n)) fail(`${where}: kamida ikki matnli variant kerak`)
    else if (item.type === 'order-layers') {
      if (!Array.isArray(item.answer) || item.answer.length !== item.options.length || new Set(item.answer).size !== item.options.length || item.answer.some(n => !Number.isInteger(n) || n < 0 || n >= item.options.length)) fail(`${where}: tartib javobi variantlar indekslarining to‘liq almashinuvi bo‘lishi kerak`)
    } else if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= item.options.length) fail(`${where}: javob mavjud variant indeksi bo‘lishi kerak`)
    if (item?.type !== 'order-layers' && Array.isArray(item?.options) && item.options.length !== 4) fail(`${where}: tanlov savolida aynan 4 variant bo‘lishi kerak`)
    if (Array.isArray(item?.options) && item.options.every(option => typeof option?.uz === 'string') && new Set(item.options.map(option => option.uz.trim().toLocaleLowerCase('uz'))).size !== item.options.length) fail(`${where}: variantlar takrorlanmasligi kerak`)
  })
  for (const [sid, count] of [['cornea',5],['retina',10],['choroidea',4],['iris',5]]) if (!quiz.some(item => item?.sid === sid && item.type === 'order-layers' && item.options?.length === count)) fail(`content/quiz.json: ${sid} uchun ${count} qavatli tartiblash kerak`)
  for (const structure of structures.filter(item => item.level === 1 && !pendingIds.has(item.id))) if (!quiz.some(item => item?.sid === structure.id)) fail(`content/quiz.json: ${structure.id} uchun savol yo‘q`)
}
if (Array.isArray(quiz) && quiz.filter(item => item?.type === 'he-slide').length < 10) fail('content/quiz.json: kamida 10 he-slide kerak')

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
      for (const key of ['magnification', 'author', 'license', 'license_url', 'doi']) {
        if (item?.[key] !== undefined && !isText(item[key])) fail(`${where}.${key}: matn bo‘lishi kerak`)
      }
      if (item?.wsi !== undefined && typeof item.wsi !== 'boolean') fail(`${where}.wsi: true yoki false bo‘lishi kerak`)
      if (item?.kind === 'link' && item.file !== undefined) fail(`${where}.file: faqat embed uchun`)
      if (item?.kind === 'embed') {
        const publicRoot=path.resolve(repo,'public'); const file=typeof item.file === 'string' ? path.resolve(publicRoot,item.file) : ''
        if (!file.startsWith(`${publicRoot}${path.sep}`) || !fs.existsSync(file) || !fs.statSync(file).isFile()) fail(`${where}: embed fayli public ichida topilmadi`)
        if (typeof item.author !== 'string' || !item.author.trim() || typeof item.license !== 'string' || !item.license.trim() || /\bND\b|nonderivative|no.?derivatives/i.test(item.license)) fail(`${where}: embed uchun author, ND bo‘lmagan license kerak`)
      }
    })
  }
}
for (const uses of quoteUses.values()) if (uses.length > 2) fail(`Iqtibos ${uses.length} marta ishlatilgan (ko‘pi bilan 2): ${uses.join(', ')}`)
if (errors.length) { console.error(`❌ ${errors.length} xato`); errors.forEach(error => console.error(`- ${error}`)); process.exitCode = 1 } else console.log(`✅ Kontent valid: ${ids.size - pendingIds.size}/${ids.size} id (${pendingIds.size} pending), ${quiz.length} savol`)
