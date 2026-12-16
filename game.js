import {clues} from './clues.js'
import {url,key} from './config.js'
import {matchLabel,readLabel} from './labels.js'
import {badge,reward,enableViewer} from './rewards.js'

const $ = s=>document.querySelector(s)
const main = $('main'), dialog = $('dialog'), article = $('article')
const live = Boolean(url && key)
const esc = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const number = n=>String(n).padStart(2,'0')
const tags = c=>'<div class="tags">'+c.tags.map(t=>'#'+t).join(' ')+'</div>'
const score = p=>Object.keys(p.bag).length
const photos = new Map()
let game, tab='Hunt', filter='', revision=0, busy=false, notice
const invite = location.hash.slice(1).toUpperCase()
const credential = localStorage.louvreToken ||= crypto.randomUUID()

function tell(message){
  const target=dialog.open ? $('article output') : $('body>[role=status]')
  clearTimeout(notice)
  target.textContent=message
  notice=setTimeout(()=>target.textContent='',6000)
}
function popup(html){
  article.innerHTML=html+'<output role="alert"></output>'
  dialog.showModal()
}
$('#dismiss').onclick=()=>dialog.close()
dialog.addEventListener('close',()=>{
  if(!dialog.open) article.replaceChildren()
})
$('#rules').onclick=()=>popup(`<small>Field guide</small><h2>How to play</h2>
<p>Play head to head. Share the code privately and keep the host’s original browser. Add an artwork photo for your bag, then photograph its label. Frame the French or English title closely. For the two apartment clues, scan the room name.</p>
<p>Your device reads the label. Only the matched title and artwork photo are submitted. Retake a blurry or mismatched label without losing the artwork preview.</p>
<p>Each clue includes a history fact. Verify your find to earn a badge and a dad joke. Reopen your bag to share the punchline or explore selected sculptures in 3D. Some models load from Sketchfab when you tap Explore.</p>
<p>Each unique find earns one point. Most finds wins, and ties share rank. Everyone with the code can browse the bags and final scores.</p>
<p>Use a nickname. Keep people out of frame. For personal use only in permanent galleries where permitted. No flash, lights or selfie sticks. Follow posted signs and skip unavailable works.</p>
<a href="https://www.louvre.fr/en/visit/map-entrances-directions">Museum map</a>`)

async function rpc(action,data={}){
  if(!live){
    const local=JSON.parse(localStorage.louvrePractice||'null')
    if(action==='create') return {code:'PRACTICE',host:true,me:'local',closed:false,players:[{id:'local',name:data.nickname,bag:{}}]}
    if(!local) throw Error('Practice game missing')
    if(action==='photo') return localStorage['practicePhoto'+data.photo]
    if(action==='close') local.closed=true
    if(action==='find'){
      if(local.closed) throw Error('Game closed')
      const id=crypto.randomUUID()
      localStorage['practicePhoto'+id]=data.jpeg
      local.players[0].bag[data.item]=id
    }
    return local
  }
  const response=await fetch(url+'/rest/v1/rpc/louvre',{
    method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
    body:JSON.stringify({action,credential,code_input:game?.code||invite,...data}),
    signal:AbortSignal.timeout(20000)
  })
  const result=await response.json()
  if(!response.ok) throw Error(result.message||'Connection failed')
  return result
}

async function change(action,data={}){
  if(busy) return
  busy=true
  ++revision
  try{
    const next=await rpc(action,data)
    if(!live) localStorage.louvrePractice=JSON.stringify(next)
    if(!next.me && !next.closed){ home(next.code); return }
    if(!game && next.closed) tab='Scores'
    game=next
    if(live) history.replaceState(null,'','#'+game.code)
    if(action==='close') tab='Scores'
    dialog.close()
    render()
    if(action==='find') detail(data.item,game.me)
  }catch(e){tell(e.message)}
  finally{busy=false}
}

