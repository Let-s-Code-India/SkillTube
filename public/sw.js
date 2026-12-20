const CACHE="skilltube-shell-v4";
const SHELL=["/","/offline.html","/js/theme-boot.js","/css/app.css","/logo.svg"];
self.addEventListener("install",(event)=>event.waitUntil(caches.open(CACHE).then((cache)=>cache.addAll(SHELL))));
self.addEventListener("activate",(event)=>event.waitUntil(caches.keys().then((keys)=>Promise.all(keys.filter((key)=>key!==CACHE).map((key)=>caches.delete(key))))));
self.addEventListener("fetch",(event)=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);
  if(url.origin!==location.origin)return;
  event.respondWith(fetch(event.request).catch(()=>caches.match(event.request).then((match)=>match||caches.match("/offline.html"))));
});

// Push notifications: only the report system sends them. The text is generic by design
// (no reason, listing name or reporter) because it can show on a locked screen.
self.addEventListener("push",(event)=>{
  let data={};
  try{data=event.data?event.data.json():{};}catch{}
  const title=typeof data.title==="string"&&data.title?data.title.slice(0,60):"SkillTube";
  const body=typeof data.body==="string"?data.body.slice(0,200):"You have a new report notice.";
  const url=typeof data.url==="string"&&/^\/app\/#\/report\/[0-9a-f-]{36}$/i.test(data.url)?data.url:"/app/#/updates";
  const tag=typeof data.tag==="string"?data.tag.slice(0,80):"skilltube-report";
  event.waitUntil(self.registration.showNotification(title,{body,tag,icon:"/icon-192.png",badge:"/icon-192.png",data:{url}}));
});
self.addEventListener("notificationclick",(event)=>{
  event.notification.close();
  const target=new URL(event.notification.data&&event.notification.data.url?event.notification.data.url:"/app/#/updates",self.location.origin).href;
  event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then((list)=>{
    for(const client of list){
      if(new URL(client.url).origin===self.location.origin&&"focus" in client){
        return client.focus().then((focused)=>{
          if("navigate" in focused)return focused.navigate(target).catch(()=>self.clients.openWindow(target));
          return self.clients.openWindow(target);
        });
      }
    }
    return self.clients.openWindow(target);
  }));
});
