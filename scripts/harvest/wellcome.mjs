#!/usr/bin/env node
/**
 * Harvest open-license ocular histology & electron microscopy images from the
 * Wellcome Collection Catalogue API v2 (CC BY 4.0 / Public Domain / CC0).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getJson, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';
const OUT_FILE = path.join(SCRATCH, 'raw-wellcome.json');

const API = 'https://api.wellcomecollection.org/catalogue/v2/images';

const QUERIES = [
  'retina histology',
  'retina micrograph',
  'rod cone photoreceptor',
  'fovea retina',
  'macula retina',
  'cornea histology',
  'cornea micrograph',
  'Bowman cornea',
  'Descemet membrane',
  'corneal limbus',
  'trabecular meshwork',
  'Schlemm canal',
  'crystalline lens',
  'lens fibres',
  'lens capsule',
  'lens equator',
  'ciliary body',
  'ciliary processes',
  'iris micrograph',
  'sphincter pupillae',
  'choroid retina',
  'Bruch membrane',
  'optic nerve head',
  'optic disc histology',
  'lamina cribrosa',
  'eyelid micrograph',
  'meibomian',
  'lacrimal gland',
  'conjunctiva micrograph',
];

async function main() {
  await fs.mkdir(SCRATCH, { recursive: true });
  const byId = new Map();

  for (const q of QUERIES) {
    try {
      const url = `${API}?query=${encodeURIComponent(q)}&pageSize=25`;
      const data = await getJson(url, { timeoutSec: 12, retries: 2 });
      for (const r of data?.results || []) {
        if (!r?.id || byId.has(r.id)) continue;
        const licId = r.locations?.[0]?.license?.id || r.license?.id || '';
        const licLabel = r.locations?.[0]?.license?.label || r.license?.label || '';
        const licUrl = r.locations?.[0]?.license?.url || r.license?.url || '';
        const iiifTemplate = r.locations?.[0]?.url || r.thumbnail?.url || '';
        // Convert IIIF info.json URL to 1600px JPEG URL
        let imageUrl = '';
        if (iiifTemplate.includes('/info.json')) {
          imageUrl = iiifTemplate.replace('/info.json', '/full/!1600,1600/0/default.jpg');
        } else if (iiifTemplate) {
          imageUrl = iiifTemplate;
        }
        const workTitle = r.source?.title || r.title || '';
        byId.set(r.id, {
          source: 'wellcome',
          id: r.id,
          workId: r.source?.id || '',
          title: workTitle,
          pageUrl: r.source?.id
            ? `https://wellcomecollection.org/works/${r.source.id}`
            : `https://wellcomecollection.org/images/${r.id}`,
          imageUrl,
          licenseId: licId,
          licenseLabel: licLabel,
          licenseUrl: licUrl,
          matchedBy: [q],
        });
      }
      await sleep(150);
    } catch (err) {
      console.warn(`Wellcome warning (${q}):`, err.message);
    }
  }

  const list = Array.from(byId.values());
  console.log(`Enriching ${list.length} Wellcome records with /works/{workId} contributor & description...`);
  for (let i = 0; i < list.length; i += 8) {
    const batch = list.slice(i, i + 8);
    await Promise.all(
      batch.map(async (item) => {
        if (!item.workId) return;
        try {
          const w = await getJson(
            `https://api.wellcomecollection.org/catalogue/v2/works/${item.workId}?include=contributors,notes`,
            { timeoutSec: 10, retries: 1 }
          );
          item.description = w.description || '';
          item.contributors = (w.contributors || []).map((c) => c.agent?.label).filter(Boolean);
          item.notes = (w.notes || []).map((n) => (n.contents || []).join(' ')).join(' ');
        } catch {}
      })
    );
  }
  await fs.writeFile(OUT_FILE, JSON.stringify(list, null, 2));
  console.log(`Saved ${list.length} enriched Wellcome Collection ocular micrographs to ${OUT_FILE}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