function home(code=''){
  main.innerHTML=`<div class="hero"><section><small>Paris · Musée du Louvre</small>
  <h1>The Louvre<br><em>Treasure Hunt</em></h1>
  <p>Twenty treasures. Eight trails. Follow the clues and fill your explorer’s bag, one photo at a time.</p>
  <form><input name="nickname" required maxlength="22" placeholder="Explorer name" aria-label="Explorer name">
  ${live?`<button class="primary" value="create">Create a game</button>
  <input name="code" maxlength="10" placeholder="Game code" aria-label="Game code" value="${esc(code)}">
  <button value="join">Join game</button><button type="button" id="results">View results by code</button>`:
  `<button class="primary" value="create">Start practice</button>
  ${localStorage.louvrePractice?'<button type="button" id="resume">Resume practice</button>':''}
  <span>Practice only · Photos stay on this device.<br>Multiplayer awaits Supabase setup.</span>`}
  </form></section><div class="portrait"><div id="seal" aria-hidden="true">✦</div></div></div>`
  const seal=$('#seal')
  import('./jewel.js').then(m=>m.mount(seal)).catch(()=>{seal.textContent='✦'})
  const form=$('form')
  const readCode=()=>form.elements.namedItem('code').value.trim().toUpperCase()
  if($('#results')) $('#results').onclick=()=>change('read',{code_input:readCode()})
  if($('#resume')) $('#resume').onclick=()=>change('read')
  if(live && code){
    const create=form.querySelector('[value=create]')
    create.className=''
    form.append(create)
    form.querySelector('[value=join]').className='primary'
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const nickname=form.elements.namedItem('nickname').value.trim()
    if(!nickname) return tell('Enter a name')
    if(!live && localStorage.louvrePractice && !confirm('Replace your practice game?')) return
    change(e.submitter.value,{nickname,code_input:live?readCode():''})
  }
}

async function showPhoto(img){
  try{
    const photo=img.dataset.photo
    if(!photos.has(photo)) photos.set(photo,rpc('photo',{photo}))
    img.src='data:image/jpeg;base64,'+await photos.get(photo)
  }catch{
    photos.delete(img.dataset.photo)
    img.alt='Reopen to retry'
  }
}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting){
    observer.unobserve(entry.target)
    showPhoto(entry.target)
  }
})
function render(){
  observer.disconnect()
  const players=[...game.players].sort((a,b)=>score(b)-score(a))
  const mine=players.find(p=>p.id===game.me)
  main.innerHTML=`<div class="row"><div><small>${game.closed?'Final results':live?'Head to head':'Practice'} · ${game.code}</small>
  <h2>${mine?esc(mine.name)+' · '+score(mine)+'/20':'Expedition complete'}</h2></div>
  <div class="row">${live?'<button id="share">Share code</button>':''}
  ${game.host&&!game.closed?'<button id="end">Close game</button>':''}</div></div>
  <nav>${['Hunt','Bags','Scores'].map(t=>`<button class="${tab===t?'active':''}">${t}</button>`).join('')}</nav>
  <section id="view"></section>`
  if($('#share')) $('#share').onclick=async()=>{
    const text='Louvre Hunt · '+game.code+' '+location.href
    try{
      if(navigator.share) await navigator.share({text})
      else {await navigator.clipboard.writeText(text);tell('Code and link copied')}
    }catch{tell('Game code '+game.code)}
  }
  if($('#end')) $('#end').onclick=()=>{
    if(confirm('Freeze all scores permanently? Everyone can still see the bags.')) change('close')
  }
  for(const btn of document.querySelectorAll('nav button')) btn.addEventListener('click',()=>{tab=btn.textContent;render()})
  const view=$('#view')
  if(tab==='Scores'){
    view.innerHTML='<h3>'+(game.closed?'Final leaderboard':'Leaderboard')+'</h3>'+players.map(p=>
      `<div class="row score"><span><em>${players.findIndex(x=>score(x)===score(p))+1}.</em> ${esc(p.name)}</span><b>${score(p)} / 20</b></div>`).join('')
  }else if(tab==='Bags'){
    view.innerHTML=players.map(p=>`<h3>${esc(p.name)} · ${score(p)}/20</h3><div class="bag">${clues.map((c,i)=>{
      const id=p.bag[i+1]
      return `<button class="slot" data-item="${i+1}" data-owner="${p.id}">${id?`<img data-photo="${id}" alt="${c.title}">${p.id===game.me?badge(i+1):''}`:number(i+1)}</button>`
    }).join('')}</div>`).join('')
    view.querySelectorAll('img').forEach(img=>observer.observe(img))
  }else{
    view.innerHTML='<select aria-label="Filter clues"><option value="">All 20 clues</option>'+
      [...new Set(clues.flatMap(c=>c.tags))].sort().map(t=>`<option value="${t}">#${t}</option>`).join('')+'</select><div class="grid"></div>'
    $('select').value=filter
    $('select').onchange=e=>{filter=e.target.value;render()}
    $('.grid').innerHTML=clues.map((c,i)=>filter&&!c.tags.includes(filter)?'':
      `<button class="card" data-item="${i+1}"><small>${number(i+1)} · ${c.wing} ${mine?.bag[i+1]?'· ✓ Found':''}</small>
      <b>${c.section}</b><span>${c.question}</span>${tags(c)}</button>`).join('')
  }
  view.onclick=e=>{
    const btn=e.target.closest('[data-item]')
    if(btn) detail(Number(btn.dataset.item),btn.dataset.owner||game.me)
  }
}

