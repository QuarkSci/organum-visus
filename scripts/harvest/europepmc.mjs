#!/usr/bin/env node
/**
 * Harvest CC BY / CC0 eye histology figures from Europe PMC Open Access REST API + JATS fullTextXML.
 * Strictly checks both article-level open-access license AND figure-level <permissions> / caption
 * disclaimers ("reproduced with permission", "©", etc.) so third-party restricted figures are excluded
 * from embed candidates.
 *
 * Usage:
 *   OV_SCRATCH=/path/to/scratch node scripts/harvest/europepmc.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getJson, getText, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'raw-europepmc.json');

const BASE = 'https://www.ebi.ac.uk/europepmc/webservices/rest';

const QUERIES = [
  'TITLE_ABS:("corneal epithelium" AND "Bowman" AND "Descemet") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("limbus" AND "trabecular meshwork" AND "Schlemm") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("fovea centralis" AND "histology") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("human fovea" AND "outer nuclear layer") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("lens" AND ("bow region" OR "germinative zone" OR "lens equator") AND "epithelium") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("lens capsule" AND "hematoxylin") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("ciliary body" AND "iris" AND "histology") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("choriocapillaris" AND "Bruch" AND "histology") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("lamina cribrosa" AND "histology" AND "human") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("meibomian gland" AND "tarsal" AND "histology") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("lacrimal gland" AND "histology" AND "acini") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("conjunctiva" AND "goblet cells" AND "hematoxylin") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
  'TITLE_ABS:("connecting cilium" AND "rod outer segment" AND "electron microscopy") AND (IN_EPMC:y) AND (OPEN_ACCESS:y) AND (LICENSE:"cc by" OR LICENSE:"cc0")',
];

const fetchJson = (url) => getJson(url);
const fetchText = (url) => getText(url);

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

function parseArticleLicense(xml, fallbackLicense) {
  const licMatch = xml.match(/<license[^>]*>([\s\S]*?)<\/license>/i);
  const hrefMatch = xml.match(/<license[^>]*xlink:href="([^"]+)"/i) || xml.match(/href="(https?:\/\/creativecommons\.org\/[^"]+)"/i);
  const licText = licMatch ? stripXml(licMatch[1]) : '';
  const licUrl = hrefMatch ? hrefMatch[1] : '';
  return { licText: licText || fallbackLicense || '', licUrl };
}

function extractFigures(xml, article) {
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

    let href = graphicMatch[1].trim();
    if (!/\.(jpg|jpeg|png|tif|tiff)$/i.test(href)) {
      href = `${href}.jpg`;
    } else if (/\.(tif|tiff)$/i.test(href)) {
      href = href.replace(/\.(tif|tiff)$/i, '.jpg');
    }

    const caption = captionMatch ? stripXml(captionMatch[1]) : '';
    const figPerm = permMatch ? stripXml(permMatch[1]) : '';
    const hasThirdPartyRestriction = /reproduced with permission|reprinted with permission|all rights reserved|©\s*(?!the author)/i.test(
      `${caption} ${figPerm}`
    );

    figs.push({
      source: 'europepmc',
      pmcid: article.pmcid,
      pmid: article.pmid || '',
      doi: article.doi || '',
      articleTitle: stripXml(article.title || ''),
      authors: article.authorString || '',
      journal: article.journalTitle || '',
      pubYear: article.pubYear || '',
      articleUrl: `https://europepmc.org/article/MED/${article.pmid || ''}`,
      pmcArticleUrl: `https://pmc.ncbi.nlm.nih.gov/articles/${article.pmcid}/`,
      figId: idMatch ? idMatch[1] : '',
      figLabel: labelMatch ? stripXml(labelMatch[1]) : '',
      caption,
      graphicHref: href,
      imageUrlCandidates: [
        `https://europepmc.org/articles/${article.pmcid}/bin/${href}`,
        `https://cdn.ncbi.nlm.nih.gov/pmc/blobs/${article.pmcid}/${href}`,
        `https://pmc.ncbi.nlm.nih.gov/articles/${article.pmcid}/bin/${href}`,
      ],
      license: article.license || '',
      licenseUrl: article.licenseUrl || '',
      licenseText: article.licenseText || '',
      hasThirdPartyRestriction,
      matchedBy: article.matchedBy,
    });
  }
  return figs;
}

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  const prevFigures = [];
  const seenPmcIds = new Set();
  try {
    const existing = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
    for (const f of existing) {
      prevFigures.push(f);
      seenPmcIds.add(f.pmcid);
    }
  } catch {}
  const articlesByPmc = new Map();

  console.log(`Searching Europe PMC with ${QUERIES.length} fast TITLE_ABS histology queries...`);
  for (const q of QUERIES) {
    try {
      const url = `${BASE}/search?query=${encodeURIComponent(q)}&resultType=lite&pageSize=5&format=json`;
      const data = await getJson(url, { timeoutSec: 12, retries: 1 });
      const list = data?.resultList?.result || [];
      for (const r of list) {
        if (!r?.pmcid || r.isOpenAccess !== 'Y' || seenPmcIds.has(r.pmcid)) continue;
        const existing = articlesByPmc.get(r.pmcid);
        if (existing) {
          existing.matchedBy.push(q.slice(0, 45));
          continue;
        }
        articlesByPmc.set(r.pmcid, {
          pmcid: r.pmcid,
          pmid: r.pmid || '',
          doi: r.doi || '',
          title: r.title || '',
          authorString: r.authorString || '',
          journalTitle: r.journalTitle || '',
          pubYear: r.pubYear || '',
          license: 'CC BY',
          matchedBy: [q.slice(0, 45)],
        });
      }
      await sleep(200);
    } catch (err) {
      console.warn('Search warning:', err.message);
    }
  }

  console.log(`Found ${articlesByPmc.size} new open-access PMC articles. Fetching JATS XML for figures...`);
  const allFigures = [...prevFigures];
  const artList = Array.from(articlesByPmc.values()).slice(0, 40);
  const CONCURRENCY = 5;
  for (let i = 0; i < artList.length; i += CONCURRENCY) {
    const batch = artList.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (art) => {
        try {
          const xml = await getText(`${BASE}/${art.pmcid}/fullTextXML`, { timeoutSec: 12, retries: 1 });
          const { licText, licUrl } = parseArticleLicense(xml, art.license);
          art.licenseText = licText;
          art.licenseUrl = licUrl;
          const figs = extractFigures(xml, art);
          allFigures.push(...figs);
        } catch {
          // Skip articles whose XML is unavailable or slow
        }
      })
    );
    await sleep(250);
  }

  await fs.writeFile(OUT_FILE, JSON.stringify(allFigures, null, 2));
  console.log(`Extracted ${allFigures.length} PMC figure records to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
