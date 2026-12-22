const prefix='easyreader:'+self.registration.scope+':',version=prefix+'1.0.1'
const files=['index.html','reader.html','app.webmanifest','192.png','512.png','spread.png','notices.txt'].map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(files.map(url=>new Request(url,{cache:'reload'}))))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 let url=event.request.url
 if(url===self.registration.scope)url=files[0]
 if(event.request.method==='GET'&&files.includes(url))event.respondWith(caches.open(version).then(cache=>cache.match(url)).then(hit=>hit||fetch(event.request)))
})
