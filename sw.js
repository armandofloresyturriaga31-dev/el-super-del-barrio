const CACHE_NAME='esb-shell-v3';
const IMAGE_CACHE='esb-images-v1';
const SHELL=['./','./index.html','./styles.css','./store.js','./config.js','./privacidad.html'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>![CACHE_NAME,IMAGE_CACHE].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(req.mode==='navigate'){
  event.respondWith(fetch(req).then(response=>{
   const copy=response.clone();
   caches.open(CACHE_NAME).then(cache=>cache.put(req,copy));
   return response;
  }).catch(()=>caches.match(req).then(hit=>hit||caches.match('./index.html'))));
  return;
 }
 if(req.destination==='image'){
  event.respondWith(caches.open(IMAGE_CACHE).then(async cache=>{
   const hit=await cache.match(req);if(hit)return hit;
   try{const response=await fetch(req);if(response.ok||response.type==='opaque'){cache.put(req,response.clone());const keys=await cache.keys();if(keys.length>45)await cache.delete(keys[0]);}return response;}
   catch(_){return hit||Response.error();}
  }));
  return;
 }
 if(url.origin===self.location.origin&&['script','style'].includes(req.destination)){
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
   const hit=await cache.match(req);const network=fetch(req).then(response=>{if(response.ok)cache.put(req,response.clone());return response;}).catch(()=>null);
   return hit||await network||Response.error();
  }));
 }
});
