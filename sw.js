// Отдельный кеш для каждого репозитория на одном домене github.io.
const BASE = new URL('./',self.location.href);
const PREFIX = 'vdxo-' + encodeURIComponent(BASE.pathname) + ':';
const RELEASE = '3.1.0';
const CACHE = PREFIX + RELEASE;
const ASSETS = [
  'school-art.css','school-art.js','archive.js','cinema.js','cinema.css',
  'lessons.js','study.css','study.js',
  'journal.js','journal.css',
  'skyline.css','skyline.js','room.js','room.css','circuit.js','profile.js','medals.js','acoustic.js',
  'recap.js','finish.css','boards-final.css','guide.js','scene.css','victory.js','orbit.js','earth-map.js',
  'trainer.js','bot-paths.js','bot-chess.js','bot-cards.js','bot-lines.js','bot-sport.js','bot-motion.js',
  'bot-tactics.js','bot-puzzles.js','bot-water.js','bot-table.js','bot-stones.js',
  'arcades.js','arcades.css','tactics.js','tactics.css','puzzles.js','puzzles.css','tricks.js','tricks.css','golf.js','golf.css','pipes.js','pipes.css','treasure.js','treasure.css','corners.js','corners.css','dice.js','dice.css','minigo.js','minigo.css','echo.js','echo.css',
  'collection.js','collection.css',
  'personal.js','lounge.js','settings.js','lounge.css','boards-polish.css',
  'extra.js','library.js','more-ui.js','extra.css','assets/chess.js','chess-art.js','durak.js','durak.css','hockey.js','hockey.css',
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
    const existed=await caches.has(CACHE);
    const cache=await caches.open(CACHE);
    try {
      await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
      const source=await (await cache.match(new URL('app.js',BASE).href)).text();
      if(!source.includes("const RELEASE='"+RELEASE+"'"))throw Error('Файлы из разных версий');
    } catch (error) {
      if(!existed)await caches.delete(CACHE);
      throw error;
    }
    await self.skipWaiting();
  })());
});
// Версии до 2.1 не слушают смену контроллера. Один раз перезапускаем их из воркера.
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    const legacy=keys.some(k=>['1.0.0','2.0.0','2.0.1'].some(v=>k===PREFIX+v));
    await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
    if(legacy){
      const windows=await self.clients.matchAll({type:'window'});
      // Загрузка страницы сама ждёт окончания activate. Не ждём её внутри waitUntil.
      for(const client of windows){
        const url=new URL(client.url);
        if(url.origin===BASE.origin && [BASE.pathname,BASE.pathname+'index.html'].includes(url.pathname)){
          client.navigate(client.url).catch(()=>{});
        }
      }
    }
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if (req.method!=='GET') return;
  const url=new URL(req.url);
  url.hash=''; url.search='';
  const key=url.href===BASE.href ? new URL('index.html',BASE).href : url.href;
  if (!ASSETS.includes(key)) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(key);
    if(cached) return cached;
    const response=await fetch(key);
    if (response.ok) await cache.put(key,response.clone()).catch(()=>{});
    return response;
  })());
});
self.addEventListener('message',event=>{
  if(event.data==='release?'){event.source?.postMessage({type:'release',version:RELEASE});return;}
  if (event.data!=='ready?' || !event.ports[0]) return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const keys=new Set((await cache.keys()).map(r=>r.url));
    event.ports[0].postMessage(ASSETS.every(url=>keys.has(url)));
  })());
});

