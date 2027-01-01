const CACHE='muslim-saghir-v1.0.10';
const MEDIA='msg-media-v1';   // narration + Quran recitation: kept across app updates
const CORE=['./','index.html','pfx.js','badge3d.webp','manifest.json','icon3-192.png','icon3-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==MEDIA).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET')return;
  const url=new URL(req.url);
  // story films: streamed from the network only (never cached, too big)
  if(url.origin===location.origin&&url.pathname.includes('/films/'))return;
  // narration: from the phone first, refreshed in the background (a re-recorded line keeps its name)
  if(url.origin===location.origin&&url.pathname.includes('/audio/')&&url.pathname.endsWith('.mp3')){
    e.respondWith(caches.open(MEDIA).then(c=>c.match(req).then(hit=>{
      const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r});
      if(hit){net.catch(()=>{});return hit}return net;})));
    return;
  }
  // Quran recitation: cache first, forever
  if(/everyayah\.com/.test(url.host)){
    e.respondWith(caches.open(MEDIA).then(c=>c.match(url.href).then(hit=>{
      if(hit&&hit.type!=='opaque')return hit;
      // fetch with CORS: an opaque copy would take ~7 MB of the phone's storage quota each
      return fetch(url.href,{mode:'cors'}).then(r=>{if(r.ok)c.put(url.href,r.clone());return r}).catch(()=>hit||fetch(req));})));
    return;
  }
  // app pages: network first so updates arrive automatically
  if(url.origin===location.origin){
    e.respondWith(fetch(req).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(req,c));return r}).catch(()=>caches.match(req).then(r=>r||caches.match('index.html'))));
    return;
  }
  // fonts: cache first
  if(/fonts\.(googleapis|gstatic)\.com/.test(url.host)){
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(req,c));return res})));
  }
});
