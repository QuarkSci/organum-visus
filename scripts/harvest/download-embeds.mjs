#!/usr/bin/env node
/**
 * Download raw open-license micrograph files listed in /tmp/ov-harvest/embed-manifest.json.
 * Supports primary + fallback URLs (e.g. for Europe PMC / Wikimedia thumb vs original).
 * Image resizing and EXIF stripping run separately in sandbox via process-images.py.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { downloadFile, getText, sleep } from './http.mjs';

const MANIFEST_PATH = process.env.OV_MANIFEST || '/tmp/ov-harvest/embed-manifest.json';
const pmcHtmlCache = new Map();

async function resolvePmcBlobUrl(pageUrl, candidateUrl) {
  if (!pageUrl?.includes('pmc.ncbi.nlm.nih.gov/articles/PMC')) return null;
  const baseName = candidateUrl.split('/').pop().replace(/\.(jpg|jpeg|png)$/i, '');
  let html = pmcHtmlCache.get(pageUrl);
  if (!html) {
    try {
      html = await getText(pageUrl, { timeoutSec: 20, retries: 2 });
      pmcHtmlCache.set(pageUrl, html);
    } catch {
      return null;
    }
  }
  const escaped = baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`https://cdn\\.ncbi\\.nlm\\.nih\\.gov/pmc/blobs/[^"'\\s>]*${escaped}\\.(?:jpg|jpeg|png)`, 'i');
  const m = html.match(re);
  return m ? m[0] : null;
}

async function isNonEmptyImage(filePath) {
  try {
    const buf = await fs.readFile(filePath);
    if (buf.length < 1024) return false;
    // Check JPEG (FF D8), PNG (89 50 4E 47), WEBP (RIFF....WEBP), GIF (GIF8), TIFF (49 49 / 4D 4D)
    if (buf[0] === 0xff && buf[1] === 0xd8) return true;
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
    if (buf.subarray(0, 4).toString('ascii') === 'RIFF') return true;
    if (buf.subarray(0, 4).toString('ascii') === 'GIF8') return true;
    if ((buf[0] === 0x49 && buf[1] === 0x49) || (buf[0] === 0x4d && buf[1] === 0x4d)) return true;
    return false;
  } catch {
    return false;
  }
}

async function main() {
  const items = JSON.parse(await fs.readFile(MANIFEST_PATH, 'utf8'));
  let ok = 0;
  const failures = [];

  for (const item of items) {
    await fs.mkdir(path.dirname(item.rawPath), { recursive: true });
    if (await isNonEmptyImage(item.rawPath)) {
      ok++;
      continue;
    }

    const candidates = [...(item.downloadUrls || [item.downloadUrl])];
    if (item.pageUrl?.includes('pmc.ncbi.nlm.nih.gov') && candidates[0]) {
      const resolved = await resolvePmcBlobUrl(item.pageUrl, candidates[0]);
      if (resolved) candidates.unshift(resolved);
    }
    let downloaded = false;
    for (const u of candidates) {
      if (!u) continue;
      try {
        await downloadFile(u, item.rawPath, { timeoutSec: 35, retries: 2 });
        if (await isNonEmptyImage(item.rawPath)) {
          downloaded = true;
          break;
        }
      } catch {
        // try next candidate URL
      }
      await sleep(250);
    }

    if (downloaded) {
      ok++;
    } else {
      failures.push({ id: item.id, urls: candidates });
    }
    await sleep(180);
  }

  console.log(`Downloaded ${ok}/${items.length} raw embed images. Failures: ${failures.length}`);
  if (failures.length > 0) {
    await fs.writeFile(
      path.join(path.dirname(MANIFEST_PATH), 'download-failures.json'),
      JSON.stringify(failures, null, 2)
    );
    for (const f of failures.slice(0, 10)) {
      console.warn(`  FAIL: ${f.id} -> ${f.urls[0]}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
