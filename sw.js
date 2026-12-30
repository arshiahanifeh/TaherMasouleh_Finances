const CACHE='taher-fin-cache-v2';
const ASSETS=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png','./icon-512-maskable.png'];

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    // هر فایل جدا کش می‌شود؛ خطای یک فایل کل نصب را خراب نمی‌کند
    await Promise.all(ASSETS.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})));
    // حتماً index.html را به آدرس ریشه هم نگاشت کن
    try{
      const r=await c.match('./index.html')||await fetch('./index.html',{cache:'reload'});
      if(r&&r.ok){ await c.put('./',r.clone()); }
    }catch(_){}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const ks=await caches.keys();
    await Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  // درخواست‌های خارج از دامنه را دست نزن
  if(new URL(req.url).origin!==location.origin) return;

  const isNav=req.mode==='navigate';

  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const cached=await c.match(req,{ignoreSearch:true});
    if(cached) return cached;

    if(isNav){
      const idx=await c.match('./index.html');
      if(idx) return idx;
    }

    try{
      const res=await fetch(req);
      if(res&&res.ok&&res.type==='basic'){ c.put(req,res.clone()).catch(()=>{}); }
      return res;
    }catch(_){
      if(isNav){
        const idx=await c.match('./index.html');
        if(idx) return idx;
      }
      return new Response('آفلاین — این بخش در حافظه اپ ذخیره نشده است.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
