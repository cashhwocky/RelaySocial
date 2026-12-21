/* Relay's API client: real GoTrue sessions, REST and private Storage. No service key. */
(function(global){
"use strict";
const escapeHtml=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"})[c]);
const validName=v=>/^[a-z0-9_]{3,24}$/.test(v);
const validUUID=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const emailFor=v=>v.toLowerCase().trim()+"@relay-social.invalid";
const color=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||"")?v:d;
const AV_OPTIONS={faceShape:["round","oval","square","heart"],hairStyle:["wave","crop","bun","curls","side","buzz","long","afro","braids","spiky","ponytail","bald"],eyes:["normal","happy","wink","sleepy","lashes","wide"],brows:["soft","bold","raised","none"],mouth:["smile","grin","open","smirk","neutral","tongue"],facialHair:["none","stubble","mustache","beard","goatee"],glasses:["none","round","square","sunnies","star"],hat:["none","cap","beanie","bucket","headband","crown"],earrings:["none","studs","hoops"],outfit:["tee","hoodie","jacket","jersey","turtleneck"],pet:["none","cat","dog","bunny","frog","dino","axolotl","chick","panda"],accessory:["none","glasses","round","cap"],expression:["smile","neutral","happy"]};
const avatarDefaults={skin:"#c68e6a",hair:"#332424",hairStyle:"wave",shirt:"#a68df2",background:"#594674",accessory:"none",expression:"smile",faceShape:"round",eyes:"normal",eyeColor:"#2b222b",brows:"soft",mouth:"smile",facialHair:"none",glasses:"none",hat:"none",hatColor:"#ff6a3d",earrings:"none",outfit:"tee",freckles:false,blush:false,pet:"none",petColor:"#ffb547"};
const normalizeAvatar=(v={})=>{
 if(!v||typeof v!=="object")v={};
 const pick=(k)=>AV_OPTIONS[k].includes(v[k])?v[k]:avatarDefaults[k];
 const legacyMouth={smile:"smile",neutral:"neutral",happy:"grin"}[v.expression];
 const legacyGlasses={glasses:"square",round:"round"}[v.accessory];
 return {skin:color(v.skin,avatarDefaults.skin),hair:color(v.hair,avatarDefaults.hair),shirt:color(v.shirt,avatarDefaults.shirt),background:color(v.background,avatarDefaults.background),eyeColor:color(v.eyeColor,avatarDefaults.eyeColor),hatColor:color(v.hatColor,avatarDefaults.hatColor),
  hairStyle:pick("hairStyle"),accessory:pick("accessory"),expression:pick("expression"),faceShape:pick("faceShape"),eyes:pick("eyes"),brows:pick("brows"),
  mouth:AV_OPTIONS.mouth.includes(v.mouth)?v.mouth:(legacyMouth||"smile"),facialHair:pick("facialHair"),
  glasses:AV_OPTIONS.glasses.includes(v.glasses)?v.glasses:(legacyGlasses||"none"),hat:AV_OPTIONS.hat.includes(v.hat)?v.hat:(v.accessory==="cap"?"cap":"none"),
  earrings:pick("earrings"),outfit:pick("outfit"),pet:pick("pet"),petColor:color(v.petColor,avatarDefaults.petColor),freckles:v.freckles===true,blush:v.blush===true};
};
const MIME_EXT={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/webm":"webm","audio/webm":"webm","audio/mp4":"m4a","audio/mpeg":"mp3","audio/ogg":"ogg","audio/wav":"wav"};
const cleanMime=type=>String(type||"").split(";")[0].toLowerCase();
const storagePath=p=>p.split("/").map(encodeURIComponent).join("/");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Messages are supplied oldest-first. A Flick has its own Opened/Delivered status.
const latestReceiptMessageId=(messages,userId)=>{for(let i=messages.length-1;i>=0;i--){const m=messages[i];if(m.sender_id===userId&&!m.flick)return m.id;}return null;};
class Api {
 constructor(config,transport=global.fetch.bind(global)){
  this.url=config.url.replace(/\/$/,"");this.key=config.publishableKey;this.transport=transport;this.session=null;this.refreshing=null;this.media=new Map();
 }
 persist(){
  try{const data=JSON.stringify(this.session);if(global.RelayNative){if(!global.RelayNative.saveSession(data))console.warn("Session could not be saved");}else global.sessionStorage?.setItem("relay-session",data);}catch{}
 }
 restore(){try{let raw=global.RelayNative?.loadSession()||global.sessionStorage?.getItem("relay-session");const s=raw?JSON.parse(raw):null;if(s?.access_token&&s?.refresh_token&&s?.user?.id&&validUUID(s.user.id))this.session=s;}catch{}return this.session;}
 clear(){this.session=null;try{global.RelayNative?.clearSession();global.sessionStorage?.removeItem("relay-session");}catch{}this.clearMedia();}
 clearMedia(){for(const x of this.media.values())if(typeof x==="string")URL.revokeObjectURL(x);this.media.clear();}
 async http(path,{method="GET",body,headers={},auth=true,binary=false,retry=true}={}){
  if(auth&&this.session&&path!=="/auth/v1/token?grant_type=refresh_token"&&this.session.expires_at&&this.session.expires_at*1000<Date.now()+30000)await this.refresh();
  const h={apikey:this.key,...headers};
  if(auth&&this.session)h.Authorization="Bearer "+this.session.access_token;
  if(body!==undefined&&!binary){h["Content-Type"]="application/json";body=JSON.stringify(body);}
  let res;
  try{res=await this.transport(this.url+path,{method,headers:h,body,cache:"no-store"});}catch(e){throw new Error("Can't connect to Relay. Check your connection.");}
  if(res.status===401&&auth&&this.session&&retry){await this.refresh();return this.http(path,{method,body:binary?body:body===undefined?undefined:JSON.parse(body),headers,auth,binary,retry:false});}
  if(!res.ok){let err;try{err=await res.json();}catch{}throw new Error(err?.error_description||err?.message||err?.error||"Request failed ("+res.status+")");}
  if(binary&&method==="GET")return res.blob();
  if(res.status===204)return null;
  const txt=await res.text();if(!txt)return null;try{return JSON.parse(txt);}catch{return txt;}
 }
 async login(username,password){
  if(!validName(username))throw new Error("Use your Relay username.");
  const s=await this.http("/auth/v1/token?grant_type=password",{method:"POST",auth:false,body:{email:emailFor(username),password}});
  if(!s?.access_token||!s?.user?.id)throw new Error("Login failed.");
  this.session={...s,expires_at:s.expires_at||Math.floor(Date.now()/1000)+s.expires_in};this.persist();return this.session;
 }
 async register(fields){await this.http("/functions/v1/register",{method:"POST",auth:false,body:fields});return this.login(fields.username,fields.password);}
 async refresh(){
  if(this.refreshing)return this.refreshing;
  if(!this.session?.refresh_token)throw new Error("Sign in again.");
  // The Android call service may have refreshed the shared session in the background; adopt it instead of reusing a spent refresh token.
  try{const raw=global.RelayNative?.loadSession?.();const n=raw?JSON.parse(raw):null;if(n?.refresh_token&&n.user?.id===this.session.user?.id&&n.refresh_token!==this.session.refresh_token){this.session=n;if(n.expires_at&&n.expires_at*1000>Date.now()+30000)return n;}}catch{}
  const token=this.session.refresh_token,oldId=this.session.user?.id;
  this.refreshing=(async()=>{try{const s=await this.http("/auth/v1/token?grant_type=refresh_token",{method:"POST",auth:false,body:{refresh_token:token},retry:false});if(!s?.access_token||!s?.user?.id)throw new Error("Session expired");if(this.session?.user?.id!==oldId)throw new Error("Session changed");this.session={...s,expires_at:s.expires_at||Math.floor(Date.now()/1000)+s.expires_in};this.persist();return this.session;}catch(e){if(!String(e.message).includes("connect"))this.clear();throw e;}finally{this.refreshing=null;}})();return this.refreshing;
 }
 async logout(){try{if(this.session)await this.http("/auth/v1/logout",{method:"POST"});}finally{this.clear();}}
 async user(){return this.http("/auth/v1/user");}
 async get(table,params={}){return this.http("/rest/v1/"+table+"?"+new URLSearchParams(params));}
 async insert(table,body,options={}){return this.http("/rest/v1/"+table+(options.conflict?"?on_conflict="+encodeURIComponent(options.conflict):""),{method:"POST",body,headers:{Prefer:(options.upsert?"resolution=merge-duplicates,":"")+(options.returning===false?"return=minimal":"return=representation")}});}
 async patch(table,params,body){return this.http("/rest/v1/"+table+"?"+new URLSearchParams(params),{method:"PATCH",body,headers:{Prefer:"return=representation"}});}
 async delete(table,params){return this.http("/rest/v1/"+table+"?"+new URLSearchParams(params),{method:"DELETE"});}
 async rpc(name,p={}){return this.http("/rest/v1/rpc/"+name,{method:"POST",body:p});}
 async upload(file,prefix,bucket="relay-media"){
  const mime=cleanMime(file.type),ext=MIME_EXT[mime];
  if(!ext)throw new Error("That file type isn't supported.");
  if(file.size>20*1024*1024)throw new Error("Attachments must be 20 MB or smaller.");
  const path=prefix+"/"+crypto.randomUUID()+"."+ext;
  await this.http("/storage/v1/object/"+bucket+"/"+storagePath(path),{method:"POST",body:file,binary:true,headers:{"Content-Type":mime,"x-upsert":"false"}});
  return {path,kind:mime.split("/")[0],mime};
 }
 async mediaUrl(path,bucket="relay-media"){
  const key=bucket+"/"+path;
  if(this.media.has(key))return this.media.get(key);
  const session=this.session;
  const promise=this.http("/storage/v1/object/authenticated/"+bucket+"/"+storagePath(path),{binary:true}).then(blob=>{if(!this.session||this.session.user?.id!==session?.user?.id)throw new Error("Session changed");const u=URL.createObjectURL(blob);this.media.set(key,u);return u;}).catch(e=>{this.media.delete(key);throw e;});
  this.media.set(key,promise);return promise;
 }
}
const exports={Api,escapeHtml,validName,validUUID,emailFor,normalizeAvatar,avatarDefaults,AV_OPTIONS,cleanMime,storagePath,wait,latestReceiptMessageId};
if(typeof module!=="undefined"&&module.exports)module.exports=exports;
else global.RelayCore=exports;
})(typeof window!=="undefined"?window:globalThis);
