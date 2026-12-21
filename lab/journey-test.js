import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {once} from 'node:events'
process.env.PORT='0'
const {server}=await import('./server.js')
if(!server.listening)await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/journey'
const browser=await chromium.launch()
try{
  await mkdir('captures/check',{recursive:true})
  const page=await browser.newPage({reducedMotion:'reduce'})
  await page.goto(url)
  const total=await page.evaluate(()=>{
    const weave=window.buildWeave()
    function assert(condition){if(!condition)throw Error('Broken loop')}
    assert.equal=(a,b)=>assert(a===b)
  const shared=weave.filter(s=>s.parents.length===2)
    assert(shared.length>0)
    for(const s of shared){
      assert.equal(s.outline.length,10)
      assert.equal(s.arcs.length,2)
      for(const arc of s.arcs){
        assert(arc.flower.arcs.includes(arc))
        assert.equal(arc.side,s)
        assert(!s.outline.includes(arc))
      }
      const degree=new Map()
      for(const {side} of s.outline)for(const node of [side.a,side.b])degree.set(node,(degree.get(node)||0)+1)
      assert.equal(degree.size,10)
      assert([...degree.values()].every(d=>d===2))
    }
    return shared.length
  })
  console.log(total,'shared loops checked')
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [width,height] of [[1200,820],[390,844]]){
    await page.setViewportSize({width,height})
    for(const paper of ['white','mist','paper']){
      await page.goto(url+'?paper='+paper)
      await page.waitForTimeout(200)
      await page.screenshot({path:'captures/check/'+paper+width+'.png'})
    }
    for(const [i,name] of ['ribbons','graphite','threads','orbits'].entries()){
      await page.click('[data-study="'+name+'"]')
      assert.equal(await page.getAttribute('[aria-pressed=true]','data-study'),name)
      await page.waitForTimeout(100)
      await page.screenshot({path:'captures/check/'+name+width+'.png'})
      const still=await page.evaluate(()=>document.querySelector('canvas').toDataURL())
      await page.click('#motion')
      await page.waitForTimeout(300)
      await page.click('#motion')
      assert(still!==await page.evaluate(()=>document.querySelector('canvas').toDataURL()))
      assert(await page.evaluate(()=>document.querySelector('main').scrollWidth<=innerWidth))
    }
    await page.goto(url)
    await page.waitForFunction(()=>document.querySelector('#position').textContent==='1 / 7')
    assert.equal(await page.getAttribute('[data-study=threads]','aria-pressed'),'true')
    await page.click('[aria-label="Loop 3"]')
    await page.fill('#weight','66')
    await page.fill('#spread','45')
    await page.fill('#area','33')
    await page.click('[aria-label="Loop 2"]')
    await page.click('[aria-label="Loop 3"]')
    assert.equal(await page.inputValue('#weight'),'66')
    await page.focus('#weight')
    await page.keyboard.press('ArrowUp')
    assert.equal(await page.inputValue('#weight'),'67')
    const position=async n=>page.waitForFunction(n=>document.querySelector('#position').textContent===n+' / 7',n,{timeout:3000})
    await position(1)
    await page.click('#forward')
    await position(2)
    await page.keyboard.press('ArrowDown')
    await position(3)
    await page.keyboard.press('PageUp')
    await position(2)
    await page.click('#back')
    await position(1)
    await page.evaluate(()=>window.scrollBy(0,innerHeight))
    await position(2)
    await page.keyboard.press('End')
    await position(7)
    await page.keyboard.press('Home')
    await position(1)
    await page.click('#palette')
    assert(await page.isDisabled('#spread'))
    await page.click('#palette')
    await page.click('#reset')
    assert.equal(await page.inputValue('#area'),'0')
    await page.click('#take')
    await page.waitForFunction(()=>+document.querySelector('#weight').value>20)
    await page.click('#take')
    await page.click('#motion')
    await page.goto(url+'?form=graphite')
    await page.waitForTimeout(200)
    const hit=await page.evaluate(()=>{
      const c=document.querySelector('canvas'),ctx=c.getContext('2d')
      const data=ctx.getImageData(0,0,c.width,c.height).data
      for(let i=3;i<data.length;i+=4)if(data[i]>155)return {x:Math.floor(i/4)%c.width,y:Math.floor(i/4/c.width)}
    })
    await page.locator('canvas').click({position:hit})
    for(let i=2;i<=7;i++){
      await page.waitForFunction(i=>document.querySelector('small').innerText.includes('0'+i),i,{timeout:3000})
      assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.querySelector("main").scrollWidth<=innerWidth&&document.querySelector("main").scrollHeight<=innerHeight))
      if(i===2)await page.screenshot({path:'captures/check/shared'+width+'.png'})
      if(i===4)await page.screenshot({path:'captures/check/focus'+width+'.png'})
      await page.click('#next')
    }
    await page.waitForFunction(()=>scrollY===0)
    await page.click('#motion')
    const frame=()=>page.evaluate(()=>document.querySelector('canvas').toDataURL())
    const before=await frame()
    await page.waitForTimeout(250)
    assert(before!==await frame())
    await page.click('#motion')
    const after=await frame()
    await page.waitForTimeout(200)
    assert(after===await frame())
  }
  assert.deepEqual(errors,[])
  console.log('Journey checks passed')
}finally{await browser.close();server.close()}
