/**
 * Shared HTTP helper for Organum Visus harvest scripts.
 * Uses native fetch when Node's OpenSSL CA store succeeds, and automatically falls back
 * to macOS/system `curl` (which uses the OS Keychain CA store and system proxy settings)
 * when Node hits UNABLE_TO_GET_ISSUER_CERT_LOCALLY.
 */

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export const UA =
  'OrganumVisusAtlas/1.0 (https://github.com/QuarkSci/organum-visus; educational histology research)';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function getText(url, { accept = '*/*', timeoutSec = 25, retries = 3 } = {}) {
  const target = String(url);
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const { stdout } = await execFileAsync(
        'curl',
        [
          '-fsSL',
          '--max-time',
          String(timeoutSec),
          '-A',
          UA,
          '-H',
          `Accept: ${accept}`,
          target,
        ],
        { maxBuffer: 32 * 1024 * 1024 }
      );
      return stdout;
    } catch (err) {
      if (attempt === retries) throw err;
      await sleep(900 * attempt);
    }
  }
  throw new Error(`Retries exhausted for ${target}`);
}

export async function getJson(url, opts = {}) {
  const raw = await getText(url, { ...opts, accept: 'application/json' });
  return JSON.parse(raw);
}

export async function downloadFile(url, destPath, { timeoutSec = 40, retries = 3 } = {}) {
  const target = String(url);
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await execFileAsync('curl', [
        '-fsSL',
        '--max-time',
        String(timeoutSec),
        '-A',
        UA,
        '-o',
        destPath,
        target,
      ]);
      return destPath;
    } catch (err) {
      if (attempt === retries) throw err;
      await sleep(1000 * attempt);
    }
  }
  throw new Error(`Download failed for ${target}`);
}
