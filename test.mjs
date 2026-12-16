import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {sections,clues} from './clues.js'
assert.equal(clues.length,20)
assert(sections.every(s=>[2,3].includes(s[2].length)))
// Run only against a local test database containing schema.sql.
function sql(query){
  return execFileSync('sudo',['-n','docker','exec','-i','louvre-test-pg','psql','-XqAt','-U','postgres','-v','ON_ERROR_STOP=1'],
    {input:'set role anon; '+query,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim()
}
const browser=await chromium.launch({args:['--no-sandbox']})
const base='https://test.invalid/'
async function open(hash='',practice=false){
  const page=await browser.newPage({viewport:{width:375,height:790},userAgent:'OpenAI File Downloader, XaiImageApiFetch/1.0'})
  page.setDefaultTimeout(4500)
  page.on('pageerror',console.error)
  page.on('dialog',d=>d.accept())
  await page.route('**/*',async route=>{
    const path=new URL(route.request().url()).pathname.slice(1)
    if(path==='rest/v1/rpc/louvre'){
      const args=Object.entries(route.request().postDataJSON()).map(([k,v])=>{
        assert(['action','credential','code_input','nickname','item','jpeg','photo'].includes(k))
        return k+"=>'"+String(v).replaceAll("'","''")+"'"
      })
      try{return await route.fulfill({contentType:'application/json',body:sql('select public.louvre('+args.join(',')+');')})}
      catch(e){return route.fulfill({status:400,json:{message:e.stderr}})}
    }
    if(path==='config.js') return route.fulfill({contentType:'text/javascript',body:practice?"export const url='',key=''":"export const url='https://test.invalid',key='test'"})
    if(path==='jewel.js') return route.abort()
    return route.fulfill({path:path||'index.html'})
  })
  await page.goto(base+hash)
  return page
}
async function find(page){
  await page.locator('.card').first().click()
  await page.locator('input[type=file]').setInputFiles('portrait.jpg')
  const img=page.locator('#preview img')
  await img.waitFor()
  assert(await img.evaluate(async i=>{await i.decode();return i.naturalHeight<=800&&i.src.length<150024}))
  await page.getByText('Confirm find').click()
  await page.getByText('Great Sphinx of Tanis').waitFor()
  await page.click('#dismiss')
}
try{
  const host=await open()
  await host.fill('[name=nickname]','Alex')
  await host.click('[value=create]')
  await host.waitForSelector('#end')
  const hash=new URL(host.url()).hash
  const guest=await open(hash)
  await guest.fill('[name=nickname]','Sam')
  await guest.click('[value=join]')
  await guest.waitForSelector('.card')
  assert.equal(await guest.locator('#end').count(),0)
  const token=await guest.evaluate(()=>localStorage.louvreToken)
  const call=action=>"select public.louvre('"+action+"','"+hash.slice(1)+"','"+token+"'"
  assert.throws(()=>sql(call('close')+');'),/Only the host/)
  await find(guest)
  assert.throws(()=>sql(call('find')+",item=>1,jpeg=>'/9j/'||repeat('A',100));"),/already taken/)
  await host.reload()
  await host.getByText('Bags',{exact:true}).click()
  await host.waitForSelector('.slot img[src]')
  assert.equal(await host.locator('.slot').count(),40)
  assert(await host.evaluate(()=>document.documentElement.scrollWidth<=375))
  await host.click('#end')
  await host.getByText('Final leaderboard').waitFor()
  assert.throws(()=>sql(call('find')+",item=>2,jpeg=>'/9j/'||repeat('A',100));"),/Game closed/)
  const viewer=await open(hash)
  await viewer.getByText('Final leaderboard').waitFor()
  assert.match(await viewer.locator('.score').first().innerText(),/Sam/)
  const practice=await open('',true)
  await practice.fill('[name=nickname]','Local')
  await practice.click('[value=create]')
  await find(practice)
  console.log('Passed mobile practice, host, guest, photo, duplicate, closure, final ranking')
}finally{await browser.close()}
