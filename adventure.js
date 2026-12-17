import {clues} from './clues.js'
import {badge} from './rewards.js'
import {t,lang,entry,frenchTitle} from './i18n.js'

const pierre=`<svg class="pierre" aria-hidden="true" viewBox="0 0 116 110">
<ellipse fill="#16104e" opacity=".36" cx="55" cy="101" rx="42" ry="6"/>
<path stroke="#ffad42" stroke-width="6" stroke-linecap="round" d="M51 87v12h9m9-12v12h9"/>
<path fill="#6270d9" stroke="#281d57" stroke-width="3" d="M8 66l25 4Q28 50 47 38C38 2 97-1 93 34L81 53C109 104 31 109 8 66Z"/>
<path fill="#71ede1" d="M40 48q22 13 43-4l3 16q-30 17-46-12"/>
<path fill="#babaff" d="M28 75q19-35 40 3-12 22-40-3"/>
<path fill="#ffad42" d="M85 30l24 7-23 8Z"/>
<circle fill="white" cx="76" cy="30" r="11"/><circle fill="#261647" cx="80" cy="30" r="6"/><circle fill="white" cx="82" cy="27" r="2"/>
<path fill="#ff5376" d="M38 22Q43 1 67 6l3-5 6 2-3 5q13 3 16 10Z M39 49Q57 68 84 51L73 66Q43 65 39 49L12 54l8-9-9-5Z"/></svg>`
export const say=text=>`<div class="guide">${pierre}<div><small>${t('Pierre the pigeon')}</small><div>${text}</div></div></div>`

const hints=[
 [338,'I guard a doorway but never blink.','Look for huge stone paws with writing on them.'],
 [635,'My office chair is the floor.','Look for a white skirt and a scroll across two knees.'],
 [227,'I’m a rule book too heavy to carry.','Spot two figures at the very top of a tall black stone.'],
 [229,'Walk around me to make me walk.','Look for a curly beard under a tall hat.'],
 [346,'I dress in stone from the waist down.','Look for white marble folds slipping over one knee.'],
 [703,'I have wings but no head for heights.','Look up the big stairs for two wings above a grey ship.'],
 [348,'I hunt without a shopping list.','Look for antlers beside a short tunic.'],
 [403,'My alarm clock is a kiss.','Two long wings make a V over a couple.'],
 [403,'I was made for a tomb I never saw.','Find a marble man with his eyes shut and a band across his chest.'],
 [711,'My smile went missing in 1911.','Look for a dark veil and a tiny bridge behind one shoulder.'],
 [711,'My party is big enough to fill a wall.','Spot white dogs near the musicians at the front.'],
 [710,'My nursery is a cave.','Find the pointing finger beside a woman in blue.'],
 [700,'My three colours fly over Paris.','Find red, white and blue above a yellow dress.'],
 [700,'My passengers need a rescue.','Find a red cloth above a triangle of people.'],
 [702,'My hat is about to change heads.','Look for a long red cloak behind a kneeling woman.'],
 [102,'Our drinking fountain was fit for a king.','Find two horses with their front legs in the air.'],
 [214,'A deer makes a very unusual pillow.','Find a woman resting beside tall antlers and dogs.'],
 [105,'I tried to split a tree. It held on.','Find a lion behind a twisting marble figure.'],
 [544,'I light a palace without touching the floor.','Look up over red seats for a waterfall of crystal.'],
 [548,'Passing the salt here could take all day.','Look for a long row of chairs reflected in mirrors.']
]
export const wing=n=>n===6?'Denon':n===5||n===7?'Sully':clues[n-1].wing
export function hint(n,step){
  const [room,riddle,detail]=hints[n-1]
  const local=entry(n)
  const fr=frenchTitle(n)
  const label=fr&&fr!==clues[n-1].title?`<br><bdi lang="fr">${fr}</bdi>`:''
  return [local?.[3]||riddle,`${badge(n)} ${local?.[4]||detail}`,`${wing(n)} · ${t('Room {{n}}',{n:room})} · ${clues[n-1].title}${label}`][step]
}
export function mapView(bag){
  /** @type {[string,number[]][]} */
  const routes=[['Richelieu',[16,18,17,3,4,19,20]],['Sully',[1,5,7,2]],['Denon',[8,9,6,12,10,11,15,13,14]]]
  return `<h3>${t('Pick your wing')}</h3>
  <div class="plan" dir="ltr">${routes.map(([name,ids])=>`<button data-wing="${name}">${name} · ${ids.filter(n=>bag[n]).length}/${ids.length}</button>`).join('')}<span>◬<br>${t('Pyramid')}</span></div>
  <p>${t('Sketch map · Start where you are. Follow the room signs and skip closed galleries.')} <a href="https://www.louvre.fr/en/visit/map-entrances-directions" target="_blank" rel="noopener">${t('Official map')}</a></p>
  ${routes.map(([name,ids])=>`<h3>${name}</h3><small>${t('Suggested order')}</small><div class="route">${ids.map(n=>`<button data-item="${n}">${bag[n]?'✓':'◇'} ${t('Room {{n}}',{n:hints[n-1][0]})} · ${clues[n-1].section} · #${n}</button>`).join('')}</div>`).join('')}`
}

