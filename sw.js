self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={title:'2DO',body:''};
  try{d=e.data?e.data.json():d}catch(x){}
  e.waitUntil(Promise.all([badge(),self.registration.showNotification(d.title||'2DO',{body:d.body||'',tag:d.tag||'2do',icon:'icon-192.png',badge:'icon-192.png',data:{url:d.url||'./'}})]));
});
/* Zahl am App-Symbol: Termine legt index.html im Cache "2do-badge" ab */
async function badge(){try{
  if(!('setAppBadge' in navigator))return;
  const r=await(await caches.open('2do-badge')).match('due');if(!r)return;
  const d=new Date(),td=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const n=(await r.json()).filter(x=>x<=td).length;
  await(n?navigator.setAppBadge(n):navigator.clearAppBadge());
}catch(x){}}
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c)return c.focus()}
    return self.clients.openWindow(e.notification.data&&e.notification.data.url||'./');
  }));
});
