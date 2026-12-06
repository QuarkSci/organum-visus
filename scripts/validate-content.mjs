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
  .replace(/\s+/g, ' ').trim()
const pages = new Map()
try {
  const raw = fs.readFileSync(sourcePath, 'utf8')
  for (const part of raw.split(/=== BET (\d+) ===/g).slice(1)) {
    // split() yields alternating page number and text; handled below.
  }
  const parts = raw.split(/=== BET (\d+) ===/g)
  for (let i = 1; i < parts.length; i += 2) pages.set(Number(parts[i]), normalized(parts[i + 1]))
} catch (error) { fail(`To‘xtayev manbasi o‘qilmadi: ${sourcePath} (${error.message})`) }

const registry = readJson(registryPath)
const structures = Array.isArray(registry?.structures) ? registry.structures : []
const ids = new Set(structures.map(item => item.id))
const levels = new Map(structures.map(item => [item.id, item.level]))
const seen = new Map()

const checkRef = (ref, where) => {
  if (!ref || typeof ref !== 'object' || typeof ref.book !== 'string') return fail(`${where}: manba noto‘g‘ri`)
  if (ref.book === 'toxtayev') {
    if (!Number.isInteger(ref.page) || ref.page < 382 || ref.page > 416) fail(`${where}: To‘xtayev beti 382–416 bo‘lishi kerak`)
    if (typeof ref.quote !== 'string' || !ref.quote.trim()) return fail(`${where}: To‘xtayev quote majburiy`)
    const words = ref.quote.trim().split(/\s+/).filter(Boolean)
    if (words.length < 4 || words.length > 12) fail(`${where}: quote 4–12 so‘z bo‘lishi kerak`)
    const page = pages.get(ref.page)
    if (page && !page.includes(normalized(ref.quote))) fail(`${where}: quote ${ref.page}-betda topilmadi`)
  } else if (ref.book === 'ross' || ref.book === 'junqueira') {
    if (ref.page !== undefined) fail(`${where}: ${ref.book} uchun bet raqami taqiqlangan`)
    if (typeof ref.chapter !== 'string' || !ref.chapter.trim()) fail(`${where}: ${ref.book} uchun chapter majburiy`)
  } else if (ref.book === 'yushkantseva') {
    if (!Number.isInteger(ref.page) || ref.page < 59 || ref.page > 62) fail(`${where}: atlas beti 59–62 bo‘lishi kerak`)
    if (typeof ref.fig !== 'string' || !ref.fig.trim()) fail(`${where}: atlas fig majburiy`)
  } else fail(`${where}: noma’lum book`)
}
const checkFacts = (facts, where) => {
  if (!Array.isArray(facts) || !facts.length) return fail(`${where}: bo‘sh faktlar massivi`)
  facts.forEach((fact, i) => {
    if (!fact || typeof fact.uz !== 'string' || !fact.uz.trim()) fail(`${where}[${i}]: uz matni yo‘q`)
    if (fact?.tier !== 'exam' && fact?.tier !== 'extra') fail(`${where}[${i}]: tier exam yoki extra bo‘lishi kerak`)
    if (!Array.isArray(fact?.src) || !fact.src.length) fail(`${where}[${i}]: src majburiy`)
    fact?.src?.forEach((ref, j) => checkRef(ref, `${where}[${i}].src[${j}]`))
  })
}

