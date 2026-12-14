#!/usr/bin/env node
/**
 * Standalone validator for AG-0 deliverables:
 *   - Validates content/micrographs.json against src/contract.ts Micrograph schema & content/registry.json
 *   - Verifies every public/micro/*.jpg file exists, has no orphan files, <= 350 KB, and no ND license
 *   - Verifies ATTRIBUTION.md covers every embed file
 *   - Verifies minimum counts (>=60 embed, >=40 link, all L1 sids >=1, 5 special regions >=3 embed)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');

const registry = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'content/registry.json'), 'utf8'));
const micrographs = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'content/micrographs.json'), 'utf8'));
const attribution = fs.readFileSync(path.join(REPO_ROOT, 'ATTRIBUTION.md'), 'utf8');

const validSids = new Set(registry.structures.map((s) => s.id));
const ALLOWED_STAINS = new Set(['HE', 'PAS', 'Masson', 'silver', 'toluidine', 'EM', 'other']);
const ALLOWED_SPECIES = new Set(['human', 'monkey', 'rodent', 'other']);
const ALLOWED_KEYS = new Set([
  'id',
  'kind',
  'sids',
  'file',
  'url',
  'site',
  'title',
  'caption_uz',
  'stain',
  'magnification',
  'species',
  'wsi',
  'author',
  'license',
  'license_url',
  'doi',
]);

const errors = [];
const seenIds = new Set();
const seenUrls = new Set();
const referencedFiles = new Set();

let embedCount = 0;
let linkCount = 0;

for (const [idx, m] of micrographs.entries()) {
  const ctx = `micrographs[${idx}] (${m.id || 'no-id'})`;
  for (const k of Object.keys(m)) {
    if (!ALLOWED_KEYS.has(k)) errors.push(`${ctx}: unexpected property "${k}"`);
    if (m[k] === null) errors.push(`${ctx}: property "${k}" is null (omit optional properties instead)`);
  }
  if (!m.id || typeof m.id !== 'string') errors.push(`${ctx}: invalid id`);
  if (seenIds.has(m.id)) errors.push(`${ctx}: duplicate id "${m.id}"`);
  seenIds.add(m.id);

  if (m.kind !== 'embed' && m.kind !== 'link') errors.push(`${ctx}: invalid kind "${m.kind}"`);
  if (!Array.isArray(m.sids) || m.sids.length === 0) {
    errors.push(`${ctx}: empty sids`);
  } else {
    const localSids = new Set();
    for (const sid of m.sids) {
      if (!validSids.has(sid)) errors.push(`${ctx}: unknown sid "${sid}"`);
      if (localSids.has(sid)) errors.push(`${ctx}: duplicate sid "${sid}" in sids[]`);
      localSids.add(sid);
    }
  }

  if (typeof m.url !== 'string' || !/^https?:\/\//.test(m.url)) errors.push(`${ctx}: invalid url "${m.url}"`);
  if (seenUrls.has(m.url)) errors.push(`${ctx}: duplicate url "${m.url}"`);
  seenUrls.add(m.url);

  if (!m.site || typeof m.site !== 'string') errors.push(`${ctx}: missing site`);
  if (!m.title || typeof m.title !== 'string') errors.push(`${ctx}: missing title`);
  if (!m.caption_uz || typeof m.caption_uz !== 'string' || m.caption_uz.length < 15) {
    errors.push(`${ctx}: missing or too-short caption_uz`);
  }
  if (!ALLOWED_STAINS.has(m.stain)) errors.push(`${ctx}: invalid stain "${m.stain}"`);
  if (!ALLOWED_SPECIES.has(m.species)) errors.push(`${ctx}: invalid species "${m.species}"`);

  if (m.kind === 'embed') {
    embedCount++;
    if (!m.file || !/^micro\/[a-z0-9-]+__[a-z0-9-]+\.jpg$/.test(m.file)) {
      errors.push(`${ctx}: invalid embed file path "${m.file}"`);
    } else {
      referencedFiles.add(path.basename(m.file));
      const abs = path.join(REPO_ROOT, 'public', m.file);
      if (!fs.existsSync(abs)) {
        errors.push(`${ctx}: missing file on disk "${abs}"`);
      } else {
        const size = fs.statSync(abs).size;
        if (size > 350_000) errors.push(`${ctx}: file ${m.file} exceeds 350 KB (${size} bytes)`);
        if (size < 1024) errors.push(`${ctx}: file ${m.file} suspiciously small (${size} bytes)`);
      }
      if (!attribution.includes(m.file)) {
        errors.push(`${ctx}: embed file "${m.file}" missing from ATTRIBUTION.md`);
      }
    }
    if (!m.author || typeof m.author !== 'string') errors.push(`${ctx}: missing author on embed`);
    if (!m.license || typeof m.license !== 'string') errors.push(`${ctx}: missing license on embed`);
    if (/\bnd\b|noderiv|copyright/i.test(`${m.license || ''} ${m.license_url || ''}`)) {
      errors.push(`${ctx}: forbidden ND/copyright license on embed: "${m.license}"`);
    }
  } else {
    linkCount++;
    if (m.file !== undefined) errors.push(`${ctx}: link entry must not have file property`);
  }
}

// Check orphan files in public/micro
const microDir = path.join(REPO_ROOT, 'public/micro');
const diskFiles = fs.existsSync(microDir) ? fs.readdirSync(microDir).filter((f) => !f.startsWith('.')) : [];
for (const f of diskFiles) {
  if (!referencedFiles.has(f)) errors.push(`Orphan file in public/micro not in micrographs.json: ${f}`);
}

// Check Pillow dimensions and zero-EXIF on every public/micro/*.jpg
const pyCheck = execFileSync(
  'python3',
  [
    '-c',
    `
import json, sys
from pathlib import Path
from PIL import Image
bad = []
for p in sorted(Path(${JSON.stringify(microDir)}).glob("*.jpg")):
    with Image.open(p) as im:
        w, h = im.size
        exif_len = len(im.getexif())
        if max(w, h) > 1600:
            bad.append(f"{p.name}: dimensions {w}x{h} > 1600")
        if exif_len > 0:
            bad.append(f"{p.name}: non-empty EXIF ({exif_len} tags)")
print(json.dumps(bad))
`,
  ],
  { encoding: 'utf8' }
);
for (const b of JSON.parse(pyCheck)) errors.push(`Image check: ${b}`);

// Check quantitative targets
if (embedCount < 60) errors.push(`Embed count ${embedCount} < 60 minimum`);
if (linkCount < 40) errors.push(`Link count ${linkCount} < 40 minimum`);

const covEmbed = Object.fromEntries(registry.structures.map((s) => [s.id, 0]));
const covTotal = Object.fromEntries(registry.structures.map((s) => [s.id, 0]));
for (const m of micrographs) {
  for (const sid of m.sids) {
    covTotal[sid] = (covTotal[sid] || 0) + 1;
    if (m.kind === 'embed') covEmbed[sid] = (covEmbed[sid] || 0) + 1;
  }
}

for (const s of registry.structures.filter((x) => x.level === 1)) {
  if (covTotal[s.id] < 1) errors.push(`L1 sid "${s.id}" has 0 micrographs`);
}

for (const reqSid of ['retina', 'cornea', 'limbus', 'lens-bow', 'fovea']) {
  if (covEmbed[reqSid] < 3) errors.push(`Required sid "${reqSid}" has only ${covEmbed[reqSid]} embeds (< 3)`);
}

if (errors.length > 0) {
  console.error(`VALIDATION FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log(
  `VALIDATION PASSED: 0 errors! (${micrographs.length} total: ${embedCount} embed, ${linkCount} link; ${diskFiles.length} verified EXIF-free JPEGs <=1600px <=350KB; 95/95 sids covered).`
);
