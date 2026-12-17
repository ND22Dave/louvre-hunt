import {t,entry} from './i18n.js'

// Inventory IDs follow clues.js. Each seal uses a different engraved motif.
const seals = [
  ['Guardian of Tanis','M5 33 21 6l9 15 4-5 9 17H5Zm11-15 5 4 4-4M8 38h32M33 7v6m-3-3h6'],
  ['Keeper of Words','M9 14h20v26H9a4 4 0 0 1 0-8h20M9 14a4 4 0 0 0 0 8h8m-5 5h9M23 31 40 6q-17 1-12 18 13-1 12-18'],
  ['Lawkeeper','M13 40V17a11 11 0 0 1 22 0v23ZM18 20h12m-12 5h5m4 0h3m-12 5h12m-12 5h7M21 14l3-4 3 4'],
  ['Palace Sentinel','M23 32Q7 32 5 9l18 9m2 14Q41 32 43 9l-18 9M10 19l10 5m18-5-10 5M17 30l7 10 7-10-7-9Z'],
  ['Born of the Sea','M20 39Q2 27 7 16q1-5 7-4 4-7 10-3 6-4 10 3 6-1 7 4 5 11-13 23Zm4-30v28M14 12l8 25m12-25-8 25M7 18l13 19m21-19L28 37'],
  ['Wind Rider','M7 40 37 8Q8 7 12 35q20 3 25-27M13 33l-1-9m6 4 1-13m5 6 2-10m-9 20 11-3m-5-4 10-4'],
  ['Moon Hunter','M10 10q38 0 28 28ZM8 40 39 9m-10 1 10-1-1 10M8 33v7h7'],
  ['A Kiss of Life','M24 39C-8 18 12 1 24 16 36 1 56 18 24 39ZM6 36l35-25m-8 0h8v8'],
  ['Stone Awakened','M7 38h34M12 34l-3-13 8-8 10 4 7 17ZM22 27 34 6l6 4-15 19-5 2Z'],
  ['Keeper of the Smile','M9 7h30v34H9ZM14 12v24h20V12ZM18 27q6 6 12 0M18 21h3m6 0h3'],
  ['Feast Master','M13 8h22l-2 13a9 9 0 0 1-18 0ZM15 18q5-3 9 0t9 0M24 30v9m-8 1h16'],
  ['Grotto Explorer','M6 37 17 10l9 18 6-13 10 22ZM11 41h26M28 8h8m-4-4v8'],
  ['Standard Bearer','M10 41V7m0 3c12-8 16 8 29 0v18c-13 8-17-8-29 0m10-20v18m9-13v18'],
  ['Horizon Seeker','M7 30h34l-8 7H14ZM23 7v23m-4-18L9 26h10Zm8-2 11 16H27ZM9 41q5-3 10 0t10 0 10 0'],
  ['Crown Witness','M11 32 6 14l11 8 7-14 7 14 11-8-5 18ZM12 37h24M24 21l3 4-3 4-3-4Z'],
  ['Horse Whisperer','M12 40q1-10 11-18l-10 4-5-6L19 9V5l8 5q12 3 11 30ZM19 15h1m7-5q6 8 4 18l5 6'],
  ['Forest Spirit','M24 39l-8-13 8-6 8 6ZM18 24Q7 19 8 9m9 14-1-16m14 17q11-5 10-15m-9 14 1-16M12 19l-6-2m30 2 6-2'],
  ['Lionheart','M24 5 36 10l5 13-5 12-12 7-12-7-5-12 5-13ZM14 17l5 6m15-6-5 6M20 27h8l-4 5Zm4 5v4'],
  ['Crystal Keeper','M24 5v26M7 17q0 12 17 9 17 3 17-9M14 13q1 9 10 8 9 1 10-8M7 12v3m34-3v3M24 30l4 5-4 6-4-6ZM14 27v6m20-6v6'],
  ['Guest of Honour','M12 24a12 12 0 1 0 24 0 12 12 0 1 0-24 0M17 24a7 7 0 1 0 14 0 7 7 0 1 0-14 0M7 10v28m-3-28v8h6v-8m32 28V10q-6 3-4 15h4']
]

