#!/usr/bin/env node
/**
 * Query Europe PMC and Crossref APIs to verify exact PMIDs, DOIs, titles, authors, journals,
 * years, and abstracts for landmark quantitative ocular morphometry & histology studies
 * used in docs/research/dimensions.md.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getJson, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'verified-literature.json');

const QUERIES = [
  { topic: 'photoreceptor_topography', q: 'AUTH:"Curcio CA" AND TITLE:"Human photoreceptor topography"' },
  { topic: 'ganglion_topography', q: 'EXT_ID:2266146 AND SRC:MED' },
  { topic: 'outer_retina_oct_histology', q: 'AUTH:"Spaide RF" AND AUTH:"Curcio CA" AND "Retina"' },
  { topic: 'retinal_layer_thickness_oct', q: 'TITLE:"thickness of macular retinal layers" OR (TITLE:"macular retinal layer thickness" AND "normal")' },
  { topic: 'cornea_bowman_stroma', q: 'AUTH:"Tao A" AND TITLE:"Bowman" OR (AUTH:"Germundsson" AND TITLE:"Bowman")' },
  { topic: 'descemet_johnson', q: 'AUTH:"Johnson DH" AND "Descemet"' },
  { topic: 'schlemm_canal_dimensions', q: 'AUTH:"Kagemann L" AND "Schlemm"' },
  { topic: 'choroid_margolis_spaide', q: 'AUTH:"Margolis R" AND AUTH:"Spaide RF"' },
  { topic: 'choriocapillaris_ramrattan', q: 'AUTH:"Ramrattan RS" AND "Bruch"' },
  { topic: 'eyeball_diameters_bekerman', q: 'AUTH:"Bekerman I" AND TITLE:"Variations in eyeball diameters"' },
  { topic: 'lens_growth_augusteyn', q: 'AUTH:"Augusteyn RC" AND TITLE:"Growth of the human eye lens"' },
  { topic: 'lens_capsule_barraquer', q: 'AUTH:"Barraquer RI" AND TITLE:"Human lens capsule thickness"' },
  { topic: 'lens_capsule_krag', q: 'AUTH:"Krag S" AND TITLE:"Mechanical properties of the human lens capsule"' },
  { topic: 'optic_disc_jonas', q: 'AUTH:"Jonas JB" AND TITLE:"Optic disc, cup and neuroretinal rim"' },
  { topic: 'lamina_cribrosa_jonas', q: 'AUTH:"Jonas JB" AND TITLE:"Human optic nerve head morphology" OR (AUTH:"Jonas JB" AND TITLE:"lamina cribrosa" AND "thickness")' },
  { topic: 'iris_ciliary_dimensions', q: 'TITLE:"ciliary body" AND "thickness" AND "ultrasound biomicroscopy" AND "normal"' },
  { topic: 'tarsal_plate_dimensions', q: 'TITLE:"tarsal plate" AND ("thickness" OR "height") AND "human" AND "eyelid"' },
];

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  const out = {};
  try {
    Object.assign(out, JSON.parse(await fs.readFile(OUT_FILE, 'utf8')));
  } catch {}

  for (const item of QUERIES) {
    try {
      const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(item.q)}&resultType=core&pageSize=5&format=json`;
      const data = await getJson(url);
      const hits = (data?.resultList?.result || []).map((r) => ({
        pmid: r.pmid || null,
        pmcid: r.pmcid || null,
        doi: r.doi || null,
        title: r.title || '',
        authorString: r.authorString || '',
        journal: r.journalInfo?.journal?.title || '',
        pubYear: r.pubYear || '',
        pageInfo: r.pageInfo || '',
        journalVolume: r.journalInfo?.volume || '',
        abstractText: (r.abstractText || '').slice(0, 1200),
      }));
      out[item.topic] = hits;
      console.log(`${item.topic}: ${hits.length} hits (top PMID=${hits[0]?.pmid || '-'}, DOI=${hits[0]?.doi || '-'})`);
      await sleep(250);
    } catch (err) {
      console.warn(`Warning for ${item.topic}:`, err.message);
    }
  }

  await fs.writeFile(OUT_FILE, JSON.stringify(out, null, 2));
  console.log(`Saved verified literature records to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
