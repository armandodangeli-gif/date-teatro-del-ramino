'use strict';
async function waitRaminoPushActive(reg) {
 for(let n=0;n<40;n++){if(reg.active?.state==='activated')return reg; await new Promise(r=>setTimeout(r,200));}
 throw Error('Service worker non attivato');
}

const cfg=window.RAMINO_PUSH_CONFIG;
const $=id=>document.getElementById(id);
const say=t=>$('status').textContent=t;
if(!cfg||!window.supabase)say('La prova privata non è ancora configurata.');
else {
const sb=window.supabase.createClient(cfg.url,cfg.anon,{auth:{storageKey:cfg.storageKey}});
let rev=0, uid=null, reg=null, busy=false;
const valid=(n,u)=>n===rev&&u===uid;
function hide(){uid=null;$('pilot').hidden=true;$('dates').replaceChildren()}
async function load(session){
 const n=++rev;hide();$('login').hidden=Boolean(session);
 if(!session){say('Accedi con il tuo account autorizzato.');return;}
 try{
  const verified=await sb.auth.getUser();
  if(n!==rev)return;
  if(verified.error||verified.data.user?.id!==session.user.id)throw Error();
  const allowed=await sb.rpc('ramino_push_pilot_allowed');
  if(n!==rev)return;
  if(allowed.error||allowed.data!==true){say('Questa prova non è disponibile per il tuo account.');return;}
  uid=verified.data.user.id;
  const [results,operator]=await Promise.all([sb.from('ramino_push_pilot_events').select('id,event_date,title,place').order('id'),sb.rpc('ramino_push_pilot_can_send')]);
  if(n!==rev)return;
  if(results.error)throw Error();
  for(const row of results.data){
   const li=document.createElement('li');
   li.textContent=new Date(row.event_date+'T12:00:00').toLocaleDateString('it-IT',{dateStyle:'long'})+' · '+row.place+' · '+row.title;
   if(location.hash==='#push-pilot/'+row.id)li.setAttribute('aria-current','true');
   if(operator.data===true){
    const button=document.createElement('button');button.textContent='Invia prova ai dispositivi autorizzati';
    button.onclick=async()=>{
      if(!valid(n,verified.data.user.id)||button.disabled||!window.confirm('Inviare una notifica di prova solo ai dispositivi autorizzati?'))return;
      button.disabled=true;
      try{const r=await sb.functions.invoke('ramino-push-pilot',{body:{eventId:row.id}});
       if(!valid(n,verified.data.user.id))return;
       if(r.error)throw Error();
       say(r.data.claimed?'Accettate dai servizi push: '+r.data.accepted+'. Non accettate: '+r.data.failed+'.':'Nessun dispositivo abilitato ancora da avvisare per questa prova.');
      }catch{if(valid(n,verified.data.user.id))say('Invio non verificato. Non riprovare senza controllare.');}
    };li.append(button);
   }
   $('dates').append(li);
  }
  $('pilot').hidden=false;
  if('serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window){
    const registered=await navigator.serviceWorker.getRegistration(location.href);
    const script=registered?.active?.scriptURL||registered?.waiting?.scriptURL||registered?.installing?.scriptURL;
    if(registered?.scope===new URL('./push-pilot.html',location.href).href&&script&&script!==new URL('./ramino-push-sw.js',location.href).href){say('Questo sito ha già un servizio per l’app. Prova non attivata per evitare conflitti.');return;}
    const sw=await navigator.serviceWorker.register('./ramino-push-sw.js',{scope:'./push-pilot.html'});
    if(n!==rev)return;
    reg=await waitRaminoPushActive(sw);
    if(n!==rev)return;
    $('enable').disabled=false;
    say('Per ricevere le notifiche su questo dispositivo, tocca Attiva notifiche.');
  }else{ $('enable').disabled=true;say('Su iPhone, apri questa pagina dall’icona aggiunta alla schermata Home.'); }
 }catch{if(n===rev){hide();say('Non riesco ad aprire la prova privata.')}}
}
$('login').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const r=await sb.auth.signInWithPassword({email:String(f.get('email')),password:String(f.get('password'))});e.target.elements.password.value='';if(r.error)say('Accesso non riuscito.');};
$('enable').disabled=true;
function vapid(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0))}
$('enable').onclick=async()=>{
 if(!uid||!reg||busy)return;
 const n=rev,u=uid;busy=true;let sub,created=false;
 try{
  if(await Notification.requestPermission()!=='granted')throw Error();
  if(!valid(n,u))return;
  sub=await reg.pushManager.getSubscription();
  if(!sub){sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapid(cfg.vapidPublic)});created=true;}
  if(!valid(n,u)){if(created)await sub.unsubscribe();return;}
  const j=sub.toJSON(),r=await sb.rpc('ramino_push_pilot_sub',{ep:sub.endpoint,pk:j.keys?.p256dh,ak:j.keys?.auth});
  if(r.error){if(created)await sub.unsubscribe();throw r.error;}
  if(valid(n,u))say('Notifiche attivate su questo dispositivo.');
 }catch{if(valid(n,u))say('Notifiche non attivate. Controlla i permessi del dispositivo.');}finally{busy=false;}
};
async function revoke(){
 const sub=await reg?.pushManager.getSubscription();if(!sub)return true;
 const r=await sb.rpc('ramino_push_pilot_unsub',{ep:sub.endpoint});
 return !r.error;
}
$('disable').onclick=async()=>{if(!uid||busy)return;busy=true;try{say(await revoke()?'Notifiche disattivate.':'Disattivazione non verificata.')}finally{busy=false}};
$('exit').onclick=async()=>{if(busy)return;busy=true;try{if(!await revoke()){say('Prima disattiva le notifiche.');return;} if('serviceWorker' in navigator){const scopes=['./calendario-pilota.html','./push-pilot.html'].map(p=>new URL(p,location.href).href);for(const sw of await navigator.serviceWorker.getRegistrations()){if(!scopes.includes(sw.scope)||sw.active?.scriptURL!==new URL('./ramino-push-sw.js',location.href).href)continue;const sub=await sw.pushManager.getSubscription();if(sub){const result=await Promise.all([sb.rpc('ramino_push_unsubscribe',{ep:sub.endpoint}),sb.rpc('ramino_push_pilot_unsub',{ep:sub.endpoint})]);let local=false;try{local=await sub.unsubscribe()}catch{}if(result.some(r=>r.error)&&!local){say('Prima disattiva le notifiche sul dispositivo.');return;}}}} await sb.auth.signOut({scope:'local'})}finally{busy=false}};
sb.auth.onAuthStateChange((_e,s)=>setTimeout(()=>load(s),0));
window.addEventListener('hashchange',()=>sb.auth.getSession().then(r=>load(r.data.session)));
}
