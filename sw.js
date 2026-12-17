self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{
  let d={title:'2DO',body:''};
  try{d=e.data?e.data.json():d}catch(x){}
  e.waitUntil(self.registration.showNotification(d.title||'2DO',{body:d.body||'',tag:d.tag||'2do',icon:'icon-192.png',badge:'icon-192.png',data:{url:d.url||'./'}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c)return c.focus()}
    return self.clients.openWindow(e.notification.data&&e.notification.data.url||'./');
  }));
});