function detail(item,owner){
  const c=clues[item-1], player=game.players.find(p=>p.id===owner), id=player?.bag[item]
  popup(`<small>${number(item)} · ${c.wing}</small><h3>${c.section}</h3>${tags(c)}
  <p>${c.question}</p>
  <aside class="history"><small>Did you know?</small><p>${c.fact}</p></aside>
  ${id&&owner===game.me?`<section class="joke"><small>Dad joke unlocked</small>
    <p>${c.joke[0]}</p><details><summary>Reveal punchline</summary><p>${c.joke[1]}</p></details>
    </section>${reward(item)}`:''}
  ${id?`<img data-photo="${id}" alt="${c.title}"><small>Found by ${esc(player.name)}</small>`:''}
  ${id||game.closed?`<h3>${c.title}</h3>`:
  owner===game.me?`<details><summary>Reveal the name</summary>${c.title}</details>
  <p>Verify your find to unlock a dad joke.</p>
  <p>Only where permitted. No flash or bystanders. Everyone with the code can see your photo.</p>
  <label class="upload">1 · Add artwork photo<input id="artwork" type="file" accept="image/*"></label><div id="preview"></div>`:'Empty slot'}`)
  if(id) showPhoto($('article img'))
  if(id&&owner===game.me) enableViewer(item,c.title)
  if($('#artwork')) $('#artwork').onchange=async e=>{
    const file=e.target.files[0], preview=$('#preview')
    if(!file) return
    preview.textContent='Preparing photo…'
    try{
      const jpeg=await compress(file)
      if(e.target.files[0]!==file) return
      preview.innerHTML=`<img alt="Preview">
        <p>Frame just the ${item>=19?'room name':'title on the museum label'}. Hold steady and avoid glare. This photo stays on your device.</p>
        <label class="upload">2 · Scan label<input id="label" type="file" accept="image/*" capture="environment"></label>
        <p id="scan" role="status"></p><button hidden class="primary">Confirm find · +1</button>`
      preview.querySelector('img').src='data:image/jpeg;base64,'+jpeg
      const input=preview.querySelector('#label'), status=preview.querySelector('#scan'), confirm=preview.querySelector('button')
      input.scrollIntoView({block:'nearest'})
      input.onchange=async()=>{
        const label=input.files[0]
        if(!label) return
        input.value=''
        input.disabled=true
        confirm.hidden=true
        status.textContent='Reading label… The first scan may take a moment.'
        try{
          const text=await readLabel(label)
          const label_text=matchLabel(item,text)
          if(!label_text){
            status.textContent=text?'No unique match. Retake just the title. Read “'+text.slice(0,100)+'”':'No text found. Move closer and retake the label.'
            return
          }
          status.textContent='Label matched · '+c.title
          confirm.onclick=()=>change('find',{item,jpeg,label_text})
          confirm.hidden=false
        }catch{
          status.textContent='Could not scan. Check your connection and retry with a clear photo.'
        }finally{
          input.disabled=false
          if(preview.isConnected) (confirm.hidden?status:confirm).scrollIntoView({block:'nearest'})
        }
      }
    }catch{preview.textContent='Cannot read photo. Try a JPEG or PNG.'}
  }
}

async function compress(file){
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  try{
    for(let limit=800;limit>=200;limit*=.75){
      const scale=Math.min(1,limit/Math.max(image.width,image.height))
      canvas.width=Math.max(1,Math.round(image.width*scale))
      canvas.height=Math.max(1,Math.round(image.height*scale))
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
      const jpeg=canvas.toDataURL('image/jpeg',.72).split(',')[1]
      if(jpeg.length<=150000) return jpeg
    }
    throw Error('Photo too large')
  }finally{image.close()}
}

home(invite)
if(live && invite) change('read')
setInterval(async()=>{
  if(!live||!game||game.closed||busy||document.hidden) return
  const start=revision
  try{
    const next=await rpc('read')
    if(start!==revision||JSON.stringify(next)===JSON.stringify(game)) return
    game=next
    if(game.closed){dialog.close();tab='Scores'}
    render()
  }catch{tell('Connection lost · retrying')}
},6000)