for (const file of fs.existsSync(path.join(repo, 'content', 'eye')) ? fs.readdirSync(path.join(repo, 'content', 'eye')).filter(name => name.endsWith('.json')) : []) {
  const entries = readJson(path.join(repo, 'content', 'eye', file))
  if (!Array.isArray(entries)) { fail(`content/eye/${file}: massiv bo‘lishi kerak`); continue }
  entries.forEach((entry, index) => {
    const where = `content/eye/${file}[${index}]`
    if (!entry || typeof entry.id !== 'string' || !ids.has(entry.id)) fail(`${where}: registryda yo‘q id`)
    else seen.set(entry.id, (seen.get(entry.id) ?? 0) + 1)
    checkFacts(entry?.histology, `${where}.histology`)
    checkFacts(entry?.function, `${where}.function`)
    const level = levels.get(entry?.id)
    if (level !== 3 && (entry?.histology?.length ?? 0) < 3) fail(`${where}: L0–L2 uchun kamida 3 histology fakt kerak`)
    if (level === 3 && ((entry?.histology?.length ?? 0) + (entry?.function?.length ?? 0) < 2)) fail(`${where}: L3 uchun kamida 2 fakt kerak`)
    if (!entry?.stain || typeof entry.stain.he !== 'string' || !/^#[0-9a-f]{6}$/i.test(entry.stain.he) || typeof entry.stain.look_uz !== 'string' || !entry.stain.look_uz.trim()) fail(`${where}: stain.he (#RRGGBB) va stain.look_uz majburiy`)
    ;['clinical', 'development'].forEach(key => entry?.[key] && checkFacts(entry[key], `${where}.${key}`))
    entry?.numbers?.forEach((num, i) => { if (!num?.label?.uz || !num?.value || !Array.isArray(num?.src) || !num.src.length) fail(`${where}.numbers[${i}]: label, value, src majburiy`); num?.src?.forEach((ref, j) => checkRef(ref, `${where}.numbers[${i}].src[${j}]`)) })
    entry?.diff?.forEach((diff, i) => { if (!diff?.topic?.uz || !diff?.toxtayev?.text || !Number.isInteger(diff?.toxtayev?.page) || !diff?.international?.text || !Array.isArray(diff?.international?.src) || !diff?.note_uz || !['typo','terminology','number','outdated','emphasis'].includes(diff?.kind)) fail(`${where}.diff[${i}]: discrepancy sxemasi noto‘g‘ri`); diff?.international?.src?.forEach((ref, j) => checkRef(ref, `${where}.diff[${i}].international.src[${j}]`)) })
  })
}
for (const id of ids) { const count = seen.get(id) ?? 0; if (count !== 1) fail(`${id}: qamrov ${count}, aynan 1 bo‘lishi kerak`) }

const quizPath = path.join(repo, 'content', 'quiz.json')
const quiz = readJson(quizPath)
if (!Array.isArray(quiz) || quiz.length < 60) fail('content/quiz.json: kamida 60 savol kerak')
else quiz.forEach((item, i) => { const where = `content/quiz.json[${i}]`; if (!ids.has(item?.sid)) fail(`${where}: sid registryda yo‘q`); if (!['identify-3d','mcq','order-layers','he-slide'].includes(item?.type)) fail(`${where}: noto‘g‘ri type`); if (!item?.q?.uz || !item?.explain?.uz || !Array.isArray(item?.src) || !item.src.length) fail(`${where}: q, explain, src majburiy`); item?.src?.forEach((ref, j) => checkRef(ref, `${where}.src[${j}]`)) })
if (Array.isArray(quiz) && quiz.filter(item => item.type === 'he-slide').length < 10) fail('content/quiz.json: kamida 10 he-slide kerak')

const microPath = path.join(repo, 'content', 'micrographs.json')
if (fs.existsSync(microPath)) {
  const micro = readJson(microPath)
  if (!Array.isArray(micro)) fail('content/micrographs.json: massiv bo‘lishi kerak')
  else micro.forEach((item, i) => { const where = `content/micrographs.json[${i}]`; if (!['embed','link'].includes(item?.kind) || !Array.isArray(item?.sids) || !item.sids.length || item.sids.some(id => !ids.has(id))) fail(`${where}: kind yoki sids noto‘g‘ri`); if (item?.kind === 'embed') { if (!item.file || !fs.existsSync(path.join(repo, 'public', item.file))) fail(`${where}: embed fayli topilmadi`); if (!item.author || !item.license || /\bND\b/i.test(item.license)) fail(`${where}: embed uchun author, ND bo‘lmagan license kerak`) } })
}
if (errors.length) { console.error(`❌ ${errors.length} xato`); errors.forEach(error => console.error(`- ${error}`)); process.exitCode = 1 } else console.log(`✅ Kontent valid: ${ids.size}/${ids.size} id, ${quiz.length} savol`)
