'use strict';
async function waitRaminoPushActive(reg) {
 for(let n=0;n<40;n++){if(reg.active?.state==='activated')return reg; await new Promise(r=>setTimeout(r,200));}
 throw Error('Service worker non attivato');
}

window.raminoCalendarPushStart=(box,client,active)=>{
 const cfg=window.RAMINO_PUSH_CONFIG;
 const enable=box.querySelector('[data-push-enable]'), disable=box.querySelector('[data-push-disable]'), status=box.querySelector('[role=status]');
 const note=t=>{if(active())status.textContent=t;};
 if(!cfg||!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window)){
  note('Su iPhone, apri il calendario dall’icona sulla schermata Home.');return;
 }
 let reg,busy=false;
 const run=fn=>async()=>{if(busy||!reg||!active())return;busy=true;try{await fn()}catch{note('Operazione non riuscita. Riprova.')}finally{busy=false}};
 enable.onclick=run(async()=>{
  if(await Notification.requestPermission()!=='granted'){note('Permesso non concesso. Controlla le impostazioni del dispositivo.');return;}
  if(!active())return;
  let sub=await reg.pushManager.getSubscription(),created=false;
  if(!sub){
   const b=cfg.vapidPublic.replace(/-/g,'+').replace(/_/g,'/');
   const key=Uint8Array.from(atob(b.padEnd(Math.ceil(b.length/4)*4,'=')),x=>x.charCodeAt(0));
   sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});created=true;
  }
  if(!active()){if(created)await sub.unsubscribe();return;}
  const j=sub.toJSON(),r=await client.rpc('ramino_push_subscribe',{ep:sub.endpoint,pk:j.keys?.p256dh,ak:j.keys?.auth});
  if(r.error){if(created)await sub.unsubscribe();throw r.error;}
  note('Notifiche delle nuove date attivate su questo dispositivo.');
 });
 disable.onclick=run(async()=>{
  const sub=await reg.pushManager.getSubscription();
  if(sub){const r=await client.rpc('ramino_push_unsubscribe',{ep:sub.endpoint});if(r.error)throw r.error;}
  note('Notifiche delle nuove date disattivate su questo dispositivo.');
 });
 (async()=>{
  try{
   const current=await navigator.serviceWorker.getRegistration(location.href);
   const script=current?.active?.scriptURL||current?.waiting?.scriptURL||current?.installing?.scriptURL;
   if(current?.scope===new URL('./calendario-pilota.html',location.href).href&&script&&script!==new URL('./ramino-push-sw.js',location.href).href){note('Notifiche non attivate: servizio dell’app già presente.');return;}
   const sw=await navigator.serviceWorker.register('./ramino-push-sw.js',{scope:'./calendario-pilota.html'});
   reg=await waitRaminoPushActive(sw);
   if(active()){enable.disabled=false;disable.disabled=false;}
  }catch{note('Non riesco ad avviare le notifiche su questo dispositivo.');}
 })();
};
