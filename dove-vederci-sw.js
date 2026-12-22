/* Only the public Fans page is in scope. No cached personal or event data. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',ev=>ev.waitUntil(self.clients.claim()));
self.addEventListener('fetch',ev=>{
 const url=new URL(ev.request.url),scope=new URL(self.registration.scope);
 if(ev.request.mode!=='navigate'||url.origin!==scope.origin||url.pathname!==scope.pathname)return;
 ev.respondWith(fetch(ev.request,{cache:'no-store'}).catch(()=>new Response('<!doctype html><html lang="it"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dove vederci</title><body style="font-family:system-ui;padding:24px;color:#292020"><h1>Teatro del Ramino</h1><p>Non sei connesso a Internet. Ricollegati per vedere le date aggiornate.</p><a href="./dove-vederci.html">Riprova</a></body></html>',{headers:{'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store'}})));
});
