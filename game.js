import {clues,translateClues} from './clues.js'
import {t,lang,switchLanguage,frenchTitle} from './i18n.js'
import {url,key} from './config.js'
import {matchLabel,readLabel} from './labels.js'
import {badge,reward,enableViewer} from './rewards.js'
import {say,hint,wing,mapView,awards,treasure,celebrate,listen,challenge,certificate} from './adventure.js'

const $ = s=>document.querySelector(s)
const main = $('main'), dialog = $('dialog'), article = $('article')
const live = Boolean(url && key)
const esc = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const number = n=>String(n).padStart(2,'0')
const tag=key=>t(key.replace(/([a-z])([A-Z])/g,'$1 $2')).replaceAll(' ','')
const tags = c=>'<div class="tags">'+c.tags.map(k=>'#'+tag(k)).join(' ')+'</div>'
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
  target.textContent=t(message)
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
$('#language').onchange=async()=>{
  const name=$('[name=nickname]')?.value, code=$('[name=code]')?.value, selected=$('#goal')?.value
  window.speechSynthesis?.cancel()
  await switchLanguage($('#language').value)
  translateClues()
  if(game)return render()
  home(code||'')
  if(name)$('[name=nickname]').value=name
  if(selected)$('#goal').value=selected
}
$('#rules').onclick=()=>popup(`<h2>${t('How to play')}</h2>
<p>${t('Choose a clue. Photograph the artwork, then scan its French or English title. For the apartments, scan the room name.')}</p>
<p>${t('Each match earns a point, a badge and a joke. Revisit your bag for punchlines and selected 3D models from Sketchfab.')}</p>
<p>${t('Use the map for routes, the vault for treasure and scores for awards. Use headphones to listen.')}</p>
<p>${t(live?'Share your code privately. Everyone with it sees the photos. Ask the host about failed scans. Sync before closing. Ties share rank.':'Multiplayer is paused. Practice photos stay on this device.')}</p>
<p>${t('Use a nickname. Take personal photos only where permitted. Avoid people, flash, lights and selfie sticks. Follow museum signs.')}</p>
<a href="https://www.louvre.fr/en/visit/map-entrances-directions">${t('Museum map')}</a>`)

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
  main.innerHTML=`<div class="hero"><section><small lang="fr" dir="ltr">Paris · Musée du Louvre</small>
  <h1>${t('The Louvre')}<br><em>${t('Treasure Hunt')}</em></h1>
  ${say(t('Bonjour! I’m Pierre. I scattered 20 golden seals around the Louvre. Help me find them! I’d show you the instructions, but… I ate them.'))}
  <form><input name="nickname" dir="auto" required maxlength="22" placeholder="${t('Explorer name')}" aria-label="${t('Explorer name')}">
  <label>${t('Goal')} <select id="goal">${[5,10,15,20].map(n=>`<option value="${n}" ${n===20?'selected':''}>${t('Any {{n}} finds',{n})}</option>`).join('')}</select></label>
  ${live?`<button class="primary" value="create">${t('Create a game')}</button>
  <input name="code" dir="ltr" maxlength="10" placeholder="${t('Game code')}" aria-label="${t('Game code')}" value="${esc(code)}">
  <button value="join">${t('Join game')}</button><button type="button" id="results">${t('View results by code')}</button>`:
  `<button class="primary" value="create">${t('Start practice')}</button>
  ${localStorage.louvrePractice?`<button type="button" id="resume">${t('Resume practice')}</button>`:''}
  <span>${t('Multiplayer is paused. Practice photos stay on this device.')}</span>`}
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
    if(!live && localStorage.louvrePractice && !confirm(t('Replace your practice game?'))) return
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
    img.alt=t('Reopen to retry')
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
  main.innerHTML=`<div class="row"><div><small>${t(game.closed?'Final results':live?'Head to head':'Practice')} ${live?'· <bdi>'+esc(game.code)+'</bdi>':''}</small>
  <h2>${mine?'<bdi>'+esc(mine.name)+'</bdi> · <bdi dir="ltr">'+score(mine)+'/'+goal()+'</bdi>':t('Expedition complete')}</h2></div>
  <div class="row">${live?`<button id="share">${t('Share code')}</button>`:''}
  <button id="audio">${t(sound()?'Chimes on':'Chimes off')}</button>
  ${game.host&&!game.closed?`<button id="end">${t('Close game')}</button>`:''}</div></div>
  ${game.host&&!game.closed&&game.requests?.some(r=>r.state==='waiting')?`<p class="sync">${t('Photos to check · Open Scores')}</p>`:''}
  ${pending().length?`<p class="sync">${pending().length} · ${t(game.closed?'Too late to sync':'Sync pending · keep this page open')}</p>`:''}
  <nav>${['Hunt','Map','Bags','Vault','Scores'].map(key=>`<button data-tab="${key}" class="${tab===key?'active':''}">${t(key)}</button>`).join('')}</nav>
  <section id="view"></section>`
  $('#audio').onclick=()=>{localStorage.pierreSound=sound()?'off':'on';render()}
  if($('#share')) $('#share').onclick=async()=>{
    const text=t('The Louvre Hunt')+' · '+game.code+' '+location.href
    try{
      if(navigator.share) await navigator.share({text})
      else {await navigator.clipboard.writeText(text);tell('Code and link copied')}
    }catch{tell(t('Game code')+' '+game.code)}
  }
  if($('#end')) $('#end').onclick=()=>{
    if(pending().length)return tell('Wait for your phone to sync first.')
    if(game.requests?.some(r=>r.state==='waiting'))return tell('Review pending photos in Scores first.')
    if(confirm(t(live?'Have all phones synced? Freeze all scores permanently? Everyone can still see the bags.':'Finish practice and freeze the score?'))) change('close')
  }
  for(const btn of document.querySelectorAll('nav button')) btn.addEventListener('click',()=>{tab=btn.getAttribute('data-tab');render()})
  const view=$('#view')
  if(tab==='Map'){
    view.innerHTML=mapView(mine?.bag||{})
  }else if(tab==='Vault'){
    if(mine) vault(view,mine)
    else view.textContent=t('Open your original browser to see your own seals.')
  }else if(tab==='Scores'){
    view.innerHTML='<h3>'+t(game.closed?'Final leaderboard':'Leaderboard')+'</h3>'+players.map(p=>
      `<div class="row score"><span><em>${players.findIndex(x=>score(x)===score(p))+1}.</em> ${esc(p.name)}</span><b>${score(p)} / ${goal()}</b></div>`).join('')
    results(view,players,mine)
  }else if(tab==='Bags'){
    view.innerHTML=players.map(p=>`<h3>${esc(p.name)} · ${score(p)}/${goal()}</h3><div class="bag">${clues.map((c,i)=>{
      const id=p.bag[i+1]
      return `<button class="slot" data-item="${i+1}" data-owner="${p.id}">${id?`<img data-photo="${id}" alt="${esc(c.title)}">${p.id===game.me?badge(i+1):''}`:number(i+1)}</button>`
    }).join('')}</div>`).join('')
    view.querySelectorAll('img').forEach(img=>observer.observe(img))
  }else{
    const count=mine?score(mine):0
    view.innerHTML=say(t(count===goal()?'All seals in! Open Vault for the final mystery.':count?'Only {{n}} left. Have you checked the Map? I’m terrible with directions.':'Pick any clue. Ask me for a hint or tap Listen to hear it.',{n:goal()-count}))+
      (area?`<button id="all">${esc(area)} × ${t('Show all wings')}</button>`:'')+
      `<select aria-label="${t('Filter clues')}"><option value="">${t('All themes')}</option>`+
      themes.map(k=>`<option value="${k}">#${tag(k)}</option>`).join('')+'</select><div class="grid"></div>'
    if($('#all'))$('#all').onclick=()=>{area='';render()}
    const picker=view.querySelector('select')
    picker.value=filter
    picker.onchange=()=>{filter=themes[picker.selectedIndex-1]||'';render()}
    $('.grid').innerHTML=clues.map((c,i)=>(filter&&!c.tags.includes(filter))||(area&&wing(i+1)!==area)?'':
      `<button class="card" data-item="${i+1}"><small>${number(i+1)} · ${wing(i+1)} ${mine?.bag[i+1]?'· ✓ '+t('Found'):t(requestState(i+1))}</small>
      <b>${c.section}</b><span>${c.question}</span>${tags(c)}</button>`).join('')
    if(!$('.grid').childElementCount)$('.grid').textContent=t('Try another theme or show all wings.')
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
  ${ready?`<div id="tip"></div><button id="hint">${t('Hint {{n}} of 3',{n:1})}</button>`:''}
  <aside class="history"><small>${t('Did you know?')}</small><p>${c.fact}</p></aside>
  ${id&&own?`<section class="joke"><small>${t('Dad joke unlocked')}</small>
    <p>${c.joke[0]}</p><details><summary>${t('Reveal punchline')}</summary><p>${c.joke[1]}</p></details>
    </section>${reward(item)}<div class="row"><button id="play">${t('Mini-game')}</button><button id="quiz">${t('History quiz')}</button></div><div id="task"></div>`:''}
  ${id?`<img data-photo="${id}" alt="${esc(c.title)}"><small>${t('Found by')} <bdi>${esc(player.name)}</bdi></small>`:''}
  ${id||game.closed?`<h3>${c.title}</h3>${frenchName(item)}${id&&!own&&game.me&&!game.closed?`<button id="vote">${t(game.ballot===id?'★ Your pick':'Vote for this photo')}</button>`:''}`:
  ready&&!['Waiting for host','Pending sync'].includes(requestState(item))?`
  <p>${t('Verify your find to unlock a dad joke.')}</p>
  <p>${t('Only where permitted. No flash or bystanders.')} ${live?t('Everyone with the code can see your photo.'):''}</p>
  <label class="upload">1 · ${t('Add artwork photo')}<input id="artwork" type="file" accept="image/*"></label><div id="preview"></div>`:t(requestState(item)||'Empty slot')}`)
  if($('#vote'))$('#vote').onclick=()=>change('vote',{photo:id})
  extras(item,player)
  if(id) showPhoto($('article img'))
  if(id&&owner===game.me) enableViewer(item,c.title)
  if($('#artwork')) $('#artwork').onchange=async e=>{
    const file=e.target.files[0], preview=$('#preview')
    if(!file) return
    preview.textContent=t('Preparing photo…')
    try{
      const jpeg=await compress(file)
      if(e.target.files[0]!==file) return
      preview.innerHTML=`<img alt="${t('Preview')}">
        <p>${t(item>=19?'Frame only the room name.':'Frame the French or English title on the label.')} ${t('Avoid glare. The label photo stays on your phone.')}</p>
        <label class="upload">2 · ${t('Scan label')}<input id="label" type="file" accept="image/*" capture="environment"></label>
        <p id="scan" role="status"></p><button hidden class="primary">${t('Confirm find · +1')}</button>
        ${live?`<button id="review" hidden>${t('Scan failed · Ask host to check')}</button>`:''}`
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
        status.textContent=t('Reading label… The first scan may take a moment.')
        try{
          const text=await readLabel(label)
          const label_text=matchLabel(item,text)
          if(!label_text){
            status.textContent=text?t('No unique match. Retake just the title.')+' “'+text.slice(0,100)+'”':t('No text found. Move closer and retake the label.')
            return
          }
          status.textContent=t('Label matched')+' · '+c.title
          confirm.onclick=()=>change('find',{item,jpeg,label_text})
          confirm.hidden=false
        }catch{
          status.textContent=t('Could not scan. Check your connection and retry with a clear photo.')
        }finally{
          input.disabled=false
          if(preview.isConnected&&$('#review'))$('#review').hidden=!confirm.hidden
          if(preview.isConnected) (confirm.hidden?status:confirm).scrollIntoView({block:'nearest'})
        }
      }
    }catch{preview.textContent=t('Cannot read photo. Try a JPEG or PNG.')}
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

function frenchName(item){
  return lang==='fr'||!frenchTitle(item)?'':`<p lang="fr" dir="ltr">🇫🇷 ${esc(frenchTitle(item))}</p>`
}
function extras(item,player){
  function narrate(el){
    if(!el||!window.speechSynthesis)return
    const b=document.createElement('button')
    b.className='speak'
    b.textContent='♫ '+t('Listen')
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
      else $('#hint').textContent=t('Hint {{n}} of 3',{n:step+1})
    }
  }
  if(!$('.joke'))return
  const count=score(player)
  if(count%5===0) $('.joke').insertAdjacentHTML('beforebegin',say(t({
    5:'Five seals! High five! Wait, I only have wings.',
    10:'Ten! Half my missing seals. Time for a baguette break.',
    15:'Fifteen! My feathers are standing on end.',
    20:'Twenty! You saved the Louvre. I owe you my finest breadcrumb.'
  }[count])))
  $('.joke details').ontoggle=e=>{if(e.target.open) mark('laugh',item)}
  if(count===goal()){
    const open=document.createElement('button')
    open.className='primary'
    open.textContent=t('All seals found · Open Vault')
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
  view.innerHTML=treasure(mine.bag,goal())+'<h3>'+t('Achievements')+' · '+stats.total+'/6</h3><div class="grid">'+
    stats.medals.map(([title,earned,description])=>`<div class="card"><b>${earned?'🏅':'◇'} ${title}</b>${description}</div>`).join('')+'</div>'
  const key='treasure:'+game.code+':'+game.me
  function unlock(){
    localStorage[key]='found'
    popup(say(t('You found my golden croissant! I hid it in the one place I never look… under my hat.'))+
      `<div class="prize">🥐<div class="chest"></div></div><h3>${t('Keeper of the Golden Seals')}</h3><p>${t('You rescued the lost treasure of the Louvre!')}</p>`)
    celebrate(article,sound())
  }
  if($('#final'))$('#final').onclick=()=>{
    if(localStorage[key])return unlock()
    popup(say(t('My last lock needs a password. What does the mysterious portrait behind the seals do?'))+
      `<div class="route"><button>${t('Winks')}</button><button id="smile">${t('Smiles')}</button><button>${t('Sneezes')}</button></div>`)
    for(const b of article.querySelectorAll('button')) b.onclick=()=>b.id==='smile'?unlock():tell('Look at her mouth and try again!')
  }
}

function results(view,players,mine){
  const waiting=game.requests?.filter(r=>r.state==='waiting')||[]
  if(game.host&&!game.closed&&waiting.length){
    view.insertAdjacentHTML('afterbegin','<h3>'+t('Check photos')+'</h3><div class="route" id="reviews"></div>')
    for(const r of waiting){
      const button=document.createElement('button')
      button.textContent=players.find(p=>p.id===r.player).name+' · '+clues[r.item-1].title
      button.onclick=async()=>{
        try{
          const jpeg=await rpc('inspect',{photo:r.id})
          popup(`<h3>${clues[r.item-1].title}</h3><img alt="${t('Preview')}"><div class="row"><button id="accept">${t('Award point')}</button><button id="decline">${t('Ask to retry')}</button></div>`)
          $('article img').src='data:image/jpeg;base64,'+jpeg
          for(const action of ['accept','decline'])$('#'+action).onclick=()=>change(action,{photo:r.id})
        }catch(error){tell(error.message)}
      }
      $('#reviews').append(button)
    }
  }
  const results=players.map(p=>({...awards(p.bag,marks(p)),name:esc(p.name),photos:Math.max(0,...Object.values(p.bag).map(id=>game.votes?.[String(id)]||0))}))
  view.insertAdjacentHTML('beforeend',`<h3>${t('Special awards')}</h3><p>${t('Bonus titles never change your main score.')} ${live?t('Vote once in Bags for a friend’s photo. You can change your vote before closing.'):''}</p>`+
    Object.entries({detective:'Best detective · no hints',knowledge:'History expert',games:'Mini-game champion',photos:'Best photograph',total:'Most achievements'}).map(([key,name])=>{
      const max=Math.max(...results.map(p=>p[key]))
      return '<p><b>'+t(name)+'</b><br>'+(max?results.filter(p=>p[key]===max).map(p=>p.name).join(' & ')+' · '+max:t('Still up for grabs'))+'</p>'
    }).join(''))
  if(mine&&game.closed){
    view.insertAdjacentHTML('beforeend',`<h3>${t('Your certificate')}</h3><label>${t('Favourite discovery')} <select id="favourite"><option value="">${t('No photo')}</option>`+
      Object.entries(mine.bag).map(([n,id])=>`<option value="${id}">${clues[Number(n)-1].title}</option>`).join('')+`</select></label><button id="download" class="primary">${t('Download certificate')}</button>`)
    $('#download').onclick=async()=>{
      try{
        const photo=$('#favourite').value
        const src=photo?'data:image/jpeg;base64,'+await rpc('photo',{photo}):''
        await certificate(mine,goal(),game.finished||new Date().toISOString().slice(0,10),awards(mine.bag,marks(mine)).medals,src)
      }catch{tell('Try downloading again without a photo.')}
    }
  }
}
