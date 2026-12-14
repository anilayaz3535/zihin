/* Savaş Sanatı — çevrimdışı önbellek kaldırıldı (8.7.1).
   Bazı iPhone'larda eski önbellek boş beyaz sayfa açtırıyordu. Bu dosya eski kaydı siler,
   tüm önbelleği temizler ve açık sayfayı ağdan yeniden yükler. Fetch dinleyicisi yok: her şey doğrudan ağdan gelir. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  try{for(const k of await caches.keys())await caches.delete(k)}catch(_){}
  try{await self.registration.unregister()}catch(_){}
  try{const cs=await self.clients.matchAll({type:'window'});cs.forEach(c=>{try{c.navigate(c.url)}catch(_){}})}catch(_){}
})()));
