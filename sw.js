const CACHE='muslim-saghir-v0.18.5';
const CORE=['./','index.html','pfx.js','badge3d.webp','manifest.json','icon3-192.png','icon3-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET')return;
  const url=new URL(req.url);
  // story films: streamed from the network only (never cached, too big)
  if(url.origin===location.origin&&url.pathname.includes('/films/'))return;
  // app pages: network first so updates arrive automatically
  if(url.origin===location.origin){
    e.respondWith(fetch(req).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(req,c));return r}).catch(()=>caches.match(req).then(r=>r||caches.match('index.html'))));
    return;
  }
  // fonts + Quran recitation: cache first (works offline after first listen)
  if(/fonts\.(googleapis|gstatic)\.com|everyayah\.com/.test(url.host)){
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(req,c));return res})));
  }
});
