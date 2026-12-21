import {chromium} from 'playwright'
import {mkdir,readFile,unlink} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {once} from 'node:events'
process.env.PORT='0'
const {server}=await import('./server.js')
if(!server.listening)await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
const errors=[]
let browser
try{
  await mkdir('captures/check',{recursive:true})
  browser=await chromium.launch()
  const page=await browser.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  for(const width of [1200,390]){
    await page.setViewportSize({width,height:840})
    for(const [mode,time] of [[4,12000],[5,12000],[6,12000],[7,12000],[8,12000],[3,0],[3,3100],[3,5800],[3,11000],[3,17500],[0,8000],[1,8000],[2,8000]]){
      await page.goto(url+'/?mode='+mode+'&time='+time)
      await page.waitForFunction(()=>document.querySelector('#art').width!==300)
      assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
      await page.screenshot({path:'captures/check/'+[width,mode,time].join('-')+'.png',fullPage:true})
    }
  }
  for(let mode=4;mode<=8;mode++){
    await page.click('[data-mode="'+mode+'"]')
    await page.fill('#count','144')
    await page.fill('#size','160')
    await page.fill('#time','5800')
    const frame=()=>page.evaluate(()=>document.querySelector('#art').toDataURL())
    const first=await frame()
    await page.fill('#time','21400')
    assert(first!==await frame())
    await page.fill('#time','41800')
    assert(first===await frame(),'Cycle mismatch at mode '+mode)
  }
  await page.fill('#count','60')
  await page.fill('#size','100')
  await page.click('#replay')
  await page.waitForFunction(()=>+document.querySelector('#time').value>500)
  await page.click('#play')
  await page.click('[data-mode="8"]')
  assert.equal(await page.textContent('[aria-pressed=true]'),'Being')
  await page.fill('#time','41750')
  await page.click('#play')
  await page.waitForFunction(()=>+document.querySelector('#time').value<10000)
  await page.click('#play')
  await page.fill('#time','11700')
  await page.fill('#trace','7')
  await page.click('#save')
  await page.fill('textarea','playwright')
  const response=page.waitForResponse(url+'/feedback')
  await page.click('#submit')
  const id=await (await response).text()
  assert.match(id,/^[0-9TZ.-]+-[a-f0-9]{6}$/)
  const base='captures/feedback/'+id
  const record=JSON.parse(await readFile(base+'.json'))
  assert.equal(record.note,'playwright')
  assert.equal(record.state.trace,7)
  await page.goto(record.link)
  await page.waitForFunction(()=>document.querySelector('#art').width===innerWidth)
  const png=await page.evaluate(()=>document.querySelector('#art').toDataURL().split(',')[1])
  assert.equal(png===(await readFile(base+'.png','base64')),true)
  for(const ext of ['.png','.json'])await unlink(base+ext)
  assert.deepEqual(errors,[])
  console.log('26 views, playback and feedback round trip passed')
}finally{
  await browser?.close()
  server.close()
}
