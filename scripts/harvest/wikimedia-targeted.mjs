#!/usr/bin/env node
/**
 * Targeted Wikimedia Commons harvest for Berkshire Community College Bioscience Image Library,
 * David G. Cogan Ophthalmic Pathology Collection (NEI/NIH Public Domain), and specific ocular
 * histology structures (fovea, lens bow/equator, limbus/trabecular/Schlemm, cornea, uvea, adnexa).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getJson, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'raw-wikimedia.json');
const API = 'https://commons.wikimedia.org/w/api.php';

const SEARCHES = [
  'Bioscience Image Library Mammalian Eye',
  'Bioscience Image Library Eye',
  'Bioscience Image Library Retina',
  'Bioscience Image Library Cornea',
  'Bioscience Image Library Lens',
  'David G Cogan cornea',
  'David G Cogan retina',
  'David G Cogan iris',
  'David G Cogan ciliary',
  'David G Cogan lens',
  'David G Cogan trabecular',
  'David G Cogan Schlemm',
  'David G Cogan fovea',
  'David G Cogan macula',
  'David G Cogan optic',
  'David G Cogan choroid',
  'David G Cogan eyelid',
  'David G Cogan conjunctiva',
  'David G Cogan lacrimal',
  'histology fovea centralis',
  'histology macula lutea',
  'histology lens equator',
  'histology lens capsule',
  'histology lens epithelium',
  'histology ciliary processes',
  'histology ciliary muscle',
  'histology iris sphincter',
  'histology trabecular meshwork',
  'histology Schlemm canal',
  'histology corneal limbus',
  'histology Bowman membrane',
  'histology Descemet membrane',
  'histology Bruch membrane',
  'histology choriocapillaris',
  'histology ora serrata',
  'histology lamina cribrosa',
  'histology Meibomian gland',
  'histology gland of Moll',
  'histology gland of Zeis',
  'histology tarsal plate',
  'histology lacrimal gland',
  'histology conjunctiva goblet',
];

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

async function apiGet(params) {
  const url = new URL(API);
  url.searchParams.set('format', 'json');
  url.searchParams.set('origin', '*');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  return getJson(url);
}

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  const itemsByTitle = new Map();
  try {
    const prev = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
    for (const item of prev) itemsByTitle.set(item.title, item);
  } catch {}
  const before = itemsByTitle.size;

  for (const cat of ['Category:Histology_of_the_human_eye', 'Category:Histology_of_the_cornea', 'Category:Histopathology_of_the_cornea']) {
    try {
      const subs = await apiGet({ action: 'query', list: 'categorymembers', cmtitle: cat, cmtype: 'subcat', cmlimit: 50 });
      const catsToRead = [cat, ...(subs?.query?.categorymembers || []).map((c) => c.title)];
      for (const c of catsToRead) {
        const data = await apiGet({
          action: 'query',
          generator: 'categorymembers',
          gcmtitle: c,
          gcmtype: 'file',
          gcmlimit: 50,
          prop: 'imageinfo',
          iiprop: 'url|size|mime|extmetadata',
          iiurlwidth: 1600,
        });
        const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
        for (const p of pages) {
          if (!p?.title?.startsWith('File:')) continue;
          const ii = p.imageinfo?.[0];
          if (!ii) continue;
          const mime = ii.mime || '';
          if (!mime.startsWith('image/') || mime === 'image/svg+xml' || mime === 'image/gif') continue;
          if (itemsByTitle.has(p.title)) continue;
          const ext = ii.extmetadata || {};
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
            matchedBy: [`cat:${c}`],
          });
        }
        await sleep(120);
      }
    } catch {}
  }

  for (const q of SEARCHES) {
    try {
      const data = await apiGet({
        action: 'query',
        generator: 'search',
        gsrsearch: q,
        gsrnamespace: 6,
        gsrlimit: 30,
        prop: 'imageinfo',
        iiprop: 'url|size|mime|extmetadata',
        iiurlwidth: 1600,
      });
      const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
      for (const p of pages) {
        if (!p?.title?.startsWith('File:')) continue;
        const ii = p.imageinfo?.[0];
        if (!ii) continue;
        const mime = ii.mime || '';
        if (!mime.startsWith('image/') || mime === 'image/svg+xml' || mime === 'image/gif') continue;
        if (itemsByTitle.has(p.title)) {
          const ex = itemsByTitle.get(p.title);
          if (!ex.matchedBy.includes(`q2:${q}`)) ex.matchedBy.push(`q2:${q}`);
          continue;
        }
        const ext = ii.extmetadata || {};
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
          matchedBy: [`q2:${q}`],
        });
      }
      await sleep(140);
    } catch (err) {
      console.warn(`Search warning (${q}):`, err.message);
    }
  }

  const results = Array.from(itemsByTitle.values());
  await fs.writeFile(OUT_FILE, JSON.stringify(results, null, 2));
  console.log(`Wikimedia expanded from ${before} to ${results.length} unique files (+${results.length - before}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
