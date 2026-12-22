'use strict';
const allowed=new Set([3,4,5]);
self.addEventListener('push',ev=>{
 let payload;try{payload=ev.data?.json()}catch{return}const id=payload?.eventId;
 if(payload?.kind==='date'){
  if(!Number.isSafeInteger(id)||id<1)return;
  ev.waitUntil(self.registration.showNotification('Teatro del Ramino',{body:'C’è una nuova data nel calendario.',tag:'ramino-date-'+id,data:{id,kind:'date'}}));return;
 }
 if(!allowed.has(id))return;
 ev.waitUntil(self.registration.showNotification('Teatro del Ramino · prova privata',{body:'Apri il calendario per vedere la data di prova.',tag:'ramino-pilot-'+id,data:{id}}));
});
self.addEventListener('notificationclick',ev=>{
 ev.notification.close();const id=ev.notification.data?.id, date=ev.notification.data?.kind==='date';
 if(date?(!Number.isSafeInteger(id)||id<1):!allowed.has(id))return;
 const target=new URL((date?'calendario-pilota.html#evento/':'push-pilot.html#push-pilot/')+id,self.registration.scope).href;
 ev.waitUntil((async()=>{
  for(const c of await clients.matchAll({type:'window',includeUncontrolled:true})){
   const current=new URL(c.url), dest=new URL(target);
   if(current.origin===dest.origin&&current.pathname===dest.pathname){await c.navigate(target);await c.focus();return;}
  }
  await clients.openWindow(target);
 })());
});
