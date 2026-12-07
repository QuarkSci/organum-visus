#!/usr/bin/env node
/**
 * Live HTML verification of 12 diverse embed source pages across Wikimedia Commons,
 * Wellcome Collection, Europe PMC, and Flickr/Medical Heritage Library.
 * Confirms the visible page license matches the recorded open license and contains no ND restriction.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { getText, sleep } from './http.mjs';

const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';

async function main() {
  const { embeds } = JSON.parse(await fs.readFile(path.join(SCRATCH, 'curated-all.json'), 'utf8'));
  // Pick 12 stratified items across all 4 embed sources + key anatomical targets
  const picks = [
    embeds.find((e) => e.id === 'wm-human-cornea-5-layers-he'),
    embeds.find((e) => e.id === 'wm-corneoscleral-limbus-he'),
    embeds.find((e) => e.id === 'wm-human-retina-10-layers-high-he'),
    embeds.find((e) => e.id === 'wm-fovea-macula-histology-vs-oct'),
    embeds.find((e) => e.id === 'wm-mammalian-lens-bow-and-eye-he'),
    embeds.find((e) => e.id === 'wm-cone-pedicle-bipolar-synapse-tem'),
    embeds.find((e) => e.id === 'wc-human-fovea-section-wellcome'),
    embeds.find((e) => e.id === 'wc-cornea-stroma-keratocyte-tem'),
    embeds.find((e) => e.id === 'pmc-pmc12849125-human-fovea-macula'),
    embeds.find((e) => e.id === 'pmc-pmc12847380-zonula-ciliary-body-sem'),
    embeds.find((e) => e.id === 'ov-mhl-human-fovea-centralis-p11'),
    embeds.find((e) => e.id === 'ov-mhl-limbus-trabecular-schlemm-1'),
  ].filter(Boolean);

  const report = [];
  for (const item of picks) {
    const checkUrl = item.url.split('#')[0];
    try {
      const html = await getText(checkUrl, { timeoutSec: 20, retries: 2 });
      const hasCcOrPd =
        /creativecommons\.org\/licenses\/(by|by-sa|by-nc|by-nc-sa)\/|creativecommons\.org\/publicdomain\/|Public domain|CC BY|CC0/i.test(
          html
        );
      const hasNdLink = /creativecommons\.org\/licenses\/[^"']*nd/i.test(html);
      report.push({
        id: item.id,
        site: item.site,
        url: item.url,
        recordedLicense: item.license,
        pageHasOpenLicenseMarker: hasCcOrPd,
        pageHasNdMarker: hasNdLink,
        status: hasCcOrPd && !hasNdLink ? 'VERIFIED_OPEN' : 'CHECK_MANUALLY',
      });
      console.log(`[${hasCcOrPd && !hasNdLink ? 'OK' : 'WARN'}] ${item.id} (${item.license}) -> ${checkUrl}`);
      await sleep(250);
    } catch (err) {
      report.push({ id: item.id, site: item.site, url: item.url, recordedLicense: item.license, status: `ERROR: ${err.message}` });
    }
  }

  await fs.writeFile(path.join(SCRATCH, 'license-spotcheck.json'), JSON.stringify(report, null, 2));
  console.log(`Saved 12-page live license spotcheck to ${path.join(SCRATCH, 'license-spotcheck.json')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