export function awards(bag,marks){
  const items=Object.keys(bag)
  const count=k=>items.filter(i=>marks.includes(k+i)).length
  const detective=items.length-count('hint')
  const games=count('win'), knowledge=count('quiz')
  const medals=[
    ['Art Detective',items.length>0,'Find a seal'],
    ['Pharaoh’s Apprentice',bag[1]&&bag[2],'Find both Egyptian works'],
    ['Mythology Master',clues.every((c,i)=>!c.tags.includes('GodsAndMonsters')||bag[i+1]),'Find every #GodsAndMonsters work'],
    ['Eagle Eye',detective>=5,'Find five without hints'],
    ['Court Jester',count('laugh')>=10,'Reveal ten punchlines'],
    ['Louvre Legend',items.length===20,'Recover all 20 seals']
  ]
  return {detective,games,knowledge,medals:medals.map(([name,earned,desc])=>[t(name),earned,t(desc)]),total:medals.filter(m=>m[1]).length}
}
export function treasure(bag,goal){
  const n=Object.keys(bag).length
  return `<h3>${t('The lost treasure')}</h3><div class="mosaic">${Array.from({length:goal},(_,i)=>`<span class="${i<n?'open':''}">${i<n?'':'◆'}</span>`).join('')}</div>
  ${n>=goal?`<button id="final" class="primary">${t('Solve the final mystery')}</button>`:`<p>${t('Seals left to open the chest · {{n}}',{n:goal-n})}</p>`}`
}
export function celebrate(parent,sound){
  const burst=document.createElement('div')
  burst.className='burst'
  burst.setAttribute('aria-hidden','true')
  burst.innerHTML=Array.from({length:26},(_,i)=>`<i style="left:${i*37%100}%;background:hsl(${i*55} 95% 65%);animation-delay:${i%6/12}s"></i>`).join('')
  parent.prepend(burst)
  setTimeout(()=>burst.remove(),2300)
  if(sound && window.AudioContext){
    const audio=new AudioContext()
    ;[523,659,784,1047].forEach((frequency,i)=>{
      const osc=audio.createOscillator(),gain=audio.createGain(),time=audio.currentTime+i*.1
      osc.frequency.value=frequency
      gain.gain.setValueAtTime(.045,time)
      gain.gain.exponentialRampToValueAtTime(.001,time+.3)
      osc.connect(gain).connect(audio.destination)
      osc.start(time)
      osc.stop(time+.32)
    })
    setTimeout(()=>audio.close(),1200)
  }
}
export function listen(text){
  window.speechSynthesis.cancel()
  const voice=new SpeechSynthesisUtterance(text)
  voice.lang=lang==='zh'?'zh-CN':lang==='en'?'en-US':lang
  const voices=window.speechSynthesis.getVoices()
  const preferred=voices.find(v=>v.lang===voice.lang)||voices.find(v=>v.lang.split('-')[0]===lang)
  if(preferred)voice.voice=preferred
  voice.onerror=event=>{
    if(['language-unavailable','voice-unavailable'].includes(event.error))
      window.alert(t('No voice for this language is installed on this device.'))
  }
  voice.rate=.9
  window.speechSynthesis.speak(voice)
}

