/* Only the public Fans page is in scope. No cached personal or event data. */
const OFFLINE={"en":{"title":"Where to see us","message":"You are offline. Reconnect to see the latest dates.","retry":"Try again"},"fr":{"title":"Où nous voir","message":"Vous êtes hors connexion. Reconnectez-vous pour voir les dates à jour.","retry":"Réessayer"},"de":{"title":"Wo Sie uns sehen","message":"Sie sind offline. Stellen Sie eine Internetverbindung her, um aktuelle Termine zu sehen.","retry":"Erneut versuchen"},"es":{"title":"Dónde vernos","message":"No estás conectado a Internet. Vuelve a conectarte para ver las fechas actualizadas.","retry":"Reintentar"},"nl":{"title":"Waar je ons kunt zien","message":"Je bent offline. Maak opnieuw verbinding om de actuele data te zien.","retry":"Opnieuw proberen"},"it":{"title":"Dove vederci","message":"Non sei connesso a Internet. Ricollegati per vedere le date aggiornate.","retry":"Riprova"}};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',ev=>ev.waitUntil(self.clients.claim()));
self.addEventListener('fetch',ev=>{
 const url=new URL(ev.request.url),scope=new URL(self.registration.scope);
 if(ev.request.mode!=='navigate'||url.origin!==scope.origin||url.pathname!==scope.pathname)return;
 ev.respondWith(fetch(ev.request,{cache:'no-store'}).catch(()=>{
  const wanted=url.searchParams.get('lang'),lang=Object.prototype.hasOwnProperty.call(OFFLINE,wanted)?wanted:'it',l=OFFLINE[lang];
  return new Response('<!doctype html><html lang="'+lang+'"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+l.title+'</title><body style="font-family:system-ui;padding:24px;color:#292020"><h1>Teatro del Ramino</h1><p>'+l.message+'</p><a href="./dove-vederci.html?lang='+lang+'">'+l.retry+'</a></body></html>',{headers:{'Content-Type':'text/html;charset=UTF-8','Cache-Control':'no-store'}})
 }));
});
