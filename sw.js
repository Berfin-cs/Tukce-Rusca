/* Önce internetten güncel sürüm, 3 saniyede gelmezse ya da çevrimdışıysa kayıtlı kopya. İlerleme burada değil, localStorage'da. */
const C='rusca-yolu-4', FILES=['./','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rusca-yolu-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  const page=r.mode==='navigate',key=page?'./':r;
  const net=fetch(page?new Request(r.url,{cache:'no-cache'}):r).then(async x=>{if(x.ok){const c=await caches.open(C);await c.put(key,x.clone())}return x});
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{const old=await caches.match(key);if(!old)return net;
    return Promise.race([net.then(x=>x.ok?x:old,()=>old),new Promise(d=>setTimeout(d,3000,old))])})());
});
