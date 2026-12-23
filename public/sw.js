const CACHE="skilltube-shell-v5";
const SHELL=["/","/offline.html","/js/theme-boot.js","/css/app.css","/logo.svg"];
// Notification pictures: the colour logo (large) and a white hexagon on a transparent background.
// Android paints the small status-bar icon from the shape (alpha) only, so it must be a white silhouette.
const PUSH_ICON="/image/app/app-push-icon-192.png";
const PUSH_BADGE="/image/app/app-push-badge-96.png";
// Take over quickly so a changed notification look or text applies without waiting for every tab to close.
self.addEventListener("install",(event)=>{
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache)=>cache.addAll(SHELL)));
});
self.addEventListener("activate",(event)=>event.waitUntil(
  caches.keys().then((keys)=>Promise.all(keys.filter((key)=>key!==CACHE).map((key)=>caches.delete(key)))).then(()=>self.clients.claim())
));
self.addEventListener("fetch",(event)=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);
  if(url.origin!==location.origin)return;
  event.respondWith(fetch(event.request).catch(()=>caches.match(event.request).then((match)=>match||caches.match("/offline.html"))));
});

// Push notifications: only the report system sends them. The words are generic by design
// (no reason, listing name or reporter) because a notification can show on a locked screen.
// The server may send {kind, days}; older messages that only carry text are recognised too.
const NOTICE={
  developer:{
    title:"A report needs your reply",
    body:(days)=>"Open SkillTube to review it and reply."+(days>0?` ${days} day${days===1?"":"s"} left.`:""),
  },
  reporter:{
    title:"Your report got a reply",
    body:()=>"Read it in SkillTube. If you are satisfied, no action is needed.",
  },
};
function noticeKind(data){
  if(typeof data.kind==="string"&&Object.prototype.hasOwnProperty.call(NOTICE,data.kind))return data.kind;
  const text=`${data.title||""} ${data.body||""}`;
  if(/your report received a reply/i.test(text))return "reporter";
  if(/a report was filed about your/i.test(text))return "developer";
  return null;
}
function noticeDays(data){
  if(Number.isInteger(data.days)&&data.days>=0&&data.days<=99)return data.days;
  const found=/you have (\d{1,2}) day/i.exec(typeof data.body==="string"?data.body:"");
  return found?Number(found[1]):0;
}
// Build the title, body and pictures of one notification.
function noticeOptions(data){
  const kind=noticeKind(data);
  let title,body;
  if(kind){
    title=NOTICE[kind].title;
    body=NOTICE[kind].body(noticeDays(data));
  }else{
    title=typeof data.title==="string"&&data.title?data.title.slice(0,60):"SkillTube";
    body=typeof data.body==="string"&&data.body?data.body.slice(0,200):"You have a new report notice.";
  }
  const url=typeof data.url==="string"&&/^\/app\/#\/report\/[0-9a-f-]{36}$/i.test(data.url)?data.url:"/app/#/updates";
  const tag=typeof data.tag==="string"&&data.tag?data.tag.slice(0,80):"skilltube-report";
  return{title,options:{body,tag,icon:PUSH_ICON,badge:PUSH_BADGE,lang:"en",timestamp:Date.now(),data:{url}}};
}
self.addEventListener("push",(event)=>{
  let data={};
  try{data=event.data?event.data.json():{};}catch{}
  if(!data||typeof data!=="object")data={};
  const {title,options}=noticeOptions(data);
  event.waitUntil(self.registration.showNotification(title,options));
});
// Settings can ask for a sample so the look can be checked without waiting for a real report.
self.addEventListener("message",(event)=>{
  const message=event.data;
  if(!message||message.type!=="preview")return;
  const kind=message.kind==="reporter"?"reporter":"developer";
  const {title,options}=noticeOptions({kind,days:3,tag:"skilltube-preview"});
  event.waitUntil(self.registration.showNotification(title,options));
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