const models = {
  2:['321d78909bd24b43aa9e7ddbcf8ccc58','Lety Crespillo','by','Zoom in on the papyrus stretched across the scribe’s lap.'],
  3:['00c25cdc5e2046318b240d5728957568','teacherap123','by','Turn the stone around to see how the inscription continues on the back.'],
  4:['f4f5eaef0db041478833aad26ebb08ac','Benoît Rogez','by-nc','Compare the legs from the front and side. How many can you see from each angle?'],
  5:['','Scan the World','by-sa','Look at the diagonal folds over the hips where the two blocks of marble meet.'],
  6:['4edd6459f2834e7ab0b395e71cee2513','Cosmo Wenman · Basel plaster cast','by','Compare the swept-back fabric with the direction of the wings.'],
  7:['64d0c9f538204632b5c2b3e4fe959248','NZP3D','by','Rotate behind Diana to follow the movement of her raised arm.'],
  8:['63c85f72410a4306bfe73978fca8c1b5','3DLadnik · remix','by','Find the angle where Psyche’s arms form a frame around the two faces.'],
  9:['281c1010678b429eb53cb00f065421d9','lil_bentley','by','Follow the twist from the hips up to the raised elbow.'],
  17:['de7212adc1e44bd8ab083115567316bd','Rudy Outreville','by-nc-sa','Trace the line of Diana’s arm towards the stag.']
}

export function badge(item){
  const [name,path]=seals[item-1]
  return `<svg class="seal" viewBox="-7 -7 62 62" role="img" aria-label="${entry(item)?.[7]||name}" style="--enamel:hsl(${item*137%360} 48% 23%)">
    <circle cx="24" cy="24" r="29" fill="var(--enamel)" stroke-width="2"/>
    <circle cx="24" cy="24" r="25" fill="none" stroke-dasharray="1 3"/>
    <path d="${path}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`
}

export function reward(item){
  const model=models[item]
  return `<section class="reward">${badge(item)}<small>${t('Badge earned · No. {{n}}',{n:item})}</small>
    <h3>${entry(item)?.[7]||seals[item-1][0]}</h3>
    ${model?`<button class="primary" id="explore">${t('Explore in 3D')}</button>`:''}</section>`
}

export function enableViewer(item,title){
  const button=document.querySelector('#explore')
  if(!button) return
  const [id,author,license,hint]=models[item]
  const link=id?'https://sketchfab.com/models/'+id:'https://commons.wikimedia.org/wiki/File:Scan_the_World_-_Venus_de_Milo.stl'
  button.addEventListener('click',async()=>{
    const panel=document.createElement('div')
    button.replaceWith(panel)
    panel.innerHTML=`<p>${t('Drag to turn · Pinch to zoom')}</p>
      <div class="stage">${t('Loading sculpture…')}</div>
      ${id?`<p><a href="${link}" target="_blank" rel="noopener noreferrer">${t('Open directly on Sketchfab')} ↗</a></p>`:''}
      <details><summary>${t('Look closer')}</summary><p>${entry(item)?.[8]||hint}</p></details>
      <p class="credit"><a href="${link}" target="_blank" rel="noopener noreferrer">${author} · ${id?'Sketchfab':t('Simplified GLB')}</a> · <a href="https://creativecommons.org/licenses/${license}/4.0/" target="_blank" rel="noopener noreferrer">CC ${license.toUpperCase()} 4.0</a></p>`
    const stage=panel.querySelector('.stage')
    stage.scrollIntoView({block:'center'})
    if(id){
      const frame=document.createElement('iframe')
      frame.title=title+' '+t('in 3D')
      frame.allowFullscreen=true
      frame.referrerPolicy='origin'
      frame.src=link+'/embed?autostart=1'
      stage.replaceChildren(frame)
      return
    }
    const fail=()=>{stage.textContent=t('3D unavailable. Check your connection or open the source below.')}
    try{
      const source='https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js'
      await import(source)
      if(!panel.isConnected) return
      const viewer=document.createElement('model-viewer')
      viewer.addEventListener('error',fail)
      viewer.setAttribute('alt',title)
      viewer.setAttribute('camera-controls','')
      viewer.setAttribute('exposure','0.65')
      viewer.setAttribute('src','./venus.glb')
      stage.replaceChildren(viewer)
    }catch{fail()}
  })
}
