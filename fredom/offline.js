const prefix='fredom:'+self.registration.scope
const cacheName=prefix+'1.8.0-web.1'
const files=['./','app.webmanifest','512.png','192.png','worker.min.js','tesseract.min.js','tesseract-core-lstm.wasm.js','eng.traineddata.gz','ben.traineddata.gz'].map(x=>new URL(x,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await cache.addAll(files.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const u=new URL(e.request.url)
 if(u.href.split('?')[0]===self.registration.scope+'index.html')u.pathname=u.pathname.slice(0,-10)
 u.search=''
 if(files.includes(u.href))e.respondWith(caches.open(cacheName).then(c=>c.match(u.href)).then(hit=>hit||fetch(e.request)))
})
