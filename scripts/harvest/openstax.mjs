#!/usr/bin/env node
/**
 * Harvest eye histology figures from OpenStax Anatomy & Physiology 2e (open textbook, CC BY 4.0)
 * and Cell Image Library (CIL, public domain / CC BY biological micrographs).
 *
 * Crucial license check for OpenStax:
 *   Figures credited "© Regents of University of Michigan Medical School" inside OpenStax carry
 *   third-party copyright and are marked thirdPartyRestricted=true -> exported as kind='link',
 *   never embedded. Pure CC BY 4.0 figures are marked embed-eligible.
 *
 * Usage:
 *   OV_SCRATCH=/path/to/scratch node scripts/harvest/openstax.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getText, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'raw-openstax-cil.json');

const OPENSTAX_PAGES = [
  'https://openstax.org/books/anatomy-and-physiology-2e/pages/14-1-sensory-perception',
  'https://openstax.org/books/anatomy-and-physiology/pages/14-1-sensory-perception',
];

const CIL_SEARCH_TERMS = [
  'retina',
  'photoreceptor',
  'rod outer segment',
  'cone photoreceptor',
  'cornea',
  'retinal pigment epithelium',
  'Muller cell',
  'optic nerve',
  'crystalline lens',
];

function stripHtml(html = '') {
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&copy;/g, '©')
    .replace(/&#169;/g, '©')
    .replace(/\s+/g, ' ')
    .trim();
}

async function harvestOpenStax() {
  const results = [];
  for (const pageUrl of OPENSTAX_PAGES) {
    try {
      const html = await getText(pageUrl);
      const figRegex = /<figure\b[^>]*>([\s\S]*?)<\/figure>/gi;
      let m;
      while ((m = figRegex.exec(html)) !== null) {
        const block = m[1];
        const imgMatch = block.match(/<img\b[^>]*src="([^"]+)"[^>]*alt="([^"]*)"/i) || block.match(/<img\b[^>]*src="([^"]+)"/i);
        const capMatch = block.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
        if (!imgMatch) continue;
        let src = imgMatch[1];
        if (src.startsWith('/')) src = `https://openstax.org${src}`;
        const alt = stripHtml(imgMatch[2] || '');
        const caption = capMatch ? stripHtml(capMatch[1]) : '';
        const combined = `${alt} ${caption}`;
        if (!/eye|retina|cornea|lacrimal|iris|lens|fovea|rod|cone|palpebra|conjunctiv/i.test(combined)) continue;

        const umichCopyright = /Regents of University of Michigan|©\s*\d{4}/i.test(combined);
        results.push({
          source: 'openstax',
          pageUrl,
          imageUrl: src,
          title: caption.slice(0, 110) || alt.slice(0, 110) || 'OpenStax Eye Figure',
          caption,
          alt,
          license: umichCopyright ? 'Copyright University of Michigan (in OpenStax)' : 'CC BY 4.0',
          licenseUrl: umichCopyright ? pageUrl : 'https://creativecommons.org/licenses/by/4.0/',
          author: umichCopyright ? 'Regents of University of Michigan Medical School (via OpenStax)' : 'OpenStax Anatomy and Physiology 2e',
          thirdPartyRestricted: umichCopyright,
        });
      }
      if (results.length > 0) break;
    } catch (err) {
      console.warn(`OpenStax warning (${pageUrl}):`, err.message);
    }
  }
  return results;
}

async function harvestCellImageLibrary() {
  const items = new Map();
  for (const term of CIL_SEARCH_TERMS) {
    try {
      const url = `https://www.cellimagelibrary.org/images/AsyncImageList?simple_search=${encodeURIComponent(term)}&limit=20`;
      const text = await getText(url, { accept: 'application/json' });
      const ids = [...new Set([...text.matchAll(/CIL[_:]?(\d{4,6})/gi)].map((x) => x[1]))];
      for (const id of ids.slice(0, 12)) {
        if (items.has(id)) continue;
        try {
          const html = await getText(`https://www.cellimagelibrary.org/images/CIL_${id}`);
          const desc = stripHtml((html.match(/Description[\s\S]{0,400}?<dd[^>]*>([\s\S]*?)<\/dd>/i) || [])[1] || '');
          const lic = stripHtml((html.match(/Terms and Conditions[\s\S]{0,600}?<dd[^>]*>([\s\S]*?)<\/dd>/i) || html.match(/Creative Commons[^<]+|Public Domain/i) || [])[0] || '');
          const contrib = stripHtml((html.match(/Attribution[\s\S]{0,400}?<dd[^>]*>([\s\S]*?)<\/dd>/i) || [])[1] || '');
          if (!/retina|cornea|lens|eye|photoreceptor|rod|cone|pigment|optic|muller/i.test(`${desc} ${term}`)) continue;
          items.set(id, {
            source: 'cil',
            cilId: `CIL_${id}`,
            pageUrl: `https://www.cellimagelibrary.org/images/CIL_${id}`,
            imageUrl: `https://cildata.crbs.ucsd.edu/media/images/${id}/${id}.jpg`,
            title: `CIL_${id}: ${desc.slice(0, 90)}`,
            description: desc,
            author: contrib,
            licenseRaw: lic,
            matchedTerm: term,
          });
          await sleep(200);
        } catch {
          // ignore individual item failures
        }
      }
      await sleep(300);
    } catch {
      // ignore if CIL endpoint is unreachable
    }
  }
  return Array.from(items.values());
}

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  console.log('Harvesting OpenStax Anatomy & Physiology 2e eye figures...');
  const openstax = await harvestOpenStax();
  console.log(`Found ${openstax.length} OpenStax eye figures.`);

  console.log('Harvesting Cell Image Library (CIL) eye micrographs...');
  const cil = await harvestCellImageLibrary();
  console.log(`Found ${cil.length} CIL eye micrographs.`);

  const combined = { openstax, cil };
  await fs.writeFile(OUT_FILE, JSON.stringify(combined, null, 2));
  console.log(`Saved OpenStax + CIL candidates to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
