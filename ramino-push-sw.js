'use strict';
const allowed=new Set([3,4,5]);
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const eventId=id=>Number.isSafeInteger(id)&&id>0;
self.addEventListener('install',ev=>ev.waitUntil(self.skipWaiting()));
self.addEventListener('message',ev=>{
 if(ev.data==='ramino-push-capabilities')ev.ports?.[0]?.postMessage('ramino-chat-v1');
});
self.addEventListener('push',ev=>{
 let payload;try{payload=ev.data?.json()}catch{return}const id=payload?.eventId;
 if(payload?.kind==='date'){
  if(!Number.isSafeInteger(id)||id<1)return;
  ev.waitUntil(self.registration.showNotification('Teatro del Ramino',{body:'C’è una nuova data nel calendario.',tag:'ramino-date-'+id,data:{id,kind:'date'}}));return;
 }
 if(payload?.kind==='chat-event'||payload?.kind==='chat-general'){
  const event=payload.kind==='chat-event', room=payload.roomId;
  if(event?!eventId(id):typeof room!=='string'||!uuid.test(room))return;
  const target=event?id:room;
  ev.waitUntil(self.registration.showNotification('Teatro del Ramino',{
   body:'C’è un nuovo messaggio nell’app.',
   tag:'ramino-chat-'+target,
   data:{kind:payload.kind,id:target}
  }));return;
 }
 if(!allowed.has(id))return;
 ev.waitUntil(self.registration.showNotification('Teatro del Ramino · prova privata',{body:'Apri il calendario per vedere la data di prova.',tag:'ramino-pilot-'+id,data:{id}}));
});
self.addEventListener('notificationclick',ev=>{
 ev.notification.close();const id=ev.notification.data?.id, kind=ev.notification.data?.kind;
 let path;
 if(kind==='chat-event'&&eventId(id))path='calendario-pilota.html#evento/'+id+'/chat';
 else if(kind==='chat-general'&&typeof id==='string'&&uuid.test(id))path='calendario-pilota.html#chat/'+id;
 else if(kind==='date'&&eventId(id))path='calendario-pilota.html#evento/'+id;
 else if(kind===undefined&&allowed.has(id))path='push-pilot.html#push-pilot/'+id;
 else return;
 const target=new URL(path,self.registration.scope).href;
 ev.waitUntil((async()=>{
  for(const c of await clients.matchAll({type:'window',includeUncontrolled:true})){
   const current=new URL(c.url), dest=new URL(target);
   if(current.origin===dest.origin&&current.pathname===dest.pathname){await c.navigate(target);await c.focus();return;}
  }
  await clients.openWindow(target);
 })());
});