// Each earned seal offers one game and one history question.
export function challenge(box,n,won,quiz=false){
  const mode=quiz?0:n===5?5:1+(n-1)%5
  let done=false
  function finish(){
    if(done)return
    done=true
    box.innerHTML=say(t('You cracked it! I knew you were a clever cookie. Did someone say cookie?'))
    won()
  }
  function ask(question,options){
    const answer=options[0]
    box.innerHTML=`<p>${question}</p><div class="route"></div><output></output>`
    const offset=Math.floor(Math.random()*options.length)
    for(const text of options.slice(offset).concat(options.slice(0,offset))){
      const button=document.createElement('button')
      button.textContent=text
      button.onclick=()=>{
        if(text===answer) finish()
        else {button.disabled=true;box.querySelector('output').textContent=t('Try another answer.')}
      }
      box.querySelector('.route').append(button)
    }
  }
  if(mode===0){
    const options=[['Who added names to the stone?','Kings','Bakers','Pirates'],['Where was the figure found?','Saqqara','Paris','Rome'],['What shape are the marks?','Wedges','Hearts','Stars'],['How many legs were carved?','Five','Four','Six'],['Who found the statue?','A farmer','A chef','A sailor'],['How long was the hand?','27 cm','2 cm','2 metres'],['Where did it once stand?','Hall of Mirrors','A cave','A library'],['Who ordered the sculpture?','John Campbell','Napoleon','Louis XIV'],['Who carved it?','Michelangelo','Canova','Puget'],['Where did it turn up?','Florence','London','Madrid'],['Where did the painting hang?','A dining hall','A ship','A stable'],['Which city has the other version?','London','Rome','Athens'],['When was the revolution shown?','1830','1789','1911'],['Who did the artist interview?','Survivors','Kings','Musicians'],['Who missed the ceremony?','His mother','His wife','The emperor'],['Where was the watering place?','Marly','Cana','Tanis'],['What did the statue decorate?','A fountain','A boat','A clock'],['What did the original story feature?','Wolves','Sharks','Dragons'],['Who lived here?','A minister','Napoleon III','Pierre'],['When did the rooms join the museum?','1993','1789','1911']][n-1]
    const local=entry(n)?.slice(9,13)||options
    ask(local[0],local.slice(1))
  }else if(mode===1){
    const odd=Math.floor(Math.random()*6)
    box.innerHTML=`<p>${t('Spot the difference. Which portrait is winking?')}</p><div class="tiles"></div>`
    for(let i=0;i<6;i++){
      const tile=document.createElement('button')
      tile.className='portraitTile'
      tile.setAttribute('aria-label',t('Portrait {{n}}',{n:i+1}))
      if(i===odd){tile.innerHTML='<span></span>';tile.onclick=finish}
      else tile.onclick=()=>{tile.disabled=true}
      box.querySelector('.tiles').append(tile)
    }
  }else if(mode===2){
    const order=[2,0,3,1]
    let selected=-1
    function draw(){
      box.innerHTML=`<p>${t('Tap two pieces to swap them. Rebuild the portrait.')}</p><div class="tiles puzzle" dir="ltr"></div>`
      order.forEach((piece,i)=>{
        const tile=document.createElement('button')
        tile.setAttribute('aria-label',t('Piece {{n}}',{n:piece+1}))
        tile.style.backgroundPosition=(piece%2*100)+'% '+(piece>1?100:0)+'%'
        tile.onclick=()=>{
          if(selected<0){selected=i;tile.classList.add('chosen');return}
          ;[order[i],order[selected]]=[order[selected],order[i]]
          selected=-1
          if(order.every((v,j)=>v===j))finish()
          else draw()
        }
        box.querySelector('.tiles').append(tile)
      })
    }
    draw()
  }else if(mode===3){
    const code=t('SEAL|SALE|EELS').split('|')
    const letters=Array.from(code[0])
    const symbols=['☀','𓂀','▲','☾','◆']
    const key=letters.map((letter,i)=>symbols[i]+' = '+letter).join(' · ')
    ask(t('Pierre’s picture puzzle. Decode the symbols.')+`<br><bdi dir="${lang==='ar'?'rtl':'ltr'}">${key}<br>${symbols.slice(0,letters.length).join(' ')}</bdi>`,code)
  }else if(mode===4){
    const pick=[n,n%20+1,(n+1)%20+1]
    const target=Math.floor(Math.random()*3)
    box.innerHTML=`<p>${t('Remember these seals, then tap Ready.')}</p><div class="tiles">${pick.map(badge).join('')}</div><button>${t('Ready')}</button>`
    box.querySelector('button').onclick=()=>{
      box.innerHTML=`<p>${t('Which seal was number {{n}}?',{n:target+1})}</p><div class="tiles"></div>`
      for(const i of [2,0,1]){
        const b=document.createElement('button')
        b.innerHTML=badge(pick[i])
        b.onclick=()=>{if(i===target)finish();else b.disabled=true}
        box.querySelector('.tiles').append(b)
      }
    }
  }else if(n===5) ask(t('Sculpture detective · Rotate Venus above or study the statue. Where do the two marble blocks meet?'),[t('At her hips'),t('At her neck'),t('At her knees')])
  else ask(t('Which came first?'),[3,10,15].map(i=>entry(i)?.[0]||clues[i-1].title))
}

