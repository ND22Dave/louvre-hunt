import {clues} from './clues.js'
import {url,key} from './config.js'
import {matchLabel,readLabel} from './labels.js'
import {badge,reward,enableViewer} from './rewards.js'
import {say,hint,wing,mapView,awards,treasure,celebrate,listen,challenge,certificate} from './adventure.js'

const $ = s=>document.querySelector(s)
const main = $('main'), dialog = $('dialog'), article = $('article')
const live = Boolean(url && key)
const esc = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const number = n=>String(n).padStart(2,'0')
const tags = c=>'<div class="tags">'+c.tags.map(t=>'#'+t).join(' ')+'</div>'
const score = p=>Object.keys(p.bag).length
const themes=[...new Set(clues.flatMap(c=>c.tags))].sort()
const photos = new Map()
let game, tab='Hunt', filter='', revision=0, busy=false, notice
let area='',syncing=false
const goal=()=>game.goal||20
const mineNow=()=>game.players.find(p=>p.id===game.me)
const marks=p=>game.marks?.[p.id]||[]
const sound=()=>localStorage.pierreSound==='on'
const pending=()=>JSON.parse(localStorage['queue:'+game.code]||'[]')
function enqueue(action,data){
  const list=pending()
  if(!list.some(x=>x.action===action&&x.data.item===data.item)){
    list.push({action,data})
    localStorage['queue:'+game.code]=JSON.stringify(list)
  }
}
function remember(){
  if(!live) return
  try{localStorage['hunt:'+game.code]=JSON.stringify(game)}catch{tell('Storage full. Keep this page open.')}
}
function mark(action,item){
  if(game.closed||!game.me||marks(mineNow()).includes(action+item))return
  enqueue(action,{item})
  sync()
}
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
  dialog.scrollTop=0
}
$('#dismiss').onclick=()=>dialog.close()
dialog.addEventListener('close',()=>{
  window.speechSynthesis?.cancel()
  if(!dialog.open) article.replaceChildren()
})
$('#rules').onclick=()=>popup(`<small>Field guide</small><h2>How to play</h2>
<p>Play head to head. Share the code privately and keep the host’s original browser. Add an artwork photo for your bag, then photograph its label. Frame the French or English title closely. For the two apartment clues, scan the room name.</p>
<p>Your device reads the label. Only the matched title and artwork photo are submitted. Retake a blurry or mismatched label without losing the artwork preview.</p>
<p>Each clue includes a history fact. Verify your find to earn a badge and a dad joke. Reopen your bag to share the punchline or explore selected sculptures in 3D. Some models load from Sketchfab when you tap Explore.</p>
<p>Find any works up to the host’s goal. Each earns one point. Ties share rank. Votes and mini-games earn separate awards. Everyone with the code can browse the bags and final scores.</p>
<p>Try Map for a route, Vault for the treasure and Scores for awards. If scanning fails, send the photo to the host. Keep the page open until pending finds sync before the host closes. Use headphones for narration.</p>
<p>Use a nickname. Keep people out of frame. For personal use only in permanent galleries where permitted. No flash, lights or selfie sticks. Follow posted signs and skip unavailable works.</p>
<a href="https://www.louvre.fr/en/visit/map-entrances-directions">Museum map</a>`)

