import {chromium} from 'playwright'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {sections,clues} from './clues.js'
import {matchLabel,titles} from './labels.js'
import {badge,reward} from './rewards.js'
assert.equal(new Set(clues.map((_,i)=>badge(i+1))).size,20)
assert.equal(clues.filter((_,i)=>reward(i+1).includes('id="explore"')).length,9)
import {readFileSync} from 'node:fs'
const locale=name=>JSON.parse(readFileSync('locales/'+name+'.json','utf8'))
const languages=['es','fr','it','zh','ar']
for(const name of ['ui','activities','themes','messages']){
  for(const [key,values] of Object.entries(locale(name))){
    assert.equal(values.length,5,key)
    for(const value of values){
      assert(value.trim(),key)
      assert.deepEqual(value.match(/{{\w+}}/g),key.match(/{{\w+}}/g),key)
    }
  }
}
for(const name of languages){
  const rows=locale(name)
  assert.equal(rows.length,20)
  for(const [i,row] of rows.entries()){
    assert.equal(row.length,13)
    assert(row.every((v,j)=>j===8||v.trim()))
    assert.equal(Boolean(row[8]),reward(i+1).includes('id="explore"'))
    assert.equal(new Set(row.slice(10)).size,3)
  }
}
const migration=readFileSync('scoring.sql','utf8')
assert.deepEqual([...migration.matchAll(/^    '([^']+)'/gm)].map(m=>m[1]),titles)
for(const [index,clue] of clues.entries()){
  assert(matchLabel(index+1,clue.title),clue.title)
  for(const alias of titles[index].split('|')) assert(matchLabel(index+1,alias))
}
assert(matchLabel(13,'La LIBERTÉ\nguidant le peuple'))
assert(!matchLabel(10,'Mona Lisa et Vénus de Milo'))
assert(!matchLabel(10,'Leonardo da Vinci'))
assert.equal(clues.length,20)
assert.equal(new Set(clues.map(c=>c.fact)).size,20)
assert.equal(new Set(clues.map(c=>c.joke[1])).size,20)
assert(clues.every(c=>c.fact && c.joke[0] && c.joke[1]))
assert(sections.every(s=>[2,3].includes(s[2].length)))
// Run only against a local test database containing schema.sql.
function sql(query){
  return execFileSync('sudo',['-n','docker','exec','-i','louvre-test-pg','psql','-XqAt','-U','postgres','-v','ON_ERROR_STOP=1'],
    {input:'set role anon; '+query,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim()
}
const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']})
const base='https://test.invalid/'
async function open(hash='',practice=false,locale='en-US'){
  const page=await browser.newPage({locale,viewport:{width:375,height:790},userAgent:'OpenAI File Downloader, XaiImageApiFetch/1.0'})
  page.setDefaultTimeout(4500)
  page.on('pageerror',console.error)
  page.on('dialog',d=>d.accept())
  await page.route('**/*',async route=>{
    if(route.request().url().startsWith('https://cdn.jsdelivr.net/')) return route.continue()
    const path=new URL(route.request().url()).pathname.slice(1)
    if(path==='rest/v1/rpc/louvre'){
      const args=Object.entries(route.request().postDataJSON()).map(([k,v])=>{
        assert(['action','credential','code_input','nickname','item','jpeg','photo','label_text','target'].includes(k))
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
async function find(page,offline=false){
  await page.locator('.card').first().click()
  assert.equal(await page.textContent('.history p'),clues[0].fact)
  assert.equal(await page.locator('.joke').count(),0)
  assert.equal(await page.locator('.reward').count(),0)
  await page.locator('#artwork').setInputFiles('portrait.jpg')
  const img=page.locator('#preview img')
  await img.waitFor()
  assert(await img.evaluate(async i=>{await i.decode();return i.naturalHeight<=800&&i.src.length<150024}))
  for(const text of ['','La Joconde','Grand Sphinx de Tanis']){
    const data=await page.evaluate(title=>{
      const canvas=document.createElement('canvas')
      canvas.width=1000
      canvas.height=200
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='white'
      ctx.fillRect(0,0,1000,200)
      ctx.fillStyle='black'
      ctx.font='62px serif'
      ctx.fillText(title,45,120)
      return canvas.toDataURL().split(',')[1]
    },text)
    await page.locator('#label').setInputFiles({name:'label.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
    await page.waitForFunction(()=>!document.querySelector('#label').disabled,null,{timeout:70000})
    const message=await page.textContent('#scan')
    assert.match(message,!text?/No text/:text==='La Joconde'?/No unique match/:/Label matched/)
    assert.equal(await page.locator('#preview .primary').isVisible(),text.startsWith('Grand'))
  }
  if(offline)await page.route('**/rest/v1/rpc/louvre',route=>route.abort())
  await page.getByText('Confirm find').click()
  if(offline){
    await page.waitForSelector('.sync')
    assert.match(await page.innerText('h2'),/0\/5/)
    assert.equal(await page.locator('.reward').count(),0)
    await page.reload()
    await page.waitForSelector('.sync')
    await page.unroute('**/rest/v1/rpc/louvre')
    await page.evaluate(()=>window.dispatchEvent(new Event('online')))
  }
  await page.getByText('Dad joke unlocked').waitFor()
  assert.equal(await page.locator('.joke details p').isVisible(),false)
  await page.getByText('Reveal punchline').click()
  assert.equal(await page.innerText('.joke details p'),clues[0].joke[1])
  await page.getByText('Great Sphinx of Tanis').waitFor()
  await page.getByText('Guardian of Tanis').waitFor()
  await page.click('#dismiss')
}
try{
  const translated=await open('',true,'es-MX')
  await translated.waitForSelector('form')
  assert.equal(await translated.inputValue('#language'),'es')
  await translated.fill('[name=nickname]','Luna')
  await translated.selectOption('#goal','5')
  await translated.selectOption('#language','fr')
  assert.equal(await translated.inputValue('[name=nickname]'),'Luna')
  assert.equal(await translated.inputValue('#goal'),'5')
  await translated.click('[value=create]')
  await translated.evaluate(()=>{
    speechSynthesis.speak=utterance=>{window.lastSpeech=[utterance.lang,utterance.text]}
  })
  for(const lang of languages){
    const rows=locale(lang)
    await translated.selectOption('#language',lang)
    assert.equal(await translated.getAttribute('html','dir'),lang==='ar'?'rtl':'ltr')
    assert.equal(await translated.locator('.card').count(),20)
    assert.deepEqual(await translated.locator('.card span').allTextContents(),rows.map(r=>r[1]))
    assert(await translated.evaluate(()=>document.documentElement.scrollWidth<=375))
    await translated.locator('.card').first().click()
    assert.equal(await translated.textContent('.history p'),rows[0][2])
    await translated.locator('.speak').first().click()
    assert.deepEqual(await translated.evaluate(()=>window.lastSpeech),[lang==='zh'?'zh-CN':lang,rows[0][1]])
    await translated.click('#hint')
    assert((await translated.innerText('#tip')).includes(rows[0][3]))
    await translated.click('#dismiss')
    await translated.click('[data-tab="Map"]')
    assert.equal(await translated.locator('.route button').count(),20)
    await translated.click('[data-tab="Hunt"]')
  }
  await translated.reload()
  await translated.click('#resume')
  assert.equal(await translated.inputValue('#language'),'ar')
  await translated.click('#end')
  await translated.waitForSelector('#download')
  for(const lang of languages){
    await translated.selectOption('#language',lang)
    const file=translated.waitForEvent('download')
    await translated.click('#download')
    assert.equal((await file).suggestedFilename(),'Louvre-expedition.png')
  }
  await translated.close()
  const host=await open()
  await host.selectOption('#goal','5')
  await host.fill('[name=nickname]','Alex')
  await host.click('[value=create]')
  await host.waitForSelector('#end')
  const hash=new URL(host.url()).hash
  assert.match(await host.innerText('h2'),/0\/5/)
  await host.getByText('Map',{exact:true}).click()
  assert.equal(await host.locator('.route [data-item]').count(),20)
  await host.locator('[data-wing=Denon]').click()
  assert.equal(await host.locator('.card').count(),9)
  await host.locator('.card').first().click()
  for(let step=0;step<3;step++)await host.click('#hint')
  assert.match(await host.innerText('#tip'),/Room 703/)
  await host.click('#dismiss')
  const guest=await open(hash)
  await guest.fill('[name=nickname]','Sam')
  await guest.click('[value=join]')
  await guest.waitForSelector('.card')
  assert.equal(await guest.locator('#end').count(),0)
  const token=await guest.evaluate(()=>localStorage.louvreToken)
  const call=action=>"select public.louvre('"+action+"','"+hash.slice(1)+"','"+token+"'"
  assert.throws(()=>sql(call('close')+');'),/Only the host/)
  await find(guest,true)
  assert.match(await guest.innerText('h2'),/1\/5/)
  await guest.locator('.card').first().click()
  await guest.click('#quiz')
  await guest.getByText('Kings',{exact:true}).click()
  await guest.click('#dismiss')
  assert.throws(()=>sql(call('find')+",item=>2);"),/Scan the matching/)
  assert.throws(()=>sql(call('find')+",item=>2,label_text=>'la joconde');"),/Scan the matching/)
  assert.throws(()=>sql(call('find')+",item=>1,label_text=>'grand sphinx',jpeg=>'/9j/'||repeat('A',100));"),/already taken/)
  await host.reload()
  await host.getByText('Bags',{exact:true}).click()
  await host.waitForSelector('.slot img[src]')
  assert.equal(await host.locator('.slot').count(),40)
  await host.locator('.slot img').click()
  assert.equal(await host.locator('.joke').count(),0)
  assert.equal(await host.locator('.reward').count(),0)
  await host.click('#vote')
  await host.waitForSelector('dialog',{state:'hidden'})
  await guest.evaluate(()=>window.dispatchEvent(new Event('online')))
  await guest.waitForFunction(()=>JSON.parse(localStorage['hunt:'+location.hash.slice(1)]).marks[JSON.parse(localStorage['hunt:'+location.hash.slice(1)]).me].includes('quiz1'),null,{timeout:13000})
  const requested=JSON.parse(sql(call('review')+",item=>2,jpeg=>'/9j/'||repeat('A',100));"))
  const req=requested.requests[0].id
  assert.throws(()=>sql(call('accept')+",photo=>'"+req+"');"),/Only the host/)
  await host.reload()
  await host.getByText('Scores',{exact:true}).click()
  await host.click('#reviews button')
  await host.click('#accept')
  await host.waitForSelector('dialog',{state:'hidden'})
  assert.match(await host.locator('.score').first().innerText(),/2 \/ 5/)
  assert(await host.evaluate(()=>document.documentElement.scrollWidth<=375))
  await host.click('#end')
  await host.getByText('Final leaderboard').waitFor()
  const download=host.waitForEvent('download')
  await host.click('#download')
  assert.equal((await download).suggestedFilename(),'Louvre-expedition.png')
  assert.throws(()=>sql(call('find')+",item=>2,label_text=>'seated scribe',jpeg=>'/9j/'||repeat('A',100));"),/Game closed/)
  const viewer=await open(hash)
  await viewer.getByText('Final leaderboard').waitFor()
  assert.match(await viewer.locator('.score').first().innerText(),/Sam/)
  const practice=await open('',true)
  await practice.fill('[name=nickname]','Local')
  await practice.click('[value=create]')
  await find(practice)
  await practice.evaluate(()=>{
    const session=JSON.parse(localStorage.louvrePractice)
    const bag=session.players[0].bag
    for(let i=2;i<=20;i++) bag[i]=bag[1]
    session.closed=true
    localStorage.louvrePractice=JSON.stringify(session)
  })
  await practice.reload()
  await practice.click('#resume')
  const souvenir=practice.waitForEvent('download')
  await practice.click('#download')
  assert.equal((await souvenir).suggestedFilename(),'Louvre-expedition.png')
  await practice.getByText('Bags',{exact:true}).click()
  assert.equal(await practice.locator('.slot .seal').count(),20)
  for(const [index,clue] of clues.entries()){
    await practice.locator('.slot').nth(index).click()
    assert.equal(await practice.textContent('.history p'),clue.fact)
    assert.equal(await practice.textContent('.joke details p'),clue.joke[1])
    await practice.click('#dismiss')
  }
  await practice.locator('.slot[data-item="5"]').click()
  await practice.click('#explore')
  await practice.waitForFunction(()=>document.querySelector('model-viewer')?.loaded,null,{timeout:30000})
  assert(await practice.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth))
  await practice.click('#dismiss')
  await practice.waitForSelector('model-viewer',{state:'detached'})
  await practice.route('https://sketchfab.com/**',route=>route.fulfill({body:'Embed test'}))
  await practice.locator('.slot[data-item="2"]').click()
  assert.equal(await practice.locator('iframe').count(),0)
  await practice.click('#explore')
  await practice.waitForSelector('iframe[title="The Seated Scribe in 3D"]')
  await practice.click('#dismiss')
  await practice.waitForSelector('iframe',{state:'detached'})
  for(const lang of languages){
    await practice.selectOption('#language',lang)
    const mona=locale(lang)[9]
    await practice.locator('.slot[data-item="10"]').click()
    assert.equal(await practice.textContent('.joke > p'),mona[5])
    assert.equal(await practice.textContent('.reward h3'),mona[7])
    await practice.click('#quiz')
    assert.equal(await practice.textContent('#task p'),mona[9])
    await practice.click('#dismiss')
  }
  await practice.selectOption('#language','en')
  await practice.getByText('Vault',{exact:true}).click()
  assert.equal(await practice.locator('.mosaic .open').count(),20)
  await practice.click('#final')
  await practice.click('#smile')
  await practice.waitForSelector('.prize')
  await practice.click('#dismiss')
  await practice.getByText('Bags',{exact:true}).click()
  for(let n=1;n<=5;n++){
    await practice.locator('.slot').nth(n-1).click()
    await practice.click('#play')
    if(n===1)await practice.click('.portraitTile:has(span)')
    if(n===2)for(const piece of [0,1,1,3,2,3])await practice.locator('.puzzle button').nth(piece).click()
    if(n===3)await practice.getByText('SEAL',{exact:true}).click()
    if(n===4)await practice.getByText('Ready',{exact:true}).click()
    if(n===5)await practice.getByText('At her hips',{exact:true}).click()
    if(n!==4)await practice.waitForSelector('#task .guide')
    await practice.click('#dismiss')
  }
  console.log('Passed mobile practice, host, guest, photo, duplicate, closure, final ranking')
}finally{await browser.close()}
