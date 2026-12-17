const VERSION="aetheris-e5b44665db6709",FILES=["assets/audio/612663.mp3","assets/audio/623013.mp3","assets/audio/703247.mp3","assets/audio/703248.mp3","assets/audio/752165.mp3","assets/audio/againGate.mp3","assets/audio/againJump.mp3","assets/audio/againMana.mp3","assets/audio/againSnow.mp3","assets/audio/align.mp3","assets/audio/alongside.mp3","assets/audio/attack.mp3","assets/audio/avalanche.mp3","assets/audio/banish.mp3","assets/audio/barrier.mp3","assets/audio/beacon.mp3","assets/audio/beam.mp3","assets/audio/blast.mp3","assets/audio/breach.mp3","assets/audio/broken-links.wav","assets/audio/canyon.mp3","assets/audio/charge.mp3","assets/audio/clearGate.mp3","assets/audio/collapse.mp3","assets/audio/cross0.mp3","assets/audio/cross1.mp3","assets/audio/cross2.mp3","assets/audio/dock.mp3","assets/audio/flank.mp3","assets/audio/flare.mp3","assets/audio/hunt0.mp3","assets/audio/hunt1.mp3","assets/audio/hunt2.mp3","assets/audio/key.mp3","assets/audio/lowMana.mp3","assets/audio/moon0.mp3","assets/audio/moon1.mp3","assets/audio/moon2.mp3","assets/audio/sever.mp3","assets/audio/skiff.mp3","assets/audio/snow0.mp3","assets/audio/snow1.mp3","assets/audio/snow2.mp3","assets/audio/tower0.mp3","assets/audio/tower1.mp3","assets/audio/tower2.mp3","assets/audio/trainRoute.mp3","assets/audio/vault0.mp3","assets/audio/vault1.mp3","assets/audio/vault2.mp3","assets/audio/weakpoint.mp3","assets/audio/wyvern-call.wav","assets/models/eclipse_wraith.glb","assets/models/frost_wyvern.glb","assets/models/gothic_kit.glb","assets/models/hero_courier.glb","assets/models/mentor.glb","assets/models/veilbound_express.glb","assets/plates/01_keyart.jpg","assets/plates/02_character_broom.jpg","assets/plates/03_wyvern_wraith.jpg","assets/plates/04_viaduct.jpg","assets/plates/05_floating_bridge.jpg","assets/plates/06_wyvern_tower.jpg","assets/plates/07_train_escape.jpg","assets/plates/overture.mp4","assets/textures/rock-arm.webp","assets/textures/rock-color.webp","assets/textures/rock-normal.webp","assets/textures/snow-color.webp","assets/textures/snow-normal.webp","flight.css","flight.js","index.html"];
const REVISION="0d6ab685572a7c68a0d3dd70ce695f9adbbd824340649448fc4a9f797ba231a2";
// Each complete release has its own cache. A partial installation never
// replaces the active copy, including if a download is interrupted.
const here=self.registration.scope
const prefix='aetheris-'+encodeURIComponent(new URL(here).pathname)+'@'
const key=prefix+VERSION.slice('aetheris-'.length)
const names=new Set(FILES.map(p=>new URL(p,here).href))
// Query the cache owned by this controller, including its scope. A previous
// release or the surviving prefix of an interrupted download cannot qualify.
let yieldUntil=0
self.addEventListener('message',event=>{
 if(event.data==='flight:boot'){yieldUntil=Date.now()+4500;return}
 if(event.data==='flight:ready'){yieldUntil=0;return}
 const port=event.ports[0]
 if(!port||event.data!=='aetheris:offline')return
 event.waitUntil((async()=>{
  let complete=false
  try{
   if(await caches.has(key)){
    const entries=await (await caches.open(key)).keys()
    const present=new Set(entries.map(r=>r.url))
    complete=FILES.length>0&&[...names].every(url=>present.has(url))
   }
  }catch{}
  port.postMessage({scope:here,revision:REVISION,complete})
  port.close()
 })())
})
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(key)
 // Leave the first request slots to the chapter loader. No cache bust
 // on first install. During upgrades revalidate assets before publishing.
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 await pause(1200)
 const policy=self.registration.active?'no-cache':'default'
 // A video preload on Pages can seed the HTTP cache with a 206 response.
 // Cache Storage needs a complete 200 at the canonical URL for offline playback.
 async function storeAsset(path){
  const url=new URL(path,here)
  if(!path.endsWith('.mp4'))return cache.add(new Request(url,{cache:policy}))
  const full=new URL(url)
  full.searchParams.set('full',VERSION)
  const video=await fetch(full,{cache:'no-store'})
  if(video.status!==200)throw Error('Incomplete offline video: '+video.status)
  await cache.put(url.href,video)
 }
 for(let i=0;i<FILES.length;i+=2){
  while(yieldUntil>Date.now())await pause(100)
  const pair=FILES.slice(i,i+2)
  if(pair.some(p=>p.endsWith('.mp4')))await Promise.all(pair.map(storeAsset))
  else await cache.addAll(pair.map(p=>new Request(new URL(p,here),{cache:policy})))
  await pause(24)
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const u=new URL(e.request.url)
 if(u.href.split('?')[0]===here)u.pathname+='index.html'
 u.search=''
 if(names.has(u.href))e.respondWith(caches.open(key).then(async c=>await c.match(u.href)||fetch(e.request)))
})
