// Cache only the public game shell. Keep all RPC requests and personal photos out.
const version='louvre-expedition-1'
const files=['./','index.html','style.css','game.js','clues.js','adventure.js','config.js','labels.js','rewards.js','jewel.js','portrait.jpg']
self.addEventListener('install',event=>{
  // Refresh the existing offline shell so returning devices also get the new configuration.
  event.waitUntil(caches.open(version).then(cache=>cache.addAll(
    files.map(file=>new Request(file,{cache:'reload'}))
  )))
})
self.addEventListener('fetch',event=>{
  const request=event.request
  const url=new URL(request.url)
  if(request.method!=='GET'||!url.href.startsWith(self.registration.scope))return
  event.respondWith(fetch(request).catch(async()=>{
    const cache=await caches.open(version)
    return await cache.match(request,{ignoreSearch:true})||Response.error()
  }))
})
