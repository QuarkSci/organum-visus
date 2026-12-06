#!/usr/bin/env node
/**
 * Headless screenshot helper (puppeteer-core + the system Chrome).
 *
 *   node scripts/shot.mjs out.png [--w 900 --h 560] [--setup "JS run in page"] [--wait 1200] [--url …]
 *
 * URL: --url, else $OV_URL, else http://localhost:3030/ (CL). AG: OV_URL=http://localhost:3031/, CX: 3032.
 * The dev build exposes window.__ov (zustand store) and window.__engine, so --setup can drive any state:
 *   --setup "__ov.getState().openScene('S2-retina')"
 *   --setup "__ov.getState().setMode('he'); __ov.getState().setClip({ on: true, axis: 'z', pos: 0 })"
 * After --setup the script waits until the (possibly new) scene reports ready.
 */
import puppeteer from 'puppeteer-core'

const args = process.argv.slice(2)
const out = args[0] ?? 'shot.png'
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : def
}
const width = +opt('w', 900)
const height = +opt('h', 560)
const setup = opt('setup', '')
const wait = +opt('wait', 1200)
const url = opt('url', process.env.OV_URL ?? 'http://localhost:3030/')
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--hide-scrollbars'],
})
let failed = false
try {
  const page = await browser.newPage()
  await page.setViewport({ width, height, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => {
    failed = true
    console.error('[page error]', e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.error('[console]', m.text())
  })
  await page.goto(url, { waitUntil: 'networkidle0' })
  const ready = () => page.waitForFunction(() => window.__ov && window.__ov.getState().ready, { timeout: 60000 })
  await ready()
  if (setup) {
    await page.evaluate(setup)
    await new Promise((r) => setTimeout(r, 50))
    await ready()
  }
  await new Promise((r) => setTimeout(r, wait))
  await page.screenshot({ path: out })
  console.log('saved', out)
} finally {
  await browser.close()
}
if (failed) process.exitCode = 1
