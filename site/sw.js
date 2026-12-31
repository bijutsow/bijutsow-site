/* Without internet, every page of the site is the game. With it, nothing changes: each file still comes from the network first, so nobody is ever left with an old version. */
const KEEP='morpho-cf447107c5',FILES=["/play", "/game.js", "/morpho3d.json", "/logo.png", "/icon.svg", "/favicon.ico", "/apple-touch-icon.png", "/icon-192.png", "/icon-512.png", "/play.webmanifest", "/fonts/exo-latin-500.woff2", "/fonts/caveat-latin-600.woff2"];
/* what the game needs comes first; the icons follow, and nothing waits for them */
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(KEEP).then(c=>{const get=l=>c.addAll(l.map(f=>new Request(f,{cache:'reload'}))),icon=f=>/icon|manifest/.test(f);return get(FILES.filter(f=>!icon(f))).then(()=>{get(FILES.filter(icon)).catch(()=>{})})}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('morpho-')&&n!==KEEP).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
/* the same page of the game, told that there is no internet */
const game=async()=>{const r=await caches.match('/play');if(!r)return Response.error();const t=(await r.text()).replace('<html ','<html data-offline ').replace('<head>','<head><base href="/">');return new Response(t,{headers:{'Content-Type':'text/html; charset=utf-8'}})};
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
 if(q.mode==='navigate')e.respondWith(fetch(q).catch(game));
 else if(FILES.includes(u.pathname))e.respondWith(fetch(q).catch(async()=>await caches.match(u.pathname)||Response.error()))});
