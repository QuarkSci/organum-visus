// Run from the repository root with system Chrome. Serves this worktree, or uses a running dev server: CX8_URL=http://localhost:3030
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const url = process.env.CX8_URL ?? 'http://127.0.0.1:3032'
const server = process.env.CX8_URL ? null : await createServer({ cacheDir: '.vite-tmp', server: { host: '127.0.0.1', port: 3032, strictPort: true } })
let browser
try {
  await server?.listen()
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
  await page.setViewport({ width: 1280, height: 760, deviceScaleFactor: 1 })
  await page.goto(url, { waitUntil: 'networkidle0' })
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
  await page.evaluate(() => window.__ov.getState().setMode('atlas'))
  await capture('rangli')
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
  assert.ok(colors.atlas)
  assert.notEqual(colors.real, colors.schema)
  assert.notEqual(colors.real, colors.he)
  // Drive the same state as the sliders. Compare against transformed corners
  // of the visible anatomy, excluding flow markers and engine stencil copies.
  for (const animation of [null, 'aqueous-flow', 'outflow-resistance']) {
    await page.evaluate(id => window.__ov.getState().playAnim(id), animation)
    for (const axis of ['x', 'y', 'z']) {
      const travel = await page.evaluate(async ({ axis, animation }) => {
        const engine = window.__engine
        const state = window.__ov.getState()
        const coords = []
        const point = engine.camera.position.clone()
        engine.root.traverseVisible(o => {
          if (!o.isMesh || o.userData.helper || o.userData.ovInternal) return
          const g = o.isInstancedMesh ? o : o.geometry
          if (!g.boundingBox) g.computeBoundingBox()
          const { min, max } = g.boundingBox
          for (const x of [min.x,max.x]) for (const y of [min.y,max.y]) for (const z of [min.z,max.z]) {
            coords.push(point.set(x,y,z).applyMatrix4(o.matrixWorld)[axis])
          }
        })
        // The section uses the engine's slider range (all parts except the altView group).
        const low = animation ? Math.min(...coords) : engine.bounds.min[axis]
        const high = animation ? Math.max(...coords) : engine.bounds.max[axis]
        const mid = (low + high)/2
        const result = []
        for (const pos of [-1,0,0.65,1]) {
          state.setClip({ on: true, pos, axis, flip: false })
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
          result.push(Math.abs(engine.clipPlane.constant -
            (mid + pos * 1.02 * (pos < 0 ? mid-low : high-mid))))
        }
        return result
      }, { axis, animation })
      assert.ok(travel.every(error => error < 1e-4), 'Slayder ' + [animation,axis,travel])
    }
  }
  await page.evaluate(() => window.__ov.getState().setClip({ on: false }))
  await capture('animatsiya')
  await page.evaluate(() => window.__ov.getState().playAnim(null))
  for (const pos of [0, 0.65]) {
    await page.evaluate(pos => {
      const s = window.__ov.getState()
      s.setCells(false)
      s.setClip({ on: true, axis: 'z', pos, flip: false })
      s.setCells(true)
    }, pos)
    await page.waitForFunction(() => {
      let sliced = false
      window.__engine.root.traverseVisible(o => {
        if (o.userData.helper && o.parent?.userData.nucleus && o.layers.isEnabled(1) &&
            o.geometry.attributes.position.count > 0) sliced = true
      })
      return sliced
    })
    await capture(pos === 0 ? 'he-z-0' : 'he-z-065')
  }
  await page.evaluate(() => {
    const s = window.__ov.getState()
    s.setMode('real')
    s.setClip({ on: false })
    let wing
    window.__engine.root.traverse(o => { if (o.userData.sid === 'cornea-epi-wing' && o.isMesh && !o.isInstancedMesh && !o.userData.ovInternal) wing = o })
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
  await server?.close()
}
