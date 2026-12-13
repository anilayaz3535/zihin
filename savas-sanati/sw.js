/* Savaş Sanatı — çevrimdışı önbellek. Sayfa her açılışta önce ağdan alınır (güncellemeler hemen gelir), ağ yoksa önbellekten açılır. */
const CACHE='sst-8.3.1';
const CORE=['./','index.html','manifest.webmanifest','simge.svg','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','gizlilik.html','fonts/cinzel-latin-63551c.woff2','fonts/cinzel-latin-ext-53a6c3.woff2','fonts/fonts.css','fonts/onest-latin-cebbb5.woff2','fonts/onest-latin-ext-27cee5.woff2','fonts/oswald-latin-ed56cb.woff2','fonts/oswald-latin-ext-31399e.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  const page=r.mode==='navigate'||(u.origin===location.origin&&(u.pathname.endsWith('/')||u.pathname.endsWith('.html')));
  if(page){
    const key=u.origin+u.pathname;
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(key,cp))}return res})
      .catch(()=>caches.match(key).then(m=>m||caches.match('./'))));
    return;
  }
  if(u.origin===location.origin){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})));
  }
});
