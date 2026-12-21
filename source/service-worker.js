// Browser-only updater. All remote files are public release assets from Relay's own repository.
// Never request or cache credentials, private chats, user media, or third-party code.
const CACHE="relay-web-immutable-v2", UPDATE_CACHE="relay-web-release-v2", TTL=120000;
const API="https://api.github.com/repos/cashhwocky/RelaySocial", RAW="https://raw.githubusercontent.com/cashhwocky/RelaySocial/";
const REQUIRED=["index.html","app.js","calls.js","core.js","config.js","style.css","icon-192.png","icon-512.png","apple-touch-icon.png","manifest.webmanifest"];
const MIME={html:"text/html; charset=utf-8",js:"application/javascript; charset=utf-8",css:"text/css; charset=utf-8",webmanifest:"application/manifest+json",json:"application/json; charset=utf-8",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp",svg:"image/svg+xml",ico:"image/x-icon",woff:"font/woff",woff2:"font/woff2",txt:"text/plain; charset=utf-8",mp4:"video/mp4",webm:"video/webm"};
const validRef=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const validName=s=>typeof s==="string"&&s.length<=160&&!s.includes("..")&&s.split("/").every(v=>/^[A-Za-z0-9_.-]+$/.test(v))&&Object.hasOwn(MIME,s.split(".").pop().toLowerCase());
const type=n=>MIME[n.split(".").pop().toLowerCase()];
const scope=new URL(self.registration.scope);
const origin=scope.origin,base=scope.pathname;
const href=p=>new URL(p.replace(/^\//,""),scope).href;
const assetURL=(ref,name)=>href("/r/"+ref+"/"+name);
const metaURL=href("/__relay_web_update");
const json=x=>new Response(JSON.stringify(x),{headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const resource=(bytes,name,immutable=false)=>new Response(bytes,{headers:{"Content-Type":type(name),"Cache-Control":immutable?"public, max-age=31536000, immutable":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
let lastCheck=0, checking=null, browserSyncStatus="not_checked";
async function api(url){const r=await fetch(url,{mode:"cors",credentials:"omit",headers:{Accept:"application/vnd.github+json"},cache:"no-store"});if(!r.ok)throw Error("Release lookup unavailable");return r.json();}
async function getAsset(cache,ref,name){
 if(!validRef(ref)||!validName(name))throw Error("Invalid release asset");
 const key=assetURL(ref,name),old=await cache.match(key);if(old)return old;
 const r=await fetch(RAW+ref+"/app/src/main/assets/"+name.split("/").map(encodeURIComponent).join("/"),{mode:"cors",credentials:"omit"});
 if(!r.ok||Number(r.headers.get("content-length")||0)>4000000)throw Error("Release asset unavailable");
 const bytes=await r.arrayBuffer();if(!bytes.byteLength||bytes.byteLength>4000000)throw Error("Invalid release asset");
 const result=resource(bytes,name,true);await cache.put(key,result.clone());return result;
}
async function stored(){try{const c=await caches.open(UPDATE_CACHE),r=await c.match(metaURL);return r?await r.json():null;}catch{return null;}}
async function serverRelease(){try{const r=await fetch(href("/release.json"),{cache:"no-store",credentials:"omit"});return r.ok?await r.json():null;}catch{return null;}}
async function check(){
 if(checking)return checking;
 if(Date.now()-lastCheck<TTL)return stored();
 checking=(async()=>{
  let cached=await stored();const server=await serverRelease();
  try{
   browserSyncStatus="checking";
   const release=await api(API+"/releases/latest"), match=/^alpha-(\d+)$/.exec(release.tag_name||"");
   if(!match||release.draft||!Array.isArray(release.assets)||!release.assets.some(a=>/\.apk$/i.test(a.name||"")))return cached;
   const build=Number(match[1]);browserSyncStatus="verified";
   if(build<=Math.max(cached?.build||0,server?.build||0))return cached;
   let ref=release.target_commitish;if(!validRef(ref))ref=(await api(API+"/commits/"+encodeURIComponent(release.tag_name))).sha;
   if(!validRef(ref))return cached;
   const c=await caches.open(UPDATE_CACHE);
   await Promise.all(REQUIRED.map(name=>getAsset(c,ref,name)));
   const html=await(await getAsset(c,ref,"index.html")).text();
   if(!html.includes('id="app"')||!html.includes("app.js")||!html.includes("</head>"))throw Error("Incompatible release");
   // Only commit an update after every essential file is cached at the exact SHA.
   cached={ref,tag:release.tag_name,name:String(release.name||release.tag_name).slice(0,120),build,published:release.published_at||"",source:"browser-github"};
   await c.put(metaURL,json(cached));
  }catch{browserSyncStatus="unavailable";/* Retain the last fully cached release, or fall back to the server. */}
  lastCheck=Date.now();return cached;
 })().finally(()=>{checking=null;});return checking;
}
function renderIndex(src,r){
 const prefix=base+"r/"+r.ref+"/";
 const html=src.replace(/\b(src|href)=(["'])([^"']+)\2/g,(all,attr,q,path)=>{
  const file=path.replace(/^\.\//,"");
  if(file==="manifest.webmanifest")return attr+"="+q+base+"manifest.webmanifest"+q;
  return validName(file)&&!file.includes(":")?attr+"="+q+prefix+file+q:all;
 });
 return html.replace("</head>",'<meta name="relay-web-ref" content="'+escape(r.ref)+'"><meta name="relay-web-build" content="'+r.build+'"><link rel="stylesheet" href="'+base+'web.css"><script src="'+base+'web-client.js"></script></head>');
}
async function active(){
 const cached=await check(),server=await serverRelease();
 return cached&&cached.build>(server?.build||0)?cached:null;
}
async function navigation(req){
 try{const release=await active();if(release){const c=await caches.open(UPDATE_CACHE);const index=await c.match(assetURL(release.ref,"index.html"));if(index)return resource(renderIndex(await index.text(),release),"index.html");}}catch{}
 return fetch(req);
}
async function releaseResponse(req){
 try{const r=await active();if(r)return json({...r,browser_sync_status:browserSyncStatus});const server=await fetch(req);if(server.ok)return json({...await server.json(),browser_sync_status:browserSyncStatus});return server;}catch{}return fetch(req);
}
async function pinned(req,ref,name){
 const c=await caches.open(UPDATE_CACHE),old=await c.match(req);if(old)return old;
 const normal=await caches.open(CACHE),cached=await normal.match(req);if(cached)return cached;
 try{const r=await fetch(req);if(r.ok){await normal.put(req,r.clone());return r;}}catch{}
 const release=await stored();if(release?.ref===ref&&validName(name)&&name!=="index.html")return getAsset(c,ref,name);
 return new Response("Release asset unavailable",{status:503});
}
async function manifest(req){
 try{const r=await active();if(r){const c=await caches.open(UPDATE_CACHE),m=await(await getAsset(c,r.ref,"manifest.webmanifest")).json();m.id=base;m.scope=base;m.start_url=base;m.display="standalone";m.orientation="any";m.icons=(m.icons||[]).map(i=>({...i,src:validName(i.src?.replace(/^\.\//,""))?base+"r/"+r.ref+"/"+i.src.replace(/^\.\//,""):i.src}));return resource(JSON.stringify(m),"manifest.webmanifest");}}catch{}
 return fetch(req);
}
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith("relay-shell-"))await caches.delete(name);await self.clients.claim();})()));
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=="GET"||url.origin!==origin||!url.pathname.startsWith(base))return;
 const route="/"+url.pathname.slice(base.length);
 if(route==="/release.json"){e.respondWith(releaseResponse(e.request));return;}
 if(route==="/"||route==="/index.html"){e.respondWith(navigation(e.request));return;}
 if(route==="/manifest.webmanifest"){e.respondWith(manifest(e.request));return;}
 const m=/^\/r\/([a-f0-9]{40})\/(.+)$/.exec(route);
 if(m&&validName(m[2])&&m[2]!=="index.html"&&m[2]!=="worker.js")e.respondWith(pinned(e.request,m[1],m[2]));
});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const list=await self.clients.matchAll({type:"window",includeUncontrolled:true});if(list.length)await list[0].focus();else await self.clients.openWindow(scope.href);})());});
