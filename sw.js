// Отдельный кеш для каждого репозитория на одном домене github.io.
const BASE = new URL('./',self.location.href);
const PREFIX = 'vdxo-' + encodeURIComponent(BASE.pathname) + ':';
const CACHE = PREFIX + '2.0.1';
const ASSETS = [
  'index.html','app.js','style.css','links.js','board.js','art.js','table.js','club.css','scan.js','paper.js','manifest.webmanifest',
  'assets/app-180.png','assets/app-192.png','assets/app-512.png','assets/app-maskable.png',
  'assets/duel.svg','assets/qr.js','assets/readqr.js','assets/mqtt.js',
  'assets/manrope-cyrillic-600.woff2',
  'assets/manrope-cyrillic-800.woff2',
  'assets/manrope-latin-600.woff2',
  'assets/manrope-latin-800.woff2',
  'assets/unbounded-cyrillic-800.woff2',
  'assets/unbounded-latin-800.woff2'
].map(path=>new URL(path,BASE).href);

self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
  })());
});
// Новую версию подключаем после закрытия старых вкладок, не меняя игру посреди партии.
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if (req.method!=='GET') return;
  const url=new URL(req.url);
  url.hash=''; url.search='';
  const key=url.href===BASE.href ? ASSETS[0] : url.href;
  if (!ASSETS.includes(key)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(key);
    if(cached) return cached;
    const response=await fetch(key);
    if (response.ok) await cache.put(key,response.clone());
    return response;
  })());
});
self.addEventListener('message',event=>{
  if(event.data==='update'){ event.waitUntil(self.skipWaiting());return; }
  if (event.data!=='ready?' || !event.ports[0]) return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const keys=new Set((await cache.keys()).map(r=>r.url));
    event.ports[0].postMessage(ASSETS.every(url=>keys.has(url)));
  })());
});

