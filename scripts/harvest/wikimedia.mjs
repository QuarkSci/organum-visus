#!/usr/bin/env node
/**
 * Harvest eye histology micrographs from Wikimedia Commons API.
 * Queries both categories (including 1-level subcategories) and File-namespace searches,
 * extracting extmetadata license, author, description, dimensions, and URLs.
 *
 * Usage:
 *   OV_SCRATCH=/path/to/scratch node scripts/harvest/wikimedia.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getJson, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'raw-wikimedia.json');

const API = 'https://commons.wikimedia.org/w/api.php';

const CATEGORIES = [
  'Category:Histology_of_the_eye',
  'Category:Microscopic_images_of_the_eye',
  'Category:Retina_histology',
  'Category:Histology_of_retina',
  'Category:Histology_of_cornea',
  'Category:Histopathology_of_the_eye',
  'Category:Histopathology_of_the_cornea',
  'Category:Histopathology_of_the_conjunctiva',
  'Category:Photoreceptor_cells',
  'Category:Retinal_pigment_epithelium',
  'Category:Lacrimal_gland',
  'Category:Meibomian_gland',
];

const SEARCH_QUERIES = [
  'incategory:"Histology of the eye"',
  'incategory:"Microscopic images of the eye"',
  '"Berkshire Community College" eye',
  '"Berkshire Community College" retina',
  '"Berkshire Community College" cornea',
  '"Berkshire Community College" lens',
  '"Yale Rosen" cornea',
  '"Yale Rosen" retina',
  '"Yale Rosen" lens',
  '"Yale Rosen" ciliary',
  '"Yale Rosen" iris',
  '"Yale Rosen" limbus',
  '"Yale Rosen" trabecular',
  '"Yale Rosen" Schlemm',
  '"Yale Rosen" fovea',
  '"Yale Rosen" optic nerve',
  '"Yale Rosen" choroid',
  '"Yale Rosen" eyelid',
  '"Yale Rosen" conjunctiva',
  '"Yale Rosen" lacrimal',
  'micrograph cornea H&E',
  'micrograph corneal limbus',
  'micrograph retina H&E',
  'micrograph fovea',
  'micrograph macula',
  'micrograph lens epithelium',
  'micrograph lens fibers',
  'micrograph lens capsule',
  'lens bow histology',
  'lens equator histology',
  'trabecular meshwork micrograph',
  'canal of Schlemm micrograph',
  'iridocorneal angle micrograph',
  'ciliary body micrograph',
  'ciliary processes histology',
  'iris histology H&E',
  'choroid Bruch membrane micrograph',
  'choriocapillaris micrograph',
  'ora serrata micrograph',
  'optic disc histology',
  'lamina cribrosa micrograph',
  'optic nerve histology H&E',
  'photoreceptor transmission electron micrograph',
  'rod outer segment electron micrograph',
  'cone photoreceptor electron micrograph',
  'connecting cilium photoreceptor',
  'eyelid histology H&E',
  'Meibomian gland histology',
  'lacrimal gland histology H&E',
  'lacrimal sac histology',
  'nasolacrimal duct histology',
  'conjunctiva goblet cells histology',
  'human embryo eye histology',
  'optic cup lens vesicle histology',
  'hyaloid artery histology',
];

async function apiGet(params) {
  const url = new URL(API);
  url.searchParams.set('format', 'json');
  url.searchParams.set('origin', '*');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  return getJson(url);
}

function stripHtml(html = '') {
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function parsePages(data, sourceTag, itemsByTitle) {
  const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
  for (const p of pages) {
    if (!p?.title?.startsWith('File:')) continue;
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    const mime = ii.mime || '';
    if (!mime.startsWith('image/')) continue;
    if (mime === 'image/svg+xml' || mime === 'image/gif') continue; // skip vector diagrams and animations

    const ext = ii.extmetadata || {};
    const existing = itemsByTitle.get(p.title);
    if (existing) {
      if (!existing.matchedBy.includes(sourceTag)) existing.matchedBy.push(sourceTag);
      continue;
    }

    itemsByTitle.set(p.title, {
      source: 'wikimedia',
      pageid: p.pageid,
      title: p.title,
      pageUrl: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
      originalUrl: ii.url,
      thumbUrl: ii.thumburl || ii.url,
      thumbWidth: ii.thumbwidth || ii.width,
      thumbHeight: ii.thumbheight || ii.height,
      width: ii.width,
      height: ii.height,
      size: ii.size,
      mime,
      licenseShort: stripHtml(ext.LicenseShortName?.value),
      licenseUrl: stripHtml(ext.LicenseUrl?.value),
      usageTerms: stripHtml(ext.UsageTerms?.value),
      copyrighted: stripHtml(ext.Copyrighted?.value),
      restrictions: stripHtml(ext.Restrictions?.value),
      nonFree: stripHtml(ext.NonFree?.value),
      artist: stripHtml(ext.Artist?.value),
      credit: stripHtml(ext.Credit?.value),
      attribution: stripHtml(ext.Attribution?.value),
      description: stripHtml(ext.ImageDescription?.value),
      categories: stripHtml(ext.Categories?.value),
      matchedBy: [sourceTag],
    });
  }
}

async function fetchSubcategories(cat) {
  const data = await apiGet({
    action: 'query',
    list: 'categorymembers',
    cmtitle: cat,
    cmtype: 'subcat',
    cmlimit: 50,
  });
  return (data?.query?.categorymembers || []).map((c) => c.title);
}

async function harvestCategory(cat, itemsByTitle) {
  let gcmcontinue;
  let pagesFetched = 0;
  do {
    const params = {
      action: 'query',
      generator: 'categorymembers',
      gcmtitle: cat,
      gcmtype: 'file',
      gcmlimit: 50,
      prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata',
      iiurlwidth: 1600,
    };
    if (gcmcontinue) params.gcmcontinue = gcmcontinue;
    const data = await apiGet(params);
    parsePages(data, `cat:${cat}`, itemsByTitle);
    gcmcontinue = data?.continue?.gcmcontinue;
    pagesFetched++;
    await sleep(180);
  } while (gcmcontinue && pagesFetched < 4);
}

async function harvestSearch(query, itemsByTitle) {
  const data = await apiGet({
    action: 'query',
    generator: 'search',
    gsrsearch: query,
    gsrnamespace: 6,
    gsrlimit: 40,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: 1600,
  });
  parsePages(data, `q:${query}`, itemsByTitle);
  await sleep(180);
}

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  const itemsByTitle = new Map();
  try {
    const prev = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
    for (const item of prev) itemsByTitle.set(item.title, item);
  } catch {}

  const allCats = new Set(CATEGORIES);
  for (const cat of [
    'Category:Histology_of_the_eye',
    'Category:Microscopic_images_of_the_eye',
    'Category:Histopathology_of_the_eye',
  ]) {
    try {
      const subs = await fetchSubcategories(cat);
      for (const s of subs) allCats.add(s);
      await sleep(150);
    } catch (err) {
      console.warn(`Subcat warning for ${cat}:`, err.message);
    }
  }

  console.log(`Harvesting ${allCats.size} Wikimedia categories...`);
  for (const cat of allCats) {
    try {
      await harvestCategory(cat, itemsByTitle);
    } catch (err) {
      console.warn(`Category warning (${cat}):`, err.message);
    }
  }

  console.log(`Running ${SEARCH_QUERIES.length} Wikimedia file searches...`);
  for (const q of SEARCH_QUERIES) {
    try {
      await harvestSearch(q, itemsByTitle);
    } catch (err) {
      console.warn(`Search warning (${q}):`, err.message);
    }
  }

  const results = Array.from(itemsByTitle.values());
  await fs.writeFile(OUT_FILE, JSON.stringify(results, null, 2));
  console.log(`Saved ${results.length} unique Wikimedia Commons candidate files to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
