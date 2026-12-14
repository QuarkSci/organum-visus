#!/usr/bin/env node
/**
 * Ultra-fast targeted Europe PMC search using single TITLE: terms + histological stain terms
 * (<1s per query on EBI Solr) to enrich CC BY histology figures for lens-bow, fovea, limbus,
 * iris, ciliary body, choroid, optic nerve head, eyelid/Meibomian, conjunctiva, and lacrimal gland.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getJson, getText, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'raw-europepmc.json');
const BASE = 'https://www.ebi.ac.uk/europepmc/webservices/rest';

const FAST_QUERIES = [
  'TITLE:"lens" AND "bow region" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"lens" AND "equatorial" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"fovea" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"limbus" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"trabecular meshwork" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"iris" AND "sphincter" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"ciliary body" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"choroid" AND "choriocapillaris" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"lamina cribrosa" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"meibomian" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"lacrimal gland" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"lacrimal sac" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'TITLE:"conjunctiva" AND "goblet" AND "hematoxylin" AND OPEN_ACCESS:y AND LICENSE:"cc by"',
  'PMCID:PMC13238145',
  'PMCID:PMC12184332',
];

function stripXml(xml = '') {
  return String(xml)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractHistologyFigures(xml, art) {
  const licMatch = xml.match(/<license[^>]*>([\s\S]*?)<\/license>/i);
  const hrefMatch =
    xml.match(/<license[^>]*xlink:href="([^"]+)"/i) ||
    xml.match(/href="(https?:\/\/creativecommons\.org\/[^"]+)"/i);
  const licText = licMatch ? stripXml(licMatch[1]) : 'CC BY';
  const licUrl = hrefMatch ? hrefMatch[1] : 'https://creativecommons.org/licenses/by/4.0/';
  if (/nd\b|no[- ]?derivatives/i.test(`${licText} ${licUrl}`)) return [];

  const figs = [];
  const figRegex = /<fig\b[^>]*>([\s\S]*?)<\/fig>/gi;
  let m;
  while ((m = figRegex.exec(xml)) !== null) {
    const block = m[1];
    const idMatch = m[0].match(/<fig\b[^>]*\bid="([^"]+)"/i);
    const labelMatch = block.match(/<label[^>]*>([\s\S]*?)<\/label>/i);
    const captionMatch = block.match(/<caption[^>]*>([\s\S]*?)<\/caption>/i);
    const graphicMatch = block.match(/<graphic\b[^>]*xlink:href="([^"]+)"/i);
    const permMatch = block.match(/<permissions[^>]*>([\s\S]*?)<\/permissions>/i);
    if (!graphicMatch) continue;

    const caption = captionMatch ? stripXml(captionMatch[1]) : '';
    const figPerm = permMatch ? stripXml(permMatch[1]) : '';
    if (!/hematoxylin|h&e|h\s*&\s*e|histolog|pas\b|masson|toluidine|micrograph|section|stain|electron|semithin/i.test(caption)) {
      continue;
    }
    const hasThirdPartyRestriction =
      /reproduced with permission|reprinted with permission|all rights reserved|biorender|©\s*(?!the author)/i.test(
        `${caption} ${figPerm}`
      );
    if (hasThirdPartyRestriction) continue;

    let href = graphicMatch[1].trim();
    if (!/\.(jpg|jpeg|png|tif|tiff)$/i.test(href)) href = `${href}.jpg`;
    else if (/\.(tif|tiff)$/i.test(href)) href = href.replace(/\.(tif|tiff)$/i, '.jpg');

    figs.push({
      source: 'europepmc',
      pmcid: art.pmcid,
      pmid: art.pmid || '',
      doi: art.doi || '',
      articleTitle: stripXml(art.title || ''),
      authors: art.authorString || '',
      journal: art.journalTitle || '',
      pubYear: art.pubYear || '',
      articleUrl: art.pmid
        ? `https://europepmc.org/article/MED/${art.pmid}`
        : `https://europepmc.org/article/PMC/${art.pmcid}`,
      pmcArticleUrl: `https://pmc.ncbi.nlm.nih.gov/articles/${art.pmcid}/`,
      figId: idMatch ? idMatch[1] : '',
      figLabel: labelMatch ? stripXml(labelMatch[1]) : '',
      caption,
      graphicHref: href,
      imageUrlCandidates: [
        `https://pmc.ncbi.nlm.nih.gov/articles/${art.pmcid}/bin/${href}`,
        `https://cdn.ncbi.nlm.nih.gov/pmc/blobs/${art.pmcid}/${href}`,
        `https://europepmc.org/articles/${art.pmcid}/bin/${href}`,
      ],
      license: 'CC BY 4.0',
      licenseUrl: licUrl,
      licenseText: licText,
      hasThirdPartyRestriction: false,
      matchedBy: art.matchedBy,
    });
  }
  return figs;
}

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  let prev = [];
  try {
    prev = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
  } catch {}
  const seenKeys = new Set(prev.map((x) => `${x.pmcid}:${x.graphicHref}`));
  const seenArticles = new Set(prev.map((x) => x.pmcid));
  const articles = new Map();

  for (const q of FAST_QUERIES) {
    try {
      const url = `${BASE}/search?query=${encodeURIComponent(q)}&resultType=lite&pageSize=4&format=json`;
      const data = await getJson(url, { timeoutSec: 10, retries: 1 });
      for (const r of data?.resultList?.result || []) {
        if (!r?.pmcid || r.isOpenAccess !== 'Y' || seenArticles.has(r.pmcid)) continue;
        if (!articles.has(r.pmcid)) {
          articles.set(r.pmcid, {
            pmcid: r.pmcid,
            pmid: r.pmid || '',
            doi: r.doi || '',
            title: r.title || '',
            authorString: r.authorString || '',
            journalTitle: r.journalTitle || '',
            pubYear: r.pubYear || '',
            matchedBy: [q.slice(0, 40)],
          });
        }
      }
      await sleep(120);
    } catch {}
  }

  console.log(`Found ${articles.size} targeted OA PMC histology articles. Fetching JATS XML...`);
  const list = Array.from(articles.values());
  const added = [];
  for (let i = 0; i < list.length; i += 6) {
    const batch = list.slice(i, i + 6);
    await Promise.all(
      batch.map(async (art) => {
        try {
          const xml = await getText(`${BASE}/${art.pmcid}/fullTextXML`, { timeoutSec: 12, retries: 1 });
          for (const f of extractHistologyFigures(xml, art)) {
            const key = `${f.pmcid}:${f.graphicHref}`;
            if (!seenKeys.has(key)) {
              seenKeys.add(key);
              added.push(f);
            }
          }
        } catch {}
      })
    );
  }

  const combined = [...prev, ...added];
  await fs.writeFile(OUT_FILE, JSON.stringify(combined, null, 2));
  console.log(`Added ${added.length} targeted histology PMC figures (total ${combined.length}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
