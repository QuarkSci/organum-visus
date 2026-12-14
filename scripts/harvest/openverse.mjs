#!/usr/bin/env node
/**
 * Harvest eye histology micrographs from Openverse API (including Flickr /
 * Berkshire Community College Bioscience Image Library and museum/university CC collections).
 *
 * Usage:
 *   OV_SCRATCH=/path/to/scratch node scripts/harvest/openverse.mjs
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getJson, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'raw-openverse.json');

const API = 'https://api.openverse.org/v1/images/';

const QUERIES = [
  { q: 'eye', creator: 'bccoer' },
  { q: 'retina', creator: 'bccoer' },
  { q: 'cornea', creator: 'bccoer' },
  { q: 'lens', creator: 'bccoer' },
  { q: 'Bioscience Image Library histology' },
  { q: 'eye', creator: 'berkshirecommunitycollege' },
  { q: 'retina', creator: 'berkshirecommunitycollege' },
  { q: 'cornea', creator: 'berkshirecommunitycollege' },
  { q: 'lens', creator: 'berkshirecommunitycollege' },
  { q: 'ciliary', creator: 'berkshirecommunitycollege' },
  { q: 'iris', creator: 'berkshirecommunitycollege' },
  { q: 'optic', creator: 'berkshirecommunitycollege' },
  { q: 'cornea', creator: 'pulmonary_pathology' },
  { q: 'retina', creator: 'pulmonary_pathology' },
  { q: 'lens', creator: 'pulmonary_pathology' },
  { q: 'ciliary', creator: 'pulmonary_pathology' },
  { q: 'iris', creator: 'pulmonary_pathology' },
  { q: 'choroid', creator: 'pulmonary_pathology' },
  { q: 'fovea', creator: 'pulmonary_pathology' },
  { q: 'limbus', creator: 'pulmonary_pathology' },
  { q: 'trabecular', creator: 'pulmonary_pathology' },
  { q: 'optic nerve', creator: 'pulmonary_pathology' },
  { q: 'eyelid', creator: 'pulmonary_pathology' },
  { q: 'lacrimal', creator: 'pulmonary_pathology' },
  { q: 'conjunctiva', creator: 'pulmonary_pathology' },
  { q: 'retina histology' },
  { q: 'cornea histology' },
  { q: 'eye histology' },
  { q: 'ciliary body histology' },
  { q: 'crystalline lens histology' },
  { q: 'fovea histology' },
  { q: 'optic disc histology' },
  { q: 'trabecular meshwork' },
  { q: 'eyelid histology' },
  { q: 'meibomian gland' },
  { q: 'lacrimal gland histology' },
  { q: 'photoreceptor electron micrograph' },
  { q: 'retinal pigment epithelium' },
];

async function searchOpenverse(spec, page = 1) {
  const url = new URL(API);
  url.searchParams.set('q', spec.q);
  if (spec.creator) url.searchParams.set('creator', spec.creator);
  url.searchParams.set('page_size', '20');
  url.searchParams.set('page', String(page));
  return getJson(url);
}

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  const byId = new Map();
  try {
    const prev = JSON.parse(await fs.readFile(OUT_FILE, 'utf8'));
    for (const item of prev) byId.set(item.id, item);
  } catch {}

  console.log(`Running ${QUERIES.length} Openverse queries...`);
  for (const spec of QUERIES) {
    const label = spec.creator ? `${spec.creator}:${spec.q}` : spec.q;
    try {
      const data = await searchOpenverse(spec, 1);
      const results = data?.results || [];
      for (const r of results) {
        if (!r?.id || !r?.url) continue;
        const existing = byId.get(r.id);
        if (existing) {
          if (!existing.matchedBy.includes(label)) existing.matchedBy.push(label);
          continue;
        }
        byId.set(r.id, {
          source: 'openverse',
          id: r.id,
          title: r.title || '',
          foreignLandingUrl: r.foreign_landing_url || '',
          imageUrl: r.url,
          thumbnail: r.thumbnail || '',
          width: r.width || 0,
          height: r.height || 0,
          creator: r.creator || '',
          creatorUrl: r.creator_url || '',
          license: r.license || '',
          licenseVersion: r.license_version || '',
          licenseUrl: r.license_url || '',
          provider: r.provider || r.source || '',
          attribution: r.attribution || '',
          tags: (r.tags || []).map((t) => t.name).filter(Boolean),
          matchedBy: [label],
        });
      }
      await sleep(750);
    } catch (err) {
      console.warn(`Openverse warning (${label}):`, err.message);
      await sleep(1200);
    }
  }

  const all = Array.from(byId.values());
  await fs.writeFile(OUT_FILE, JSON.stringify(all, null, 2));
  console.log(`Saved ${all.length} unique Openverse candidates to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