async function rpc(action,data={}){
  if(!live){
    const local=JSON.parse(localStorage.louvrePractice||'null')
    if(action==='create') return {code:'PRACTICE',goal:data.target,marks:{local:[]},host:true,me:'local',closed:false,players:[{id:'local',name:data.nickname,bag:{}}]}
    if(!local) throw Error('Practice game missing')
    if(action==='photo') return localStorage['practicePhoto'+data.photo]
    if(action==='close'){local.closed=true;local.finished=new Date().toISOString().slice(0,10)}
    if(['win','quiz','hint','laugh'].includes(action)){
      local.marks ||= {local:[]}
      local.marks.local.push(action+data.item)
    }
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
  if(!response.ok) throw Object.assign(Error(result.message||'Connection failed'),{rejected:response.status<500})
  return result
}

async function change(action,data={}){
  if(busy) return
  busy=true
  ++revision
  try{
    let next
    try{next=await rpc(action,data)}
    catch(error){
      if(!error.rejected&&live&&['find','review'].includes(action)){
        enqueue(action,data)
        dialog.close()
        render()
        tell('Saved on this phone. Keep the game open to sync.')
        return
      }
      const cache=localStorage['hunt:'+(data.code_input||invite)]
      if(action!=='read'||!cache||error.rejected)throw error
      next=JSON.parse(cache)
    }
    if(!live) localStorage.louvrePractice=JSON.stringify(next)
    if(!next.me && !next.closed){ home(next.code); return }
    if(!game && next.closed) tab='Scores'
    game=next
    remember()
    if(live) history.replaceState(null,'','#'+game.code)
    if(action==='close') tab='Scores'
    dialog.close()
    render()
    if(action==='find'){
      detail(data.item,game.me)
      celebrate(article,sound())
    }
    if(action==='review') tell('Photo sent to the host.')
    if(action==='vote')tell('Your vote is in!')
  }catch(e){tell(e.message)}
  finally{busy=false;if(game&&pending().length&&navigator.onLine)sync()}
}

function home(code=''){
  main.innerHTML=`<div class="hero"><section><small>Paris · Musée du Louvre</small>
  <h1>The Louvre<br><em>Treasure Hunt</em></h1>
  ${say('Bonjour! I’m Pierre. I scattered 20 golden seals around the Louvre. Help me find them! I’d show you the instructions, but… I ate them.')}
  <form><input name="nickname" required maxlength="22" placeholder="Explorer name" aria-label="Explorer name">
  <label>Host’s goal <select id="goal">${[5,10,15,20].map(n=>`<option value="${n}" ${n===20?'selected':''}>Any ${n} finds</option>`).join('')}</select></label>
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
    change(e.submitter.value,{nickname,code_input:live?readCode():'',target:Number($('#goal').value)})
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
  <h2>${mine?esc(mine.name)+' · '+score(mine)+'/'+goal():'Expedition complete'}</h2></div>
  <div class="row">${live?'<button id="share">Share code</button>':''}
  <button id="audio">Chimes ${sound()?'on':'off'}</button>
  ${game.host&&!game.closed?'<button id="end">Close game</button>':''}</div></div>
  ${game.host&&!game.closed&&game.requests?.some(r=>r.state==='waiting')?'<p class="sync">Photos to check · Open Scores</p>':''}
  ${pending().length?`<p class="sync">${pending().length} updates ${game.closed?'could not count after closing':'waiting to sync · keep this page open'}</p>`:''}
  <nav>${['Hunt','Map','Bags','Vault','Scores'].map(t=>`<button class="${tab===t?'active':''}">${t}</button>`).join('')}</nav>
  <section id="view"></section>`
  $('#audio').onclick=()=>{localStorage.pierreSound=sound()?'off':'on';render()}
  if($('#share')) $('#share').onclick=async()=>{
    const text='Louvre Hunt · '+game.code+' '+location.href
    try{
      if(navigator.share) await navigator.share({text})
      else {await navigator.clipboard.writeText(text);tell('Code and link copied')}
    }catch{tell('Game code '+game.code)}
  }
  if($('#end')) $('#end').onclick=()=>{
    if(pending().length)return tell('Wait for your phone to sync first.')
    if(game.requests?.some(r=>r.state==='waiting'))return tell('Review pending photos in Scores first.')
    if(confirm('Have all phones synced? Freeze all scores permanently? Everyone can still see the bags.')) change('close')
  }
  for(const btn of document.querySelectorAll('nav button')) btn.addEventListener('click',()=>{tab=btn.textContent;render()})
  const view=$('#view')
  if(tab==='Map'){
    view.innerHTML=mapView(mine?.bag||{})
  }else if(tab==='Vault'){
    if(mine) vault(view,mine)
    else view.innerHTML='<p>Open your original browser to see your own seals.</p>'
  }else if(tab==='Scores'){
    view.innerHTML='<h3>'+(game.closed?'Final leaderboard':'Leaderboard')+'</h3>'+players.map(p=>
      `<div class="row score"><span><em>${players.findIndex(x=>score(x)===score(p))+1}.</em> ${esc(p.name)}</span><b>${score(p)} / ${goal()}</b></div>`).join('')
    results(view,players,mine)
  }else if(tab==='Bags'){
    view.innerHTML=players.map(p=>`<h3>${esc(p.name)} · ${score(p)}/${goal()}</h3><div class="bag">${clues.map((c,i)=>{
      const id=p.bag[i+1]
      return `<button class="slot" data-item="${i+1}" data-owner="${p.id}">${id?`<img data-photo="${id}" alt="${c.title}">${p.id===game.me?badge(i+1):''}`:number(i+1)}</button>`
    }).join('')}</div>`).join('')
    view.querySelectorAll('img').forEach(img=>observer.observe(img))
  }else{
    const count=mine?score(mine):0
    view.innerHTML=say(count===goal()?'All seals in! Open Vault for the final mystery.':count? `Only ${goal()-count} left. Have you checked the Map? I’m terrible with directions.`:'Pick any clue. Ask me for a hint or tap Listen to hear it.')+
      (area?`<button id="all">${esc(area)} × Show all wings</button>`:'')+
      '<select aria-label="Filter clues"><option value="">All themes</option>'+
      themes.map(t=>`<option value="${t}">#${t}</option>`).join('')+'</select><div class="grid"></div>'
    if($('#all'))$('#all').onclick=()=>{area='';render()}
    $('select').value=filter
    const picker=view.querySelector('select')
    picker.onchange=()=>{filter=themes[picker.selectedIndex-1]||'';render()}
    $('.grid').innerHTML=clues.map((c,i)=>(filter&&!c.tags.includes(filter))||(area&&wing(i+1)!==area)?'':
      `<button class="card" data-item="${i+1}"><small>${number(i+1)} · ${wing(i+1)} ${mine?.bag[i+1]?'· ✓ Found':requestState(i+1)}</small>
      <b>${c.section}</b><span>${c.question}</span>${tags(c)}</button>`).join('')
    if(!$('.grid').childElementCount)$('.grid').textContent='Try another theme or show all wings.'
  }
  view.onclick=e=>{
    const zone=e.target.closest('[data-wing]')
    if(zone){area=zone.dataset.wing;filter='';tab='Hunt';render();return}
    const btn=e.target.closest('[data-item]')
    if(btn) detail(Number(btn.dataset.item),btn.dataset.owner||game.me)
  }
}

function detail(item,owner){
  const c=clues[item-1], player=game.players.find(p=>p.id===owner), id=player?.bag[item]
  const own=owner===game.me&&!!player
  const ready=own&&!game.closed&&!id&&score(player)<goal()
  popup(`<small>${number(item)} · ${wing(item)}</small><h3>${c.section}</h3>${tags(c)}
  <p id="question">${c.question}</p>
  ${ready?'<div id="tip"></div><button id="hint">Hint 1 of 3</button>':''}
  <aside class="history"><small>Did you know?</small><p>${c.fact}</p></aside>
  ${id&&own?`<section class="joke"><small>Dad joke unlocked</small>
    <p>${c.joke[0]}</p><details><summary>Reveal punchline</summary><p>${c.joke[1]}</p></details>
    </section>${reward(item)}<div class="row"><button id="play">Mini-game</button><button id="quiz">History quiz</button></div><div id="task"></div>`:''}
  ${id?`<img data-photo="${id}" alt="${c.title}"><small>Found by ${esc(player.name)}</small>`:''}
  ${id||game.closed?`<h3>${c.title}</h3>${id&&!own&&game.me&&!game.closed?`<button id="vote">${game.ballot===id?'★ Your pick':'Vote for this photo'}</button>`:''}`:
  ready&&!['Waiting for host','Pending sync'].includes(requestState(item))?`
  <p>Verify your find to unlock a dad joke.</p>
  <p>Only where permitted. No flash or bystanders. Everyone with the code can see your photo.</p>
  <label class="upload">1 · Add artwork photo<input id="artwork" type="file" accept="image/*"></label><div id="preview"></div>`:requestState(item)||'Empty slot'}`)
  if($('#vote'))$('#vote').onclick=()=>change('vote',{photo:id})
  extras(item,player)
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
        <p id="scan" role="status"></p><button hidden class="primary">Confirm find · +1</button>
        ${live?'<button id="review" hidden>Scan failed · Ask host to check</button>':''}`
      if($('#review'))$('#review').onclick=()=>change('review',{item,jpeg})
      preview.querySelector('img').src='data:image/jpeg;base64,'+jpeg
      const input=preview.querySelector('#label'), status=preview.querySelector('#scan'), confirm=preview.querySelector('button')
      input.scrollIntoView({block:'nearest'})
      input.onchange=async()=>{
        const label=input.files[0]
        if(!label) return
        input.value=''
        input.disabled=true
        confirm.hidden=true
        if($('#review'))$('#review').hidden=true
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
          if(preview.isConnected&&$('#review'))$('#review').hidden=!confirm.hidden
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
if('serviceWorker' in navigator && location.hostname!=='test.invalid')
  navigator.serviceWorker.register('./sw.js').catch(()=>tell('Offline reload unavailable. Keep this page open.'))
window.addEventListener('online',sync)
setInterval(sync,6000)
async function sync(){
  if(!game||game.closed||busy||syncing||document.hidden||!navigator.onLine) return
  syncing=true
  const start=revision
  try{
    let next=await rpc('read')
    const queueKey='queue:'+game.code
    let changed=false
    while(!next.closed&&pending().length&&start===revision){
      const {action,data}=pending()[0]
      try{
        next=await rpc(action,data)
        if(!live)localStorage.louvrePractice=JSON.stringify(next)
      }catch(error){
        if(!error.rejected)throw error
        tell(error.message)
      }
      localStorage[queueKey]=JSON.stringify(pending().slice(1))
      changed=true
    }
    if(start!==revision||(!changed&&JSON.stringify(next)===JSON.stringify(game))) return
    const old=mineNow()
    game=next
    remember()
    if(game.closed){dialog.close();tab='Scores'}
    render()
    if(old&&score(mineNow())>score(old)&&!dialog.open){
      const item=Object.keys(mineNow().bag).find(i=>!old.bag[i])
      detail(Number(item),game.me)
      celebrate(article,sound())
    }
  }catch{tell('Connection lost · retrying')}
  finally{syncing=false}
}

function requestState(item){
  if(pending().some(x=>x.data.item===item&&['find','review'].includes(x.action)))return 'Pending sync'
  const request=game.requests?.find(r=>r.player===game.me&&r.item===item)
  return request?(request.state==='waiting'?'Waiting for host':'Try another photo'):''
}

function extras(item,player){
  function narrate(el){
    if(!el||!window.speechSynthesis)return
    const b=document.createElement('button')
    b.className='speak'
    b.textContent='♫ Listen'
    b.onclick=()=>listen(el.innerText)
    el.after(b)
  }
  narrate($('#question'))
  narrate($('.history p'))
  narrate($('.joke > p'))
  narrate($('.joke details p'))
  if($('#hint')){
    let step=0
    $('#hint').onclick=()=>{
      mark('hint',item)
      $('#tip').innerHTML=say(hint(item,step++))
      narrate($('#tip .guide'))
      if(step===3)$('#hint').hidden=true
      else $('#hint').textContent='Hint '+(step+1)+' of 3'
    }
  }
  if(!$('.joke'))return
  const count=score(player)
  if(count%5===0) $('.joke').insertAdjacentHTML('beforebegin',say({
    5:'Five seals! High five! Wait, I only have wings.',
    10:'Ten! Half my missing seals. Time for a baguette break.',
    15:'Fifteen! My feathers are standing on end.',
    20:'Twenty! You saved the Louvre. I owe you my finest breadcrumb.'
  }[count]))
  $('.joke details').ontoggle=e=>{if(e.target.open) mark('laugh',item)}
  if(count===goal()){
    const open=document.createElement('button')
    open.className='primary'
    open.textContent='All seals found · Open Vault'
    open.onclick=()=>{dialog.close();tab='Vault';render()}
    $('.joke').before(open)
  }
  for(const [selector,action] of [['#play','win'],['#quiz','quiz']]){
    const button=$(selector)
    if(marks(player).includes(action+item))button.textContent+=' ✓'
    button.onclick=()=>{
      const task=$('#task')
      challenge(task,item,()=>{
        mark(action,item)
        if(!button.textContent.includes('✓'))button.textContent+=' ✓'
        celebrate(article,sound())
      },action==='quiz')
      task.scrollIntoView({block:'center'})
    }
  }
}

function vault(view,mine){
  const stats=awards(mine.bag,marks(mine))
  view.innerHTML=treasure(mine.bag,goal())+'<h3>Achievements · '+stats.total+'/6</h3><div class="grid">'+
    stats.medals.map(([title,earned,description])=>`<div class="card"><b>${earned?'🏅':'◇'} ${title}</b>${description}</div>`).join('')+'</div>'
  const key='treasure:'+game.code+':'+game.me
  function unlock(){
    localStorage[key]='found'
    popup(say('You found my golden croissant! I hid it in the one place I never look… under my hat.')+
      '<div class="prize">🥐<div class="chest"></div></div><h3>Keeper of the Golden Seals</h3><p>You rescued the lost treasure of the Louvre!</p>')
    celebrate(article,sound())
  }
  if($('#final'))$('#final').onclick=()=>{
    if(localStorage[key])return unlock()
    popup(say('My last lock needs a password. What does the mysterious portrait behind the seals do?')+
      '<div class="route"><button>Winks</button><button id="smile">Smiles</button><button>Sneezes</button></div>')
    for(const b of article.querySelectorAll('button')) b.onclick=()=>b.id==='smile'?unlock():tell('Look at her mouth and try again!')
  }
}

function results(view,players,mine){
  const waiting=game.requests?.filter(r=>r.state==='waiting')||[]
  if(game.host&&!game.closed&&waiting.length){
    view.insertAdjacentHTML('afterbegin','<h3>Check photos</h3><div class="route" id="reviews"></div>')
    for(const r of waiting){
      const button=document.createElement('button')
      button.textContent=players.find(p=>p.id===r.player).name+' · '+clues[r.item-1].title
      button.onclick=async()=>{
        try{
          const jpeg=await rpc('inspect',{photo:r.id})
          popup('<h3>'+clues[r.item-1].title+'</h3><img alt="Photo awaiting review"><div class="row"><button id="accept">Award point</button><button id="decline">Ask to retry</button></div>')
          $('article img').src='data:image/jpeg;base64,'+jpeg
          for(const action of ['accept','decline'])$('#'+action).onclick=()=>change(action,{photo:r.id})
        }catch(error){tell(error.message)}
      }
      $('#reviews').append(button)
    }
  }
  const results=players.map(p=>({...awards(p.bag,marks(p)),name:esc(p.name),photos:Math.max(0,...Object.values(p.bag).map(id=>game.votes?.[String(id)]||0))}))
  view.insertAdjacentHTML('beforeend','<h3>Special awards</h3><p>Bonus titles never change your main score. Open a friend’s photo in Bags to vote. Each player has one vote and can move it before closing.</p>'+
    Object.entries({detective:'Best detective · no hints',knowledge:'History expert',games:'Mini-game champion',photos:'Best photograph',total:'Most achievements'}).map(([key,name])=>{
      const max=Math.max(...results.map(p=>p[key]))
      return '<p><b>'+name+'</b><br>'+(max?results.filter(p=>p[key]===max).map(p=>p.name).join(' & ')+' · '+max:'Still up for grabs')+'</p>'
    }).join(''))
  if(mine&&game.closed){
    view.insertAdjacentHTML('beforeend','<h3>Your certificate</h3><label>Favourite discovery <select id="favourite"><option value="">No photo</option>'+
      Object.entries(mine.bag).map(([n,id])=>`<option value="${id}">${clues[Number(n)-1].title}</option>`).join('')+'</select></label><button id="download" class="primary">Download certificate</button>')
    $('#download').onclick=async()=>{
      try{
        const photo=$('#favourite').value
        const src=photo?'data:image/jpeg;base64,'+await rpc('photo',{photo}):''
        await certificate(mine,goal(),game.finished||new Date().toISOString().slice(0,10),awards(mine.bag,marks(mine)).medals,src)
      }catch{tell('Try downloading again without a photo.')}
    }
  }
}
