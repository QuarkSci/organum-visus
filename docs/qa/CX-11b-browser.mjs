// Mac hardware check: start Vite on port 3032 first, then run this file.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const ids=['limbal-stem','melanocyte-iris','m-ciliaris-merid','m-ciliaris-radial','m-ciliaris-circ','process-capillary','m-sphincter-pupillae','m-dilatator-pupillae','iris-pig-epi','meibomian','conjunctiva','glandula-lacrimalis']
const browser=await puppeteer.launch({
  executablePath:process.env.CHROME_PATH??'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:process.env.HEADLESS==='1',
  args:['--no-first-run','--no-default-browser-check'],
})
const errors=[],reports=[]
try{
  const page=await browser.newPage()
  await page.setViewport({width:1440,height:900,deviceScaleFactor:2})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warn')errors.push(m.type()+': '+m.text())})
  await page.goto(process.env.OV_URL??'http://localhost:3032/',{waitUntil:'networkidle0'})
  await page.waitForFunction(()=>window.__ov?.getState().ready)
  await page.evaluate(()=>{const s=window.__ov.getState();s.setLang('uz');s.openScene('S1-adnexa')})
  await page.waitForFunction(()=>window.__ov?.getState().ready&&window.__engine?.module?.id==='S1-adnexa')
  async function shot(name){
    const path='docs/qa/CX-11b-'+name+'.jpg'
    for(let quality=85;quality>=30;quality-=10){
      await page.screenshot({path,type:'jpeg',quality})
      if(fs.statSync(path).size<=300000)return
    }
    throw Error('JPEG > 300 KB: '+path)
  }
  async function measure(mode,theme,cut){
    await page.evaluate(({mode,theme,cut})=>{
      const s=window.__ov.getState();s.setMode(mode);s.setTheme(theme);s.setCells(true)
      const b=window.__engine.bounds
      const pos=cut?(-((b.min.z+b.max.z)/2))/((b.max.z-b.min.z)/2*1.02):0
      s.setClip({on:cut,axis:'z',pos,flip:false})
    },{mode,theme,cut})
    await new Promise(r=>setTimeout(r,800))
    const data=await page.evaluate(async()=>{
      const e=window.__engine,r=e.renderer,render=r.render
      let frames=0,max=0
      r.render=function(scene,camera){
        const main=scene===e.scene&&r.getRenderTarget()===null
        render.call(r,scene,camera)
        if(main)max=Math.max(max,r.info.render.triangles)
      }
      const start=performance.now()
      try{await new Promise(resolve=>{const tick=()=>{frames++;if(performance.now()-start>=3000)resolve();else requestAnimationFrame(tick)};requestAnimationFrame(tick)})}
      finally{r.render=render}
      return {fps:Math.round(frames*1000/(performance.now()-start)*10)/10,triangles:max}
    })
    reports.push({mode,theme,cut,...data})
  }
  for(const theme of ['dark','light']) for(const mode of ['real','atlas','he','schema']) for(const cut of [false,true]){
    await measure(mode,theme,cut)
    if(theme==='dark'&&mode==='real'&&!cut)await shot('real')
    if(theme==='light'&&mode==='he'&&cut)await shot('he-kesim')
  }
  await page.evaluate(()=>{
    const s=window.__ov.getState(),e=window.__engine
    s.setTheme('dark');s.setMode('he');s.setCells(true)
    // Focus the actual-size palpebral conjunctiva patch at y=8, z=0.
    const m=e.root.children.find(o=>o.userData.adnexaDetail==='goblet')
    const mat=new (e.camera.matrix.constructor)();m.getMatrixAt(0,mat)
    const point=e.controls.target.clone().setFromMatrixPosition(mat)
    s.setClip({on:true,axis:'z',pos:-(e.bounds.min.z+e.bounds.max.z)/(1.02*(e.bounds.max.z-e.bounds.min.z)),flip:false})
    e.controls.target.copy(point);e.camera.position.copy(point).add(e.camera.position.clone().set(0,0,8));e.controls.update()
  })
  await new Promise(r=>setTimeout(r,900));await shot('hujayralar')
  await page.evaluate(()=>{const s=window.__ov.getState();s.setClip({on:false});s.setMode('real')})
  for(const theme of ['dark','light']){
    await page.evaluate(theme=>window.__ov.getState().setTheme(theme),theme)
    for(const sid of ids){
      await page.evaluate(sid=>window.__ov.getState().openCell(sid),sid)
      await page.waitForFunction(()=>document.querySelectorAll('.cell-callout').length>=3)
      await new Promise(r=>setTimeout(r,450))
      if(theme==='dark'&&['process-capillary','meibomian','conjunctiva'].includes(sid))await shot(sid)
      await page.evaluate(()=>window.__ov.getState().openCell(null))
      await page.waitForFunction(()=>!document.querySelector('.cell-modal'))
    }
  }
  console.table(reports)
  console.log('Console:',errors)
  assert.ok(reports.every(r=>r.triangles>0&&r.triangles<=300000))
  assert.ok(reports.every(r=>r.fps>=50))
  assert.equal(errors.length,0)
}finally{await browser.close()}
