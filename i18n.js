const languages=['en','es','fr','it','zh','ar']
const engine=globalThis['i18next']
const records={}
export let lang='en'
export const entry=n=>records[lang]?.[n-1]
export const frenchTitle=n=>records.fr?.[n-1]?.[0]
export function t(key,values={}){
  if(!key)return ''
  return engine?.isInitialized?engine.t(key,values):key.replace(/{{(\w+)}}/g,(_,k)=>values[k])
}

async function read(name){
  const response=await fetch('./locales/'+name+'.json')
  if(!response.ok)throw Error('Missing translation: '+name)
  return response.json()
}
function apply(){
  lang=engine.language.split('-')[0]
  document.documentElement.lang=lang==='zh'?'zh-Hans':lang
  document.documentElement.dir=lang==='ar'?'rtl':'ltr'
  document.title=t('Pierre and the Lost Seals')+' · '+t('The Louvre Hunt')
  document.querySelector('#brand').textContent=t('The Louvre Hunt')
  document.querySelector('#rules').textContent=t('How to play')
  document.querySelector('#dismiss').setAttribute('aria-label',t('Close'))
  const selector=document.getElementById('language')
  if(selector instanceof HTMLSelectElement)selector.value=lang
}

async function initialize(){
  const [ui,activities,themes,messages,...books]=await Promise.all(['ui','activities','themes','messages',...languages.slice(1)].map(read))
  const dictionary={...activities,...themes,...messages,...ui}
  const resources={en:{translation:Object.fromEntries(Object.keys(dictionary).map(key=>[key,key]))}}
  languages.slice(1).forEach((code,i)=>{
    records[code]=books[i]
    const translation={}
    for(const [key,row] of Object.entries(dictionary))translation[key]=row[i]
    resources[code]={translation}
  })
  await engine.use(globalThis['i18nextBrowserLanguageDetector']).init({
    resources,supportedLngs:languages,load:'languageOnly',fallbackLng:'en',
    detection:{order:['localStorage','navigator'],lookupLocalStorage:'louvreLanguage',caches:[]},
    keySeparator:false,nsSeparator:false
  })
  apply()
}
if(typeof document!=='undefined'){
  try{await initialize()}
  catch(error){
    console.warn('Translation files unavailable. Continuing in English.',error)
    document.querySelector('#language').setAttribute('disabled','')
  }
}
export async function switchLanguage(code){
  if(!languages.includes(code))return
  await engine.changeLanguage(code)
  localStorage.louvreLanguage=code
  apply()
}