export async function certificate(player,goal,date,medals,photo){
  const canvas=document.createElement('canvas')
  canvas.width=1200
  canvas.height=1460
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fff5cf'
  ctx.fillRect(0,0,1200,1460)
  ctx.strokeStyle='#4a258b'
  ctx.lineWidth=16
  ctx.strokeRect(32,32,1136,1396)
  ctx.textAlign='center'
  ctx.direction=lang==='ar'?'rtl':'ltr'
  function line(text,y,size,color='#321b60'){
    ctx.fillStyle=color
    ctx.font='bold '+size+'px Georgia, system-ui, sans-serif'
    ctx.fillText(text,600,y,1040)
  }
  line(t('THE LOUVRE HUNT  •  PARIS'),130,46)
  line(player.name,250,94,'#ac3156')
  const keys=Object.keys(player.bag)
  line(t(keys.length>=goal?'Keeper of the Golden Seals':'Louvre Explorer'),330,54)
  const day=new Date(date).toLocaleDateString(lang,{timeZone:'UTC',dateStyle:'long'})
  line(t('Discoveries · {{n}}',{n:keys.length+' / '+goal})+'  •  '+day,408,40)
  if(photo){
    const img=new Image()
    img.src=photo
    await img.decode()
    const scale=Math.min(950/img.width,260/img.height)
    ctx.drawImage(img,600-img.width*scale/2,560-img.height*scale/2,img.width*scale,img.height*scale)
  }
  for(const [i,key] of keys.entries()){
    const img=new Image()
    const svg=badge(Number(key)).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" stroke="#e4aa25" ')
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await img.decode()
    ctx.drawImage(img,160+i%10*90,710+Math.floor(i/10)*63,60,60)
  }
  for(let i=0;i<keys.length;i+=2)
    line(keys.slice(i,i+2).map(k=>entry(Number(k))?.[0]||clues[Number(k)-1].title).join('   •   '),880+i*20,31)
  line(medals.filter(m=>m[1]).map(m=>m[0]).join('  •  ')||t('Expedition souvenir'),1300,36,'#ac3156')
  line(t('Signed by Pierre the Pigeon'),1380,36)
  const link=document.createElement('a')
  link.download='Louvre-expedition.png'
  link.href=canvas.toDataURL()
  link.click()
}
