// Run on the Mac with: npm run dev -- --port 3032 --strictPort
// Then: node docs/qa/CX-11a-browser.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: process.env.HEADLESS === '1',
  args: ['--no-first-run', '--no-default-browser-check'],
})
const failures = [], reports = []
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 })
  page.on('pageerror', e => failures.push(e.message))
  page.on('console', m => {
    if (['error', 'warn'].includes(m.type())) failures.push(m.type()+': '+m.text())
  })
  await page.goto(process.env.OV_URL ?? 'http://localhost:3032/', { waitUntil: 'networkidle0' })
  await page.waitForFunction(() => window.__ov?.getState().ready)
  await page.evaluate(() => window.__ov.getState().openScene('S3-photoreceptor'))
  await page.waitForFunction(() => window.__ov?.getState().ready && window.__engine?.module?.id === 'S3-photoreceptor')
  async function shot(name) {
    const path = 'docs/qa/CX-11a-'+name+'.jpg'
    for (let quality=86; quality>=38; quality-=8) {
      await page.screenshot({ path, type:'jpeg', quality })
      if (fs.statSync(path).size <= 300000) return
    }
    throw new Error('JPEG exceeds 300 KB: '+path)
  }
  async function measure(mode,theme,cut) {
    await page.evaluate(({mode,theme,cut})=>{
      const s=window.__ov.getState()
      s.setMode(mode); s.setTheme(theme); s.setCells(true); s.setLang('uz')
      s.setClip({on:cut,axis:'z',pos:0,flip:false})
    },{mode,theme,cut})
    await new Promise(r=>setTimeout(r,700))
    const stats=await page.evaluate(async()=>{
      const e=window.__engine, r=e.renderer
      let max=0, frames=0
      const render=r.render
      r.render=function(scene,camera){
        const main=scene===e.scene && r.getRenderTarget()===null
        render.call(r,scene,camera)
        if(main) max=Math.max(max,r.info.render.triangles)
      }
      const start=performance.now()
      try{
        await new Promise(resolve=>{
          const tick=()=>{frames++;if(performance.now()-start>=3000)resolve();else requestAnimationFrame(tick)}
          requestAnimationFrame(tick)
        })
      } finally {r.render=render}
      return {fps:Math.round(frames*1000/(performance.now()-start)*10)/10,triangles:max}
    })
    reports.push({mode,theme,cut,...stats})
  }
  for(const theme of ['dark','light']) for(const mode of ['real','atlas','he','schema']) for(const cut of [false,true]){
    await measure(mode,theme,cut)
    if(theme==='dark' && !cut && mode==='real') await shot('real')
    if(theme==='light' && !cut && mode==='atlas') await shot('rangli')
    if(theme==='dark' && cut && mode==='he') await shot('he-kesim')
    if(theme==='light' && !cut && mode==='schema') await shot('sxema')
  }
  await page.evaluate(()=>{
    const s=window.__ov.getState()
    s.setClip({on:false});s.setMode('real');s.openCell('connecting-cilium')
  })
  await page.waitForSelector('.cell-canvas-host canvas')
  await new Promise(r=>setTimeout(r,1200))
  await shot('kiprikcha')
  await page.evaluate(()=>window.__ov.getState().openCell('inner-segment'))
  await page.waitForFunction(()=>document.querySelector('.cell-head-title')?.textContent.includes('Ichki segment'))
  await new Promise(r=>setTimeout(r,1200))
  await shot('ichki-segment')
  console.table(reports)
  console.log('Console errors/warnings:', failures)
  assert.ok(reports.every(r=>r.triangles>0 && r.triangles<=300000), 'Triangle limit exceeded or no frames measured')
  assert.ok(reports.every(r=>r.fps>=50), 'FPS below 50')
  assert.equal(failures.length,0)
} finally {
  await browser.close()
}
