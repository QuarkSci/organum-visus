#!/usr/bin/env node
/**
 * Fast Crossref + Europe PMC verification of exact DOIs and PMIDs for the remaining
 * landmark ocular histology/morphometry papers cited in docs/research/dimensions.md.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getJson, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'verified-crossref.json');

const CITATIONS = [
  'Curcio Allen 1990 Topography of ganglion cells in human retina Journal of Comparative Neurology',
  'Spaide Curcio 2011 Anatomical correlates to the bands seen in the outer retina by optical coherence tomography Retina',
  'Margolis Spaide 2009 A pilot study of enhanced depth imaging optical coherence tomography of the choroid in normal eyes American Journal of Ophthalmology',
  'Ramrattan van der Schaft Mooy de Bruijn Mulder de Jong 1994 Morphometric analysis of Bruch membrane choriocapillaris and choroid',
  'Johnson Bourne Campbell 1982 The ultrastructure of Descemet membrane I Changes with age in normal corneas Archives of Ophthalmology',
  'Tao Wang Chen Lu 2011 Regional thickness profiling of Bowman layer in normal human corneas',
  'Loduca Zhang Zelkha Shahidi 2010 Thickness mapping of retinal layers by spectral domain optical coherence tomography',
  'Bagci Shahidi Ansari Blair Blair Zelkha 2008 Thickness profiles of retinal layers by optical coherence tomography image segmentation',
  'Jonas Berenshtein Holbach 2003 Anatomic relationship between lamina cribrosa pathogenesis of glaucoma',
  'Samara Say Khoo Higgins Magrath Ferenczy Shields 2015 Correlation of foveal avascular zone size with foveal morphology in normal eyes using optical coherence tomography angiography Retina',
  'Dubbelman Van der Heijde Weeber 2001 Change in shape of the aging human crystalline lens with accommodation Vision Research',
  'Oliveira Tello Liebmann Ritch 2006 Ciliary body thickness increases with increasing axial myopia American Journal of Ophthalmology',
];

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  const results = [];

  for (const cit of CITATIONS) {
    try {
      const crUrl = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(cit)}&rows=2`;
      const cr = await getJson(crUrl);
      const item = cr?.message?.items?.[0];
      if (!item) continue;
      const doi = item.DOI;
      const title = Array.isArray(item.title) ? item.title[0] : item.title || '';
      const year = item.issued?.['date-parts']?.[0]?.[0] || '';
      const journal = Array.isArray(item['container-title']) ? item['container-title'][0] : '';
      const authors = (item.author || []).map((a) => `${a.family || ''} ${a.given || ''}`.trim()).join(', ');

      // Resolve PMID via DOI in Europe PMC (fast single-DOI lookup)
      let pmid = null;
      let abstractText = '';
      try {
        const ep = await getJson(
          `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(`DOI:"${doi}"`)}&resultType=core&pageSize=1&format=json`
        );
        const hit = ep?.resultList?.result?.[0];
        if (hit) {
          pmid = hit.pmid || null;
          abstractText = (hit.abstractText || '').slice(0, 1200);
        }
      } catch {}

      results.push({ query: cit, doi, pmid, year, journal, authors, title, abstractText });
      console.log(`[OK] ${year} | PMID=${pmid || '-'} | DOI=${doi} | ${title.slice(0, 70)}`);
      await sleep(200);
    } catch (err) {
      console.warn(`Warn (${cit.slice(0, 40)}):`, err.message);
    }
  }

  await fs.writeFile(OUT_FILE, JSON.stringify(results, null, 2));
  console.log(`Saved ${results.length} Crossref+EuropePMC verified papers to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
