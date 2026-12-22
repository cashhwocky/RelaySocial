// Only cache the public, versioned app shell. Never intercept or store private API/media requests.
const CACHE="relay-shell-0.7.0-call-transport";
const SHELL=["./","./index.html","./style.css","./app.js","./core.js","./calls.js","./config.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("relay-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET"||new URL(event.request.url).origin!==self.location.origin)return;
 const publicURLs=new Set(SHELL.map(path=>new URL(path,self.registration.scope).href));
 if(!publicURLs.has(event.request.url)&&event.request.mode!=="navigate")return;
 event.respondWith(fetch(event.request).then(response=>{
  if(response.ok&&publicURLs.has(event.request.url)){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(c=>c.put(event.request,copy)));}
  return response;
 }).catch(async()=>await caches.match(event.request)||(event.request.mode==="navigate"?await caches.match("./index.html"):null)||Response.error()));
});

self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{const list=await self.clients.matchAll({type:"window",includeUncontrolled:true});if(list.length)await list[0].focus();else await self.clients.openWindow("./");})());
});

// Generic system push: no message contents, names or photos in the payload.
self.addEventListener("push",event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 if(!["message","typing","mention"].includes(data.type)||!/^[a-f0-9-]{36}$/.test(data.conversation||""))return;
 event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});if(windows.some(w=>w.visibilityState==="visible"))return;await self.registration.showNotification("Relay Social",{body:data.type==="typing"?"A friend is typing…":data.type==="mention"?"You were @mentioned":"New chat message",tag:"relay-"+data.type+"-"+data.conversation,icon:"/icon-192.png",badge:"/icon-192.png",data:{conversation:data.conversation}});})());
});
