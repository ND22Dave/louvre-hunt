// One group per inventory slot. Match a title phrase, never an artist alone.
export const titles = [
  'sphinx de tanis|sphinx of tanis|grand sphinx',
  'scribe accroupi|seated scribe',
  'code de hammurabi|code d hammurabi|code of hammurabi|code de hammurapi',
  'taureau androcephale aile|taureaux androcephales ailes|winged human headed bull|human headed winged bull|taureau aile a tete humaine',
  'venus de milo|aphrodite de milos|venus of milo',
  'victoire de samothrace|victory of samothrace|nike of samothrace',
  'diane de versailles|diana of versailles|artemis a la biche',
  'psyche ranimee par le baiser|psyche revived by cupid|amour et psyche',
  'esclave mourant|dying slave',
  'la joconde|mona lisa|monna lisa|portrait de lisa gherardini',
  'noces de cana|wedding feast at cana|wedding at cana',
  'vierge aux rochers|virgin of the rocks',
  'liberte guidant le peuple|liberty leading the people',
  'radeau de la meduse|raft of the medusa',
  'sacre de napoleon|sacre de l empereur napoleon|coronation of napoleon|consecration de l empereur napoleon',
  'chevaux de marly|horses of marly|cheval retenu par un palefrenier',
  'diane d anet|diane appuyee sur un cerf|diana of anet',
  'milon de crotone|milo of croton',
  'grand salon|grand drawing room',
  'grande salle a manger|grand dining room|large dining room'
]

export function matchLabel(item,text){
  const words=' '+text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '
  const matches=titles.map(group=>group.split('|').find(title=>words.includes(' '+title+' ')))
  return matches.filter(Boolean).length===1 ? matches[item-1] : undefined
}

let worker
async function start(){
  const source='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.esm.min.js'
  const {default:ocr}=await import(source)
  return ocr.createWorker('fra',1,{
    langPath:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/fra@1.0.0/4.0.0_best_int',
    workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js',
    corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0'
  })
}

export async function readLabel(file){
  const image=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  try{
    const scale=Math.min(2,1800/Math.max(image.width,image.height))
    canvas.width=Math.round(image.width*scale)
    canvas.height=Math.round(image.height*scale)
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  }finally{image.close()}
  let timer
  try{
    worker ||= start()
    const result=await Promise.race([
      worker.then(engine=>engine.recognize(canvas)),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Scan timed out')),60000)})
    ])
    return result.data.text.trim()
  }catch(error){
    worker.then(engine=>engine.terminate()).catch(()=>{})
    worker=undefined
    throw error
  }finally{clearTimeout(timer)}
}
