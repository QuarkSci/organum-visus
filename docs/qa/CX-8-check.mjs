// Run from the repository root with system Chrome. Only serve the local worktree.
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const server = await createServer({ server: { host: '127.0.0.1', port: 3032, strictPort: true } })
let browser
try {
  await server.listen()
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true, args: ['--use-gl=angle', '--use-angle=metal'],
  })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
  async function capture(label) {
    await sleep(1000)
    for (const quality of [85, 75, 65, 50]) {
      const jpeg = await page.screenshot({ type: 'jpeg', quality })
      if (jpeg.byteLength <= 300000) {
        await writeFile(new URL(`CX-8-${label}.jpg`, import.meta.url), jpeg)
        return
      }
    }
    throw Error(`JPEG hajmi 300 KB dan oshdi: ${label}`)
  }
  await page.setViewport({ width: 1000, height: 630, deviceScaleFactor: 1 })
  await page.goto('http://127.0.0.1:3032', { waitUntil: 'networkidle0' })
  await page.waitForFunction(() => window.__ov?.getState().ready)
  await page.evaluate(() => window.__ov.getState().openScene('S1-cornea'))
  await page.waitForFunction(() => window.__ov.getState().ready && window.__ov.getState().info?.key === 'S1-cornea')
  await page.evaluate(() => {
    const s = window.__ov.getState()
    s.setMode('real')
    s.setCells(false)
    s.setClip({ on: false })
  })
  await capture('real')
  const colors = {}
  for (const mode of ['real', 'atlas', 'schema', 'he']) {
    colors[mode] = await page.evaluate(m => {
      window.__ov.getState().setMode(m)
      let color
      window.__engine.root.traverse(o => {
        if (o.isMesh && o.material.userData.sid === 'cornea-stroma') color = o.material.color.getHexString()
      })
      return color
    }, mode)
  }
  assert.ok(colors.real && colors.schema && colors.he)
  assert.equal(colors.real, colors.atlas)
  assert.notEqual(colors.real, colors.schema)
  assert.notEqual(colors.real, colors.he)
  await page.evaluate(() => {
    window.__ov.getState().setCells(true)
    window.__ov.getState().setClip({ on: true, axis: 'z', pos: 0.65 })
  })
  await capture('he-kesim')
  await page.evaluate(() => {
    const s = window.__ov.getState()
    s.setMode('real')
    s.setClip({ on: false })
    let wing
    window.__engine.root.traverse(o => { if (o.userData.sid === 'cornea-epi-wing' && o.isInstancedMesh) wing = o })
    window.__engine.focus(wing)
  })
  await capture('hujayralar')
  await page.evaluate(() => window.__ov.getState().select('cornea-epi-wing'))
  await page.waitForSelector('.cell-action-btn', { visible: true })
  await page.click('.cell-action-btn')
  await page.waitForSelector('.cell-callout', { visible: true })
  await capture('qanotli-hujayra')
  await page.keyboard.press('Escape')
  await page.evaluate(() => { window.__ov.getState().select(null); window.__engine.reset() })
  await sleep(1200)
  const fps = await page.evaluate(async () => {
    const next = () => new Promise(resolve => requestAnimationFrame(resolve))
    const start = await next()
    let end = start
    for (let i = 0; i < 180; i++) end = await next()
    return 180000 / (end - start)
  })
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await sleep(250)
  await page.evaluate(() => window.__engine.reset())
  await capture('390x844')
  console.log({ fps, colors, errors })
  assert.deepEqual(errors, [])
  assert.ok(fps >= 50, `FPS: ${fps.toFixed(1)}`)
} finally {
  await browser?.close()
  await server.close()
}
