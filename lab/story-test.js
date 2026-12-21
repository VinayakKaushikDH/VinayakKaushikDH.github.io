import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {once} from 'node:events'
process.env.PORT='0'
const {server}=await import('./server.js')
if(!server.listening)await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/story'
const browser=await chromium.launch()
try{
  await mkdir('captures/check',{recursive:true})
  const page=await browser.newPage({reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [width,height] of [[1200,820],[390,844],[375,667]]){
    await page.setViewportSize({width,height})
    await page.goto(url)
    await page.waitForSelector('main[data-scene="0"]',{timeout:2000})
    await page.evaluate(()=>window.scrollTo(0,5*innerHeight))
    await page.waitForSelector('main[data-scene="5"]',{timeout:2000})
    await page.reload()
    await page.waitForSelector('main[data-scene="0"]',{timeout:2000})
    assert.equal(await page.evaluate(()=>scrollY),0)
    for(let i=0;i<10;i++){
      await page.waitForSelector('main[data-scene="'+i+'"]',{timeout:2000})
      await page.waitForTimeout(70)
      await page.screenshot({path:'captures/check/story-'+width+'-'+i+'.png'})
      const space=await page.evaluate(()=>document.querySelector('footer').getBoundingClientRect().top-document.querySelector('article').getBoundingClientRect().bottom)
      assert(space>=0,'Copy overlaps navigation at '+width+' scene '+i)
      if(i<9)await page.keyboard.press('ArrowDown')
    }
    const center=await page.evaluate(()=>{
      const left=document.querySelector('#count').getBoundingClientRect().left
      const right=document.querySelector('#dots').getBoundingClientRect().right
      return (left+right-innerWidth)/2
    })
    assert(Math.abs(center)<1)
    assert.equal(await page.locator('header button').count(),1)
    assert.equal(await page.locator('footer button').count(),0)
    await page.keyboard.press('Home')
    await page.waitForSelector('main[data-scene="0"]')
    await page.click('#theme')
    assert.equal(await page.getAttribute('#theme','aria-label'),'Switch to day mode')
    assert.equal(await page.locator('.sun').evaluate(el=>getComputedStyle(el).opacity),'1')
    await page.click('#down')
    await page.waitForSelector('main[data-scene="1"]')
  }
  for(const theme of ['','&night'])for(const view of ['ending','practice']){
    await page.goto(url+'?'+view+'&still=0'+theme)
    await page.waitForSelector(view==='ending'?'main[data-scene="8"]':'main[data-scene="5"]',{timeout:3000})
    await page.waitForTimeout(120)
    const hues=await page.evaluate(()=>{
      const ctx=document.querySelector('canvas').getContext('2d')
      const data=ctx.getImageData(0,0,innerWidth,innerHeight).data
      const hues=new Set()
      for(let j=0;j<data.length;j+=4){
        const [r,g,b,a]=data.subarray(j,j+4)
        if(a>130&&Math.max(r,g,b)-Math.min(r,g,b)>36){
          hues.add(Math.round(Math.atan2(Math.sqrt(3)*(g-b),2*r-g-b)*4))
        }
      }
      return hues.size
    })
    assert(hues>=6,'Distinct hues in '+view+theme)
    if(view==='practice')await page.screenshot({path:'captures/check/ink'+(theme?'Night':'Paper')+'.png'})
  }
  await page.goto(url+'?practice')
  await page.waitForSelector('main[data-scene="5"]',{timeout:3000})
  assert.equal(page.url(),url)
  await page.reload()
  await page.waitForSelector('main[data-scene="0"]',{timeout:2000})
  await page.emulateMedia({reducedMotion:'no-preference'})
  // Drive the animation clock deterministically, including pauses.
  await page.clock.install()
  await page.goto(url)
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+400)))
  const jump=async key=>{
    await page.keyboard.press(key)
    await page.clock.runFor(64)
  }
  const metrics=()=>page.evaluate(()=>{
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data
    let dark=0,lit=0,left=canvas.width,right=0,x=0,y=0
    for(let i=3;i<data.length;i+=4){
      if(data[i]<60)continue
      const u=Math.floor(i/4)%canvas.width,v=Math.floor(i/4/canvas.width)
      left=Math.min(left,u);right=Math.max(right,u)
      if(data[i]>215&&data[i-3]>140&&data[i-2]<90&&data[i-1]<80){dark++;if(dark===45){x=u;y=v}}
      if(data[i]>205&&data[i-3]>218&&data[i-2]>150)lit++
    }
    return {dark,lit,x,y,span:right-left}
  })
  await jump('Home')
  await page.clock.runFor(4400)
  async function transition(key,sign){
    let prev=await metrics()
    await jump(key)
    for(let j=0;j<14;j++){
      await page.clock.runFor(320)
      const now=await metrics()
      assert(now.span>2&&now.span<page.viewportSize().width)
      assert((now.span-prev.span)*sign>=-8,'Transition reversed')
      assert(Math.abs(now.span-prev.span)<page.viewportSize().width*.22,'Abrupt change in size')
      prev=now
    }
  }
  await transition('ArrowDown',1)
  await transition('ArrowUp',-1)
  for(let i=1;i<=5;i++)await jump('ArrowDown')
  await page.clock.runFor(4400)
  const before=await metrics()
  assert(before.dark>2000,'Selected thread keeps its red pigment')
  await page.mouse.click(before.x,before.y)
  await page.clock.runFor(520)
  const first=await metrics()
  assert(first.lit>0&&first.dark>before.dark*.82,'First tap should be local')
  await page.clock.runFor(3300)
  assert((await metrics()).lit<first.lit,'First bloom recedes')
  // Eleven spaced returns after the first touch should leave a visible wash.
  for(let i=0;i<11;i++){
    await jump('Space')
    await page.clock.runFor(860)
  }
  await page.clock.runFor(10500)
  await page.screenshot({path:'captures/check/settled-ink.png'})
  assert.equal(await page.textContent('#hint'),'Look at the thread. Are you starting from the same place?')
  assert((await metrics()).dark<before.dark*.75,'Repeated practice leaves a trace')
  await jump('ArrowDown')
  await page.clock.runFor(1800)
  await page.keyboard.press('p')
  await page.clock.runFor(60)
  const frame=()=>page.evaluate(()=>document.querySelector('canvas').toDataURL())
  const still=await frame()
  await page.mouse.move(260,300)
  await page.clock.runFor(80)
  assert(still!==await frame())
  assert.deepEqual(errors,[])
  console.log('30 layouts, practice response, navigation and movement passed')
}finally{await browser.close();server.close()}
