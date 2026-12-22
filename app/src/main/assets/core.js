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
const MIME_EXT={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/quicktime":"mov","video/webm":"webm","audio/webm":"webm","audio/mp4":"m4a","audio/mpeg":"mp3","audio/ogg":"ogg","audio/wav":"wav"};
const cleanMime=type=>String(type||"").split(";")[0].toLowerCase();
function fileMime(file){const type=cleanMime(file?.type);if(type==="video/x-m4v")return "video/mp4";if(type==="application/quicktime")return "video/quicktime";if(!type||type==="application/octet-stream"){const ext=String(file?.name||"").split(".").pop().toLowerCase();return ({mov:"video/quicktime",mp4:"video/mp4",m4v:"video/mp4",webm:"video/webm",jpeg:"image/jpeg",jpg:"image/jpeg",png:"image/png",webp:"image/webp"})[ext]||type;}return type;}
const storagePath=p=>p.split("/").map(encodeURIComponent).join("/");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// Messages are supplied oldest-first. A Flick has its own Opened/Delivered status.
const latestReceiptMessageId=(messages,userId)=>{for(let i=messages.length-1;i>=0;i--){const m=messages[i];if(m.sender_id===userId&&!m.flick)return m.id;}return null;};
// Center the camera crop to match the visible portrait view, without stretching or rotating an upright stream.
function coverCrop(w,h,dw,dh,zoom=1){
 if(![w,h,dw,dh].every(n=>Number.isFinite(n)&&n>0))throw new Error("Camera frame is unavailable.");
 const ratio=dw/dh,z=Number.isFinite(zoom)?Math.max(1,Math.min(4,zoom)):1,sw=Math.min(w,h*ratio)/z,sh=Math.min(h,w/ratio)/z;
 return {x:(w-sw)/2,y:(h-sh)/2,w:sw,h:sh};
}
class Api {
 constructor(config,transport=global.fetch.bind(global)){
  this.url=config.url.replace(/\/$/,"");this.key=config.publishableKey;this.transport=transport;this.session=null;this.refreshing=null;this.media=new Map();this.sessionEpoch=0;
 }
 readPersisted(){
  try{let raw;if(global.RelayNative){raw=global.RelayNative.loadSession();}else{try{raw=global.localStorage?.getItem("relay-session");}catch{}if(!raw)raw=global.sessionStorage?.getItem("relay-session");}const n=raw?JSON.parse(raw):null;return n?.access_token&&n?.refresh_token&&validUUID(n.user?.id)?n:null;}catch{return null;}
 }
 persist(){
  try{const data=JSON.stringify(this.session);if(global.RelayNative){if(!global.RelayNative.saveSession(data))console.warn("Session could not be saved");}else{try{global.localStorage.setItem("relay-session",data);global.sessionStorage?.removeItem("relay-session");}catch{global.sessionStorage?.setItem("relay-session",data);}}}catch{}
 }
 restore(){const n=this.readPersisted();if(n){this.session=n;if(!global.RelayNative)this.persist();}return this.session;}
 clear(){this.sessionEpoch++;this.session=null;try{global.RelayNative?.clearSession();global.localStorage?.removeItem("relay-session");global.sessionStorage?.removeItem("relay-session");}catch{}this.clearMedia();}
 clearMedia(){for(const x of this.media.values())if(typeof x==="string")URL.revokeObjectURL(x);this.media.clear();}
 async http(path,{method="GET",body,headers={},auth=true,binary=false,retry=true,keepalive=false}={}){
  const epoch=this.sessionEpoch;
  if(auth&&!this.session)throw Object.assign(new Error("Sign in again."),{status:401,code:"session_missing"});
  if(auth&&this.session&&path!=="/auth/v1/token?grant_type=refresh_token"&&this.session.expires_at&&this.session.expires_at*1000<Date.now()+30000)await this.refresh();
  if(auth&&(!this.session||epoch!==this.sessionEpoch))throw new Error("Session changed.");
  const sentToken=this.session?.access_token;
  const h={apikey:this.key,...headers};
  if(auth&&this.session)h.Authorization="Bearer "+this.session.access_token;
  if(body!==undefined&&!binary){h["Content-Type"]="application/json";body=JSON.stringify(body);}
  let res;
  const controller=!binary&&typeof AbortController!=="undefined"?new AbortController():null;
  const timeout=controller?setTimeout(()=>controller.abort(),15000):null;
  try{res=await this.transport(this.url+path,{method,headers:h,body,cache:"no-store",keepalive,...(controller?{signal:controller.signal}:{})});}catch(e){throw new Error("Can't connect to Relay. Check your connection.");}finally{clearTimeout(timeout);}
  if(auth&&(!this.session||epoch!==this.sessionEpoch))throw new Error("Session changed.");
  if(res.status===401&&auth&&this.session&&retry){if(this.session.access_token===sentToken)await this.refresh();if(!this.session||epoch!==this.sessionEpoch)throw new Error("Session changed.");return this.http(path,{method,body:binary?body:body===undefined?undefined:JSON.parse(body),headers,auth,binary,retry:false,keepalive});}
  if(!res.ok){let err;try{err=await res.json();}catch{}const e=new Error(err?.error_description||err?.message||err?.error||"Request failed ("+res.status+")");e.status=res.status;e.code=err?.error_code||err?.code||err?.error;throw e;}
  if(binary&&method==="GET")return res.blob();
  if(res.status===204)return null;
  const txt=await res.text();if(auth&&(!this.session||epoch!==this.sessionEpoch))throw new Error("Session changed.");if(!txt)return null;try{return JSON.parse(txt);}catch{return txt;}
 }
 async login(username,password){
  if(!validName(username))throw new Error("Use your Relay username.");
  const s=await this.http("/auth/v1/token?grant_type=password",{method:"POST",auth:false,body:{email:emailFor(username),password}});
  if(!s?.access_token||!s?.user?.id)throw new Error("Login failed.");
  this.sessionEpoch++;this.session={...s,expires_at:s.expires_at||Math.floor(Date.now()/1000)+s.expires_in};this.persist();return this.session;
 }
 async register(fields){await this.http("/functions/v1/register",{method:"POST",auth:false,body:fields});return this.login(fields.username,fields.password);}
 async refresh(){
  if(this.refreshing)return this.refreshing;
  if(!this.session?.refresh_token)throw new Error("Sign in again.");
  const oldId=this.session.user.id,oldToken=this.session.access_token,epoch=this.sessionEpoch;
  const same=()=>this.sessionEpoch===epoch&&this.session?.user?.id===oldId;
  const invalid=e=>[400,401,403].includes(e.status)&&(/^(refresh_token_not_found|refresh_token_already_used|session_not_found|session_expired|invalid_grant|user_banned|user_not_found)$/.test(e.code||"")||/invalid refresh token|refresh token not found|refresh token already used/i.test(e.message));
  const adopt=()=>{if(!same())return null;const n=this.readPersisted();if(n?.user?.id===oldId&&n.access_token!==oldToken){this.session=n;return n;}return null;};
  const run=async()=>{
   if(!same())throw new Error("Session changed");
   const newer=adopt();if(newer?.expires_at*1000>Date.now()+30000)return newer;
   if(global.RelayNative?.refreshSession){
    const result=await new Promise((resolve,reject)=>{const id=global.crypto.randomUUID(),map=global.__relayRefreshCallbacks||(global.__relayRefreshCallbacks=new Map());global.RelayRefreshResult=(key,status)=>{const cb=map.get(key);if(cb){map.delete(key);cb(status);}};const timer=setTimeout(()=>{map.delete(id);reject(new Error("Relay connection timed out. Retry."));},30000);map.set(id,status=>{clearTimeout(timer);resolve(status);});global.RelayNative.refreshSession(id,this.session.access_token);});
    if(!same())throw new Error("Session changed");
    if(result==="ok"){const n=this.readPersisted();if(n?.user?.id===oldId){this.session=n;return n;}}
    if(result==="invalid"){const n=adopt();if(n)return n;this.clear();throw new Error("Sign in again.");}
    throw new Error("Could not refresh Relay. Retry when connected.");
   }
   const token=this.session.refresh_token;
   try{const n=await this.http("/auth/v1/token?grant_type=refresh_token",{method:"POST",auth:false,body:{refresh_token:token},retry:false});
    if(!n?.access_token||!n?.refresh_token||n.user?.id!==oldId||!same())throw new Error("Session changed");
    this.session={...n,expires_at:n.expires_at||Math.floor(Date.now()/1000)+n.expires_in};this.persist();return this.session;
   }catch(e){if(same()){const n=adopt();if(n)return n;if(invalid(e))this.clear();}throw e;}
  };
  this.refreshing=(async()=>{try{return await (!global.RelayNative&&global.navigator?.locks?global.navigator.locks.request("relay-auth-refresh",run):run());}finally{this.refreshing=null;}})();return this.refreshing;
 }
 async oauthUrl(provider,redirect){
  const bytes=new Uint8Array(32);global.crypto.getRandomValues(bytes);
  const b64=u=>{let t="";for(const b of new Uint8Array(u))t+=String.fromCharCode(b);return global.btoa(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");};
  const verifier=b64(bytes),challenge=b64(await global.crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier)));
  try{global.localStorage.setItem("relay-pkce",verifier);}catch{throw new Error("Couldn't start sign-in on this device.");}
  return this.url+"/auth/v1/authorize?provider="+encodeURIComponent(provider)+"&redirect_to="+encodeURIComponent(redirect)+"&code_challenge="+challenge+"&code_challenge_method=s256";
 }
 async exchangeCode(code){
  let verifier="";try{verifier=global.localStorage.getItem("relay-pkce")||"";global.localStorage.removeItem("relay-pkce");}catch{}
  if(!verifier)throw new Error("That sign-in expired. Tap Continue with Google again.");
  const s=await this.http("/auth/v1/token?grant_type=pkce",{method:"POST",auth:false,body:{auth_code:code,code_verifier:verifier}});
  if(!s?.access_token||!s?.user?.id)throw new Error("Google sign-in failed.");
  this.sessionEpoch++;this.session={...s,expires_at:s.expires_at||Math.floor(Date.now()/1000)+s.expires_in};this.persist();return this.session;
 }
 account(body){return this.http("/functions/v1/account",{method:"POST",body});}
 async logout(){try{if(this.session)await this.http("/auth/v1/logout",{method:"POST"});}finally{this.clear();}}
 async user(){return this.http("/auth/v1/user");}
 async get(table,params={}){return this.http("/rest/v1/"+table+"?"+new URLSearchParams(params));}
 async insert(table,body,options={}){return this.http("/rest/v1/"+table+(options.conflict?"?on_conflict="+encodeURIComponent(options.conflict):""),{method:"POST",body,headers:{Prefer:(options.upsert?"resolution=merge-duplicates,":"")+(options.returning===false?"return=minimal":"return=representation")}});}
 async patch(table,params,body){return this.http("/rest/v1/"+table+"?"+new URLSearchParams(params),{method:"PATCH",body,headers:{Prefer:"return=representation"}});}
 async delete(table,params){return this.http("/rest/v1/"+table+"?"+new URLSearchParams(params),{method:"DELETE"});}
 async rpc(name,p={}){return this.http("/rest/v1/rpc/"+name,{method:"POST",body:p});}
 async upload(file,prefix,bucket="relay-media"){
  const mime=fileMime(file),ext=MIME_EXT[mime];
  if(!ext)throw new Error("That file type isn't supported.");
  const video=mime.startsWith("video/");if(file.size>(video?50000000:20*1024*1024))throw new Error(video?"Videos must be 50 MB or smaller. Trim or compress your video and try again.":"Attachments must be 20 MB or smaller.");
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
const exports={Api,escapeHtml,validName,validUUID,emailFor,normalizeAvatar,avatarDefaults,AV_OPTIONS,cleanMime,fileMime,storagePath,wait,latestReceiptMessageId,coverCrop};
if(typeof module!=="undefined"&&module.exports)module.exports=exports;
else global.RelayCore=exports;
})(typeof window!=="undefined"?window:globalThis);

/* RELAY GENERATED TEXT CRYPTO BUNDLE */
var RelayTextCrypto = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require2() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // (disabled):crypto
  var require_crypto = __commonJS({
    "(disabled):crypto"() {
    }
  });

  // text-crypto.mjs
  var text_crypto_exports = {};
  __export(text_crypto_exports, {
    assessDirectory: () => assessDirectory,
    getLocal: () => getLocal,
    localDevice: () => localDevice,
    makeDevice: () => makeDevice,
    openText: () => openText,
    sealText: () => sealText,
    setLocal: () => setLocal
  });

  // node_modules/@hpke/common/esm/src/errors.js
  var HpkeError = class extends Error {
    constructor(e) {
      let message;
      if (e instanceof Error) {
        message = e.message;
      } else if (typeof e === "string") {
        message = e;
      } else {
        message = "";
      }
      super(message);
      this.name = this.constructor.name;
    }
  };
  var InvalidParamError = class extends HpkeError {
  };
  var SerializeError = class extends HpkeError {
  };
  var DeserializeError = class extends HpkeError {
  };
  var EncapError = class extends HpkeError {
  };
  var DecapError = class extends HpkeError {
  };
  var ExportError = class extends HpkeError {
  };
  var SealError = class extends HpkeError {
  };
  var OpenError = class extends HpkeError {
  };
  var MessageLimitReachedError = class extends HpkeError {
  };
  var DeriveKeyPairError = class extends HpkeError {
  };
  var NotSupportedError = class extends HpkeError {
  };

  // node_modules/@hpke/common/esm/_dnt.shims.js
  var dntGlobals = {};
  var dntGlobalThis = createMergeProxy(globalThis, dntGlobals);
  function createMergeProxy(baseObj, extObj) {
    return new Proxy(baseObj, {
      get(_target, prop, _receiver) {
        if (prop in extObj) {
          return extObj[prop];
        } else {
          return baseObj[prop];
        }
      },
      set(_target, prop, value) {
        if (prop in extObj) {
          delete extObj[prop];
        }
        baseObj[prop] = value;
        return true;
      },
      deleteProperty(_target, prop) {
        let success = false;
        if (prop in extObj) {
          delete extObj[prop];
          success = true;
        }
        if (prop in baseObj) {
          delete baseObj[prop];
          success = true;
        }
        return success;
      },
      ownKeys(_target) {
        const baseKeys = Reflect.ownKeys(baseObj);
        const extKeys = Reflect.ownKeys(extObj);
        const extKeysSet = new Set(extKeys);
        return [...baseKeys.filter((k) => !extKeysSet.has(k)), ...extKeys];
      },
      defineProperty(_target, prop, desc) {
        if (prop in extObj) {
          delete extObj[prop];
        }
        Reflect.defineProperty(baseObj, prop, desc);
        return true;
      },
      getOwnPropertyDescriptor(_target, prop) {
        if (prop in extObj) {
          return Reflect.getOwnPropertyDescriptor(extObj, prop);
        } else {
          return Reflect.getOwnPropertyDescriptor(baseObj, prop);
        }
      },
      has(_target, prop) {
        return prop in extObj || prop in baseObj;
      }
    });
  }

  // node_modules/@hpke/common/esm/src/algorithm.js
  async function loadSubtleCrypto() {
    if (dntGlobalThis !== void 0 && globalThis.crypto !== void 0) {
      return globalThis.crypto.subtle;
    }
    try {
      const { webcrypto } = await Promise.resolve().then(() => __toESM(require_crypto(), 1));
      return webcrypto.subtle;
    } catch (e) {
      throw new NotSupportedError(e);
    }
  }
  var NativeAlgorithm = class {
    constructor() {
      Object.defineProperty(this, "_api", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
    }
    async _setup() {
      if (this._api !== void 0) {
        return;
      }
      this._api = await loadSubtleCrypto();
    }
  };

  // node_modules/@hpke/common/esm/src/consts.js
  var INPUT_LENGTH_LIMIT = 8192;
  var INFO_LENGTH_LIMIT = 268435456;
  var MINIMUM_PSK_LENGTH = 32;
  var EMPTY = /* @__PURE__ */ new Uint8Array(0);

  // node_modules/@hpke/common/esm/src/interfaces/kemInterface.js
  var SUITE_ID_HEADER_KEM = /* @__PURE__ */ new Uint8Array([
    75,
    69,
    77,
    0,
    0
  ]);

  // node_modules/@hpke/common/esm/src/utils/misc.js
  var isCryptoKeyPair = (x) => typeof x === "object" && x !== null && typeof x.privateKey === "object" && typeof x.publicKey === "object";
  function i2Osp(n, w) {
    if (w <= 0) {
      throw new Error("i2Osp: too small size");
    }
    if (n >= 256 ** w) {
      throw new Error("i2Osp: too large integer");
    }
    const ret = new Uint8Array(w);
    for (let i = 0; i < w && n; i++) {
      ret[w - (i + 1)] = n % 256;
      n = Math.floor(n / 256);
    }
    return ret;
  }
  function concat(...parts) {
    let len = 0;
    for (const p of parts)
      len += p.length;
    const ret = new Uint8Array(len);
    let offset = 0;
    for (const p of parts) {
      ret.set(p, offset);
      offset += p.length;
    }
    return ret;
  }
  function base64UrlToBytes(v) {
    const base64 = v.replace(/-/g, "+").replace(/_/g, "/");
    const byteString = atob(base64);
    const ret = new Uint8Array(byteString.length);
    for (let i = 0; i < byteString.length; i++) {
      ret[i] = byteString.charCodeAt(i);
    }
    return ret;
  }
  function xor(a, b) {
    if (a.byteLength !== b.byteLength) {
      throw new Error("xor: different length inputs");
    }
    const buf = new Uint8Array(a.byteLength);
    for (let i = 0; i < a.byteLength; i++) {
      buf[i] = a[i] ^ b[i];
    }
    return buf;
  }

  // node_modules/@hpke/common/esm/src/kdfs/hkdf.js
  var HPKE_VERSION = /* @__PURE__ */ new Uint8Array([
    72,
    80,
    75,
    69,
    45,
    118,
    49
  ]);
  function toUint8Array(input) {
    return new Uint8Array(toArrayBuffer(input));
  }
  function toArrayBuffer(input) {
    if (input instanceof ArrayBuffer) {
      return input;
    }
    if (ArrayBuffer.isView(input)) {
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength).slice().buffer;
    }
    return new Uint8Array(input).slice().buffer;
  }
  var HkdfNative = class extends NativeAlgorithm {
    /**
     * Uses WebCrypto HMAC for salts of any length when no callback is supplied.
     * Prefer omitting the callback and its JavaScript HMAC/SHA-2 imports to reduce
     * bundle size. Empty salts are normalized to hashSize zero bytes.
     *
     * @param fallbackExtract Optional legacy callback, taking precedence over
     * WebCrypto for nonempty salts whose length differs from hashSize.
     * Empty and hash-sized salts always use WebCrypto.
     */
    constructor(fallbackExtract) {
      super();
      Object.defineProperty(this, "id", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 1
      });
      Object.defineProperty(this, "hashSize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 0
      });
      Object.defineProperty(this, "_suiteId", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: EMPTY
      });
      Object.defineProperty(this, "algHash", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: {
          name: "HMAC",
          hash: "SHA-256",
          length: 256
        }
      });
      Object.defineProperty(this, "_fallbackExtract", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      this._fallbackExtract = fallbackExtract;
    }
    init(suiteId) {
      this._suiteId = suiteId;
    }
    buildLabeledIkm(label, ikm) {
      this._checkInit();
      return concat(HPKE_VERSION, this._suiteId, label, ikm);
    }
    buildLabeledInfo(label, info2, len) {
      this._checkInit();
      return concat(
        // I2OSP(len, 2)
        new Uint8Array([len >> 8, len]),
        HPKE_VERSION,
        this._suiteId,
        label,
        info2
      );
    }
    async extract(salt, ikm) {
      await this._setup();
      const saltBuf = salt.byteLength === 0 ? new ArrayBuffer(this.hashSize) : toArrayBuffer(salt);
      const ikmBuf = toArrayBuffer(ikm);
      if (saltBuf.byteLength !== this.hashSize && this._fallbackExtract !== void 0) {
        return this._fallbackExtract(new Uint8Array(saltBuf), new Uint8Array(ikmBuf)).buffer;
      }
      const key = await this._api.importKey("raw", saltBuf, { name: this.algHash.name, hash: this.algHash.hash }, false, [
        "sign"
      ]);
      return await this._api.sign("HMAC", key, ikmBuf);
    }
    async expand(prk, info2, len) {
      await this._setup();
      if (len > 255 * this.hashSize) {
        throw new Error("Entropy limit reached");
      }
      const prkBuf = toArrayBuffer(prk);
      const key = await this._api.importKey("raw", prkBuf, this.algHash, false, [
        "sign"
      ]);
      const okm = new Uint8Array(len);
      let prev = EMPTY;
      const mid = toUint8Array(info2);
      for (let counter = 1, offset = 0; offset < okm.length; counter++) {
        const input = new Uint8Array(prev.length + mid.length + 1);
        input.set(prev);
        input.set(mid, prev.length);
        input[input.length - 1] = counter;
        prev = new Uint8Array(await this._api.sign("HMAC", key, input));
        const block = prev.subarray(0, Math.min(prev.length, okm.length - offset));
        okm.set(block, offset);
        offset += block.length;
      }
      return okm.buffer;
    }
    async extractAndExpand(salt, ikm, info2, len) {
      await this._setup();
      const ikmBuf = toArrayBuffer(ikm);
      const baseKey = await this._api.importKey("raw", ikmBuf, "HKDF", false, ["deriveBits"]);
      return await this._api.deriveBits({
        name: "HKDF",
        hash: this.algHash.hash,
        salt: toArrayBuffer(salt),
        info: toArrayBuffer(info2)
      }, baseKey, len * 8);
    }
    async labeledExtract(salt, label, ikm) {
      return await this.extract(salt, this.buildLabeledIkm(label, ikm));
    }
    async labeledExpand(prk, label, info2, len) {
      return await this.expand(prk, this.buildLabeledInfo(label, info2, len), len);
    }
    _checkInit() {
      if (this._suiteId === EMPTY) {
        throw new Error("Not initialized. Call init()");
      }
    }
  };
  var HkdfSha256Native = class extends HkdfNative {
    constructor() {
      super(...arguments);
      Object.defineProperty(this, "id", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 1
      });
      Object.defineProperty(this, "hashSize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 32
      });
      Object.defineProperty(this, "algHash", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: {
          name: "HMAC",
          hash: "SHA-256",
          length: 256
        }
      });
    }
  };

  // node_modules/@hpke/common/esm/src/kems/dhkem.js
  var LABEL_EAE_PRK = /* @__PURE__ */ new Uint8Array([
    101,
    97,
    101,
    95,
    112,
    114,
    107
  ]);
  var LABEL_SHARED_SECRET = /* @__PURE__ */ new Uint8Array([
    115,
    104,
    97,
    114,
    101,
    100,
    95,
    115,
    101,
    99,
    114,
    101,
    116
  ]);
  var Dhkem = class {
    constructor(id, prim, kdf) {
      Object.defineProperty(this, "id", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "secretSize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 0
      });
      Object.defineProperty(this, "encSize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 0
      });
      Object.defineProperty(this, "publicKeySize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 0
      });
      Object.defineProperty(this, "privateKeySize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 0
      });
      Object.defineProperty(this, "_prim", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_kdf", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      this.id = id;
      this._prim = prim;
      this._kdf = kdf;
      const suiteId = new Uint8Array(SUITE_ID_HEADER_KEM);
      suiteId.set(i2Osp(this.id, 2), 3);
      this._kdf.init(suiteId);
    }
    async serializePublicKey(key) {
      return await this._prim.serializePublicKey(key);
    }
    async deserializePublicKey(key) {
      return await this._prim.deserializePublicKey(toArrayBuffer(key));
    }
    async serializePrivateKey(key) {
      return await this._prim.serializePrivateKey(key);
    }
    async deserializePrivateKey(key) {
      return await this._prim.deserializePrivateKey(toArrayBuffer(key));
    }
    async importKey(format, key, isPublic = true) {
      return await this._prim.importKey(format, key, isPublic);
    }
    async generateKeyPair() {
      return await this._prim.generateKeyPair();
    }
    async deriveKeyPair(ikm) {
      const rawIkm = toArrayBuffer(ikm);
      if (rawIkm.byteLength > INPUT_LENGTH_LIMIT) {
        throw new InvalidParamError("Too long ikm");
      }
      return await this._prim.deriveKeyPair(rawIkm);
    }
    async encap(params) {
      let ke;
      if (params.ekm === void 0) {
        ke = await this.generateKeyPair();
      } else if (isCryptoKeyPair(params.ekm)) {
        ke = params.ekm;
      } else {
        ke = await this.deriveKeyPair(params.ekm);
      }
      const enc = await this._prim.serializePublicKey(ke.publicKey);
      const pkrm = await this._prim.serializePublicKey(params.recipientPublicKey);
      let dh = EMPTY;
      let dh1 = EMPTY;
      let dh2 = EMPTY;
      try {
        dh1 = new Uint8Array(await this._prim.dh(ke.privateKey, params.recipientPublicKey));
        dh = dh1;
        let pksm = EMPTY;
        if (params.senderKey !== void 0) {
          const sks = isCryptoKeyPair(params.senderKey) ? params.senderKey.privateKey : params.senderKey;
          dh2 = new Uint8Array(await this._prim.dh(sks, params.recipientPublicKey));
          dh = concat(dh1, dh2);
          dh1.fill(0);
          dh2.fill(0);
          const pks = isCryptoKeyPair(params.senderKey) ? params.senderKey.publicKey : await this._prim.derivePublicKey(params.senderKey);
          pksm = new Uint8Array(await this._prim.serializePublicKey(pks));
        }
        const kemContext = concat(new Uint8Array(enc), new Uint8Array(pkrm), pksm);
        const sharedSecret = await this._generateSharedSecret(dh, kemContext);
        return {
          enc,
          sharedSecret
        };
      } catch (e) {
        throw new EncapError(e);
      } finally {
        dh.fill(0);
        dh1.fill(0);
        dh2.fill(0);
      }
    }
    async decap(params) {
      const enc = toArrayBuffer(params.enc);
      const pke = await this._prim.deserializePublicKey(enc);
      const skr = isCryptoKeyPair(params.recipientKey) ? params.recipientKey.privateKey : params.recipientKey;
      const pkr = isCryptoKeyPair(params.recipientKey) ? params.recipientKey.publicKey : await this._prim.derivePublicKey(params.recipientKey);
      const pkrm = await this._prim.serializePublicKey(pkr);
      let dh = EMPTY;
      let dh1 = EMPTY;
      let dh2 = EMPTY;
      try {
        dh1 = new Uint8Array(await this._prim.dh(skr, pke));
        dh = dh1;
        let pksm = EMPTY;
        if (params.senderPublicKey !== void 0) {
          dh2 = new Uint8Array(await this._prim.dh(skr, params.senderPublicKey));
          dh = concat(dh1, dh2);
          dh1.fill(0);
          dh2.fill(0);
          pksm = new Uint8Array(await this._prim.serializePublicKey(params.senderPublicKey));
        }
        const kemContext = concat(new Uint8Array(enc), new Uint8Array(pkrm), pksm);
        return await this._generateSharedSecret(dh, kemContext);
      } catch (e) {
        throw new DecapError(e);
      } finally {
        dh.fill(0);
        dh1.fill(0);
        dh2.fill(0);
      }
    }
    async _generateSharedSecret(dh, kemContext) {
      const labeledIkm = this._kdf.buildLabeledIkm(LABEL_EAE_PRK, dh);
      try {
        const labeledInfo = this._kdf.buildLabeledInfo(LABEL_SHARED_SECRET, kemContext, this.secretSize);
        return await this._kdf.extractAndExpand(EMPTY, labeledIkm, labeledInfo, this.secretSize);
      } finally {
        labeledIkm.fill(0);
      }
    }
  };

  // node_modules/@hpke/common/esm/src/interfaces/dhkemPrimitives.js
  var KEM_USAGES = ["deriveBits"];
  var LABEL_DKP_PRK = /* @__PURE__ */ new Uint8Array([
    100,
    107,
    112,
    95,
    112,
    114,
    107
  ]);

  // node_modules/@hpke/common/esm/src/kems/dhkemPrimitives/ecDhkemPrimitives.js
  var LABEL_CANDIDATE = /* @__PURE__ */ new Uint8Array([
    99,
    97,
    110,
    100,
    105,
    100,
    97,
    116,
    101
  ]);
  var EC_P_256 = {
    namedCurve: "P-256",
    size: 32,
    bitmask: 255,
    // deno-fmt-ignore
    pkcs8AlgId: /* @__PURE__ */ new Uint8Array([
      48,
      65,
      2,
      1,
      0,
      48,
      19,
      6,
      7,
      42,
      134,
      72,
      206,
      61,
      2,
      1,
      6,
      8,
      42,
      134,
      72,
      206,
      61,
      3,
      1,
      7,
      4,
      39,
      48,
      37,
      2,
      1,
      1,
      4,
      32
    ]),
    n: 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n
  };
  function bigIntToBytes(v, len) {
    const out = new Uint8Array(len);
    let n = v;
    for (let i = len - 1; i >= 0; i--) {
      out[i] = Number(n & 0xffn);
      n >>= 8n;
    }
    if (n !== 0n) {
      throw new Error("Invalid coordinate length");
    }
    return out;
  }
  function lessThan(a, b) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        return a[i] < b[i];
      }
    }
    return false;
  }
  function isZero(a) {
    let acc = 0;
    for (let i = 0; i < a.length; i++) {
      acc |= a[i];
    }
    return acc === 0;
  }
  var EcDhkemPrimitives = class extends NativeAlgorithm {
    /**
     * @param curve The curve parameters ({@link EC_P_256}, {@link EC_P_384} or {@link EC_P_521}).
     * @param hkdf The KDF used for DeriveKeyPair.
     */
    constructor(curve, hkdf) {
      super();
      Object.defineProperty(this, "_hkdf", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_curve", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_alg", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_nPk", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_nSk", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      this._hkdf = hkdf;
      this._curve = curve;
      this._alg = { name: "ECDH", namedCurve: curve.namedCurve };
      this._nPk = 1 + curve.size * 2;
      this._nSk = curve.size;
    }
    async serializePublicKey(key) {
      await this._setup();
      try {
        return await this._api.exportKey("raw", key);
      } catch (e) {
        throw new SerializeError(e);
      }
    }
    async deserializePublicKey(key) {
      await this._setup();
      try {
        return await this._importRawKey(toArrayBuffer(key), true);
      } catch (e) {
        throw new DeserializeError(e);
      }
    }
    async serializePrivateKey(key) {
      await this._setup();
      try {
        const jwk = await this._api.exportKey("jwk", key);
        if (!("d" in jwk)) {
          throw new Error("Not private key");
        }
        return base64UrlToBytes(jwk["d"]).buffer;
      } catch (e) {
        throw new SerializeError(e);
      }
    }
    async deserializePrivateKey(key) {
      await this._setup();
      try {
        return await this._importRawKey(toArrayBuffer(key), false);
      } catch (e) {
        throw new DeserializeError(e);
      }
    }
    async importKey(format, key, isPublic) {
      await this._setup();
      try {
        if (format === "raw") {
          return await this._importRawKey(key, isPublic);
        }
        if (key instanceof ArrayBuffer) {
          throw new Error("Invalid jwk key format");
        }
        return await this._importJWK(key, isPublic);
      } catch (e) {
        throw new DeserializeError(e);
      }
    }
    async generateKeyPair() {
      await this._setup();
      try {
        return await this._api.generateKey(this._alg, true, KEM_USAGES);
      } catch (e) {
        throw new NotSupportedError(e);
      }
    }
    async deriveKeyPair(ikm) {
      await this._setup();
      try {
        const rawIkm = toArrayBuffer(ikm);
        const dkpPrk = await this._hkdf.labeledExtract(EMPTY, LABEL_DKP_PRK, new Uint8Array(rawIkm));
        const order = bigIntToBytes(this._curve.n, this._nSk);
        let sk;
        for (let counter = 0; sk === void 0; counter++) {
          if (counter > 255) {
            throw new Error("Faild to derive a key pair");
          }
          const bytes = new Uint8Array(await this._hkdf.labeledExpand(dkpPrk, LABEL_CANDIDATE, i2Osp(counter, 1), this._nSk));
          bytes[0] = bytes[0] & this._curve.bitmask;
          if (!isZero(bytes) && lessThan(bytes, order)) {
            sk = await this._deserializePkcs8Key(bytes);
          }
          bytes.fill(0);
        }
        return {
          privateKey: sk,
          publicKey: await this.derivePublicKey(sk)
        };
      } catch (e) {
        throw new DeriveKeyPairError(e);
      }
    }
    async derivePublicKey(key) {
      await this._setup();
      const api = this._api;
      try {
        let jwk;
        try {
          jwk = await api.exportKey("jwk", key);
        } catch {
          jwk = await api.exportKey("jwk", await api.importKey("pkcs8", await api.exportKey("pkcs8", key), this._alg, true, KEM_USAGES));
        }
        delete jwk["d"];
        delete jwk["key_ops"];
        return await api.importKey("jwk", jwk, this._alg, true, []);
      } catch (e) {
        throw new DeserializeError(e);
      }
    }
    async dh(sk, pk) {
      try {
        await this._setup();
        const bits = await this._api.deriveBits({
          name: "ECDH",
          public: pk
        }, sk, this._nSk * 8);
        return bits;
      } catch (e) {
        throw new SerializeError(e);
      }
    }
    async _importRawKey(key, isPublic) {
      if (isPublic && key.byteLength !== this._nPk) {
        throw new Error("Invalid public key for the ciphersuite");
      }
      if (!isPublic && key.byteLength !== this._nSk) {
        throw new Error("Invalid private key for the ciphersuite");
      }
      if (isPublic) {
        return await this._api.importKey("raw", key, this._alg, true, []);
      }
      return await this._deserializePkcs8Key(new Uint8Array(key));
    }
    async _importJWK(key, isPublic) {
      if (typeof key.crv === "undefined" || key.crv !== this._alg.namedCurve) {
        throw new Error(`Invalid crv: ${key.crv}`);
      }
      if (isPublic) {
        if (typeof key.d !== "undefined") {
          throw new Error("Invalid key: `d` should not be set");
        }
        return await this._api.importKey("jwk", key, this._alg, true, []);
      }
      if (typeof key.d === "undefined") {
        throw new Error("Invalid key: `d` not found");
      }
      return await this._api.importKey("jwk", key, this._alg, true, KEM_USAGES);
    }
    async _deserializePkcs8Key(k) {
      const algId = this._curve.pkcs8AlgId;
      const pkcs8Key = new Uint8Array(algId.length + k.length);
      pkcs8Key.set(algId, 0);
      pkcs8Key.set(k, algId.length);
      try {
        return await this._api.importKey("pkcs8", pkcs8Key, this._alg, true, KEM_USAGES);
      } finally {
        pkcs8Key.fill(0);
      }
    }
  };

  // node_modules/@hpke/common/esm/src/interfaces/aeadEncryptionContext.js
  var AEAD_USAGES = ["encrypt", "decrypt"];

  // node_modules/@hpke/core/esm/src/aeads/aesGcm.js
  var AesGcmContext = class extends NativeAlgorithm {
    constructor(key) {
      super();
      Object.defineProperty(this, "_rawKey", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_key", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      this._rawKey = toArrayBuffer(key);
    }
    async seal(iv, data, aad) {
      await this._setupKey();
      const alg = {
        name: "AES-GCM",
        iv: toArrayBuffer(iv),
        additionalData: toArrayBuffer(aad)
      };
      const ct = await this._api.encrypt(alg, this._key, toArrayBuffer(data));
      return ct;
    }
    async open(iv, data, aad) {
      await this._setupKey();
      const alg = {
        name: "AES-GCM",
        iv: toArrayBuffer(iv),
        additionalData: toArrayBuffer(aad)
      };
      const pt = await this._api.decrypt(alg, this._key, toArrayBuffer(data));
      return pt;
    }
    async _setupKey() {
      if (this._key !== void 0) {
        return;
      }
      await this._setup();
      const key = await this._importKey(this._rawKey);
      new Uint8Array(this._rawKey).fill(0);
      this._key = key;
      return;
    }
    async _importKey(key) {
      return await this._api.importKey("raw", key, { name: "AES-GCM" }, true, AEAD_USAGES);
    }
  };
  var Aes128Gcm = class {
    constructor() {
      Object.defineProperty(this, "id", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 1
      });
      Object.defineProperty(this, "keySize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 16
      });
      Object.defineProperty(this, "nonceSize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 12
      });
      Object.defineProperty(this, "tagSize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 16
      });
    }
    createEncryptionContext(key) {
      return new AesGcmContext(key);
    }
  };

  // node_modules/@hpke/core/esm/src/exporterContext.js
  var LABEL_SEC = new Uint8Array([115, 101, 99]);
  var ExporterContextImpl = class {
    constructor(kdf, exporterSecret) {
      Object.defineProperty(this, "exporterSecret", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_kdf", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      this._kdf = kdf;
      this.exporterSecret = exporterSecret;
    }
    seal(_data, _aad) {
      return Promise.reject(new NotSupportedError("Not supported"));
    }
    open(_data, _aad) {
      return Promise.reject(new NotSupportedError("Not supported"));
    }
    async export(exporterContext, len) {
      const rawExporterContext = toArrayBuffer(exporterContext);
      if (rawExporterContext.byteLength > INPUT_LENGTH_LIMIT) {
        throw new InvalidParamError("Too long exporter context");
      }
      try {
        return await this._kdf.labeledExpand(this.exporterSecret, LABEL_SEC, new Uint8Array(rawExporterContext), len);
      } catch (e) {
        throw new ExportError(e);
      }
    }
  };
  var RecipientExporterContextImpl = class extends ExporterContextImpl {
  };
  var SenderExporterContextImpl = class extends ExporterContextImpl {
    constructor(kdf, exporterSecret, enc) {
      super(kdf, exporterSecret);
      Object.defineProperty(this, "enc", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      this.enc = enc;
    }
  };

  // node_modules/@hpke/core/esm/src/encryptionContext.js
  var EncryptionContextImpl = class extends ExporterContextImpl {
    constructor(kdf, params) {
      super(kdf, params.exporterSecret);
      Object.defineProperty(this, "_ctx", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      this._ctx = {
        key: params.aead.createEncryptionContext(params.key),
        baseNonce: params.baseNonce,
        seq: params.seq
      };
    }
    computeNonce(k) {
      const seqBytes = i2Osp(k.seq, k.baseNonce.byteLength);
      return xor(k.baseNonce, seqBytes).buffer;
    }
    incrementSeq(k) {
      if (k.seq > Number.MAX_SAFE_INTEGER) {
        throw new MessageLimitReachedError("Message limit reached");
      }
      k.seq += 1;
      return;
    }
  };

  // node_modules/@hpke/core/esm/src/mutex.js
  var __classPrivateFieldGet = function(receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
  };
  var __classPrivateFieldSet = function(receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
  };
  var _Mutex_locked;
  var Mutex = class {
    constructor() {
      _Mutex_locked.set(this, Promise.resolve());
    }
    async lock() {
      let releaseLock;
      const nextLock = new Promise((resolve) => {
        releaseLock = resolve;
      });
      const previousLock = __classPrivateFieldGet(this, _Mutex_locked, "f");
      __classPrivateFieldSet(this, _Mutex_locked, nextLock, "f");
      await previousLock;
      return releaseLock;
    }
  };
  _Mutex_locked = /* @__PURE__ */ new WeakMap();

  // node_modules/@hpke/core/esm/src/recipientContext.js
  var __classPrivateFieldGet2 = function(receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
  };
  var __classPrivateFieldSet2 = function(receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
  };
  var _RecipientContextImpl_mutex;
  var RecipientContextImpl = class extends EncryptionContextImpl {
    constructor() {
      super(...arguments);
      _RecipientContextImpl_mutex.set(this, void 0);
    }
    async open(data, aad = EMPTY.buffer) {
      __classPrivateFieldSet2(this, _RecipientContextImpl_mutex, __classPrivateFieldGet2(this, _RecipientContextImpl_mutex, "f") ?? new Mutex(), "f");
      const release = await __classPrivateFieldGet2(this, _RecipientContextImpl_mutex, "f").lock();
      let pt;
      try {
        pt = await this._ctx.key.open(this.computeNonce(this._ctx), toArrayBuffer(data), toArrayBuffer(aad));
      } catch (e) {
        throw new OpenError(e);
      } finally {
        release();
      }
      this.incrementSeq(this._ctx);
      return pt;
    }
  };
  _RecipientContextImpl_mutex = /* @__PURE__ */ new WeakMap();

  // node_modules/@hpke/core/esm/src/senderContext.js
  var __classPrivateFieldGet3 = function(receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
  };
  var __classPrivateFieldSet3 = function(receiver, state, value, kind, f) {
    if (kind === "m") throw new TypeError("Private method is not writable");
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a setter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot write private member to an object whose class did not declare it");
    return kind === "a" ? f.call(receiver, value) : f ? f.value = value : state.set(receiver, value), value;
  };
  var _SenderContextImpl_mutex;
  var SenderContextImpl = class extends EncryptionContextImpl {
    constructor(kdf, params, enc) {
      super(kdf, params);
      Object.defineProperty(this, "enc", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      _SenderContextImpl_mutex.set(this, void 0);
      this.enc = enc;
    }
    async seal(data, aad = EMPTY.buffer) {
      __classPrivateFieldSet3(this, _SenderContextImpl_mutex, __classPrivateFieldGet3(this, _SenderContextImpl_mutex, "f") ?? new Mutex(), "f");
      const release = await __classPrivateFieldGet3(this, _SenderContextImpl_mutex, "f").lock();
      let ct;
      try {
        ct = await this._ctx.key.seal(this.computeNonce(this._ctx), toArrayBuffer(data), toArrayBuffer(aad));
      } catch (e) {
        throw new SealError(e);
      } finally {
        release();
      }
      this.incrementSeq(this._ctx);
      return ct;
    }
  };
  _SenderContextImpl_mutex = /* @__PURE__ */ new WeakMap();

  // node_modules/@hpke/core/esm/src/utils.js
  function checkAuthSupport(kem) {
    if ("auth" in kem && kem.auth === false) {
      throw new NotSupportedError("Auth and AuthPSK modes are not supported by this KEM");
    }
  }

  // node_modules/@hpke/core/esm/src/cipherSuiteNative.js
  var LABEL_BASE_NONCE = new Uint8Array([
    98,
    97,
    115,
    101,
    95,
    110,
    111,
    110,
    99,
    101
  ]);
  var LABEL_EXP = new Uint8Array([101, 120, 112]);
  var LABEL_INFO_HASH = new Uint8Array([
    105,
    110,
    102,
    111,
    95,
    104,
    97,
    115,
    104
  ]);
  var LABEL_KEY = new Uint8Array([107, 101, 121]);
  var LABEL_PSK_ID_HASH = new Uint8Array([
    112,
    115,
    107,
    95,
    105,
    100,
    95,
    104,
    97,
    115,
    104
  ]);
  var LABEL_SECRET = new Uint8Array([115, 101, 99, 114, 101, 116]);
  var SUITE_ID_HEADER_HPKE = new Uint8Array([
    72,
    80,
    75,
    69,
    0,
    0,
    0,
    0,
    0,
    0
  ]);
  var CipherSuiteNative = class extends NativeAlgorithm {
    /**
     * @param params A set of parameters for building a cipher suite.
     *
     * If the error occurred, throws {@link InvalidParamError}.
     *
     * @throws {@link InvalidParamError}
     */
    constructor(params) {
      super();
      Object.defineProperty(this, "_kem", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_kdf", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_aead", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      Object.defineProperty(this, "_suiteId", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: void 0
      });
      if (typeof params.kem === "number") {
        throw new InvalidParamError("KemId cannot be used");
      }
      this._kem = params.kem;
      if (typeof params.kdf === "number") {
        throw new InvalidParamError("KdfId cannot be used");
      }
      this._kdf = params.kdf;
      if (typeof params.aead === "number") {
        throw new InvalidParamError("AeadId cannot be used");
      }
      this._aead = params.aead;
      this._suiteId = new Uint8Array(SUITE_ID_HEADER_HPKE);
      this._suiteId.set(i2Osp(this._kem.id, 2), 4);
      this._suiteId.set(i2Osp(this._kdf.id, 2), 6);
      this._suiteId.set(i2Osp(this._aead.id, 2), 8);
      this._kdf.init(this._suiteId);
    }
    /**
     * Gets the KEM context of the ciphersuite.
     */
    get kem() {
      return this._kem;
    }
    /**
     * Gets the KDF context of the ciphersuite.
     */
    get kdf() {
      return this._kdf;
    }
    /**
     * Gets the AEAD context of the ciphersuite.
     */
    get aead() {
      return this._aead;
    }
    /**
     * Creates an encryption context for a sender.
     *
     * If the error occurred, throws {@link DecapError} | {@link ValidationError}.
     *
     * @param params A set of parameters for the sender encryption context.
     * @returns A sender encryption context.
     * @throws {@link NotSupportedError} if the KEM does not support authentication.
     * @throws {@link EncapError}, {@link ValidationError}
     */
    async createSenderContext(params) {
      if (params.senderKey !== void 0) {
        checkAuthSupport(this._kem);
      }
      this._validateInputLength(params);
      await this._setup();
      const dh = await this._kem.encap(params);
      const mode = (params.psk !== void 0 ? 1 : 0) | (params.senderKey !== void 0 ? 2 : 0);
      return await this._keyScheduleS(mode, dh.sharedSecret, dh.enc, params);
    }
    /**
     * Creates an encryption context for a recipient.
     *
     * If the error occurred, throws {@link DecapError}
     * | {@link DeserializeError} | {@link ValidationError}.
     *
     * @param params A set of parameters for the recipient encryption context.
     * @returns A recipient encryption context.
     * @throws {@link NotSupportedError} if the KEM does not support authentication.
     * @throws {@link DecapError}, {@link DeserializeError}, {@link ValidationError}
     */
    async createRecipientContext(params) {
      if (params.senderPublicKey !== void 0) {
        checkAuthSupport(this._kem);
      }
      this._validateInputLength(params);
      await this._setup();
      const sharedSecret = await this._kem.decap(params);
      const mode = (params.psk !== void 0 ? 1 : 0) | (params.senderPublicKey !== void 0 ? 2 : 0);
      return await this._keyScheduleR(mode, sharedSecret, params);
    }
    /**
     * Encrypts a message to a recipient.
     *
     * If the error occurred, throws `EncapError` | `MessageLimitReachedError` | `SealError` | `ValidationError`.
     *
     * @param params A set of parameters for building a sender encryption context.
     * @param pt A plain text as bytes to be encrypted.
     * @param aad Additional authenticated data as bytes fed by an application.
     * @returns A cipher text and an encapsulated key as bytes.
     * @throws {@link EncapError}, {@link MessageLimitReachedError}, {@link SealError}, {@link ValidationError}
     */
    async seal(params, pt, aad = EMPTY.buffer) {
      const ctx = await this.createSenderContext(params);
      return {
        ct: await ctx.seal(pt, aad),
        enc: ctx.enc
      };
    }
    /**
     * Decrypts a message from a sender.
     *
     * If the error occurred, throws `DecapError` | `DeserializeError` | `OpenError` | `ValidationError`.
     *
     * @param params A set of parameters for building a recipient encryption context.
     * @param ct An encrypted text as bytes to be decrypted.
     * @param aad Additional authenticated data as bytes fed by an application.
     * @returns A decrypted plain text as bytes.
     * @throws {@link DecapError}, {@link DeserializeError}, {@link OpenError}, {@link ValidationError}
     */
    async open(params, ct, aad = EMPTY.buffer) {
      const ctx = await this.createRecipientContext(params);
      return await ctx.open(ct, aad);
    }
    // private verifyPskInputs(mode: Mode, params: KeyScheduleParams) {
    //   const gotPsk = (params.psk !== undefined);
    //   const gotPskId = (params.psk !== undefined && params.psk.id.byteLength > 0);
    //   if (gotPsk !== gotPskId) {
    //     throw new Error('Inconsistent PSK inputs');
    //   }
    //   if (gotPsk && (mode === Mode.Base || mode === Mode.Auth)) {
    //     throw new Error('PSK input provided when not needed');
    //   }
    //   if (!gotPsk && (mode === Mode.Psk || mode === Mode.AuthPsk)) {
    //     throw new Error('Missing required PSK input');
    //   }
    //   return;
    // }
    async _keySchedule(mode, sharedSecret, params) {
      const pskId = params.psk === void 0 ? EMPTY : toUint8Array(params.psk.id);
      const pskIdHash = await this._kdf.labeledExtract(EMPTY, LABEL_PSK_ID_HASH, pskId);
      const info2 = params.info === void 0 ? EMPTY : toUint8Array(params.info);
      const infoHash = await this._kdf.labeledExtract(EMPTY, LABEL_INFO_HASH, info2);
      const keyScheduleContext = concat(new Uint8Array([mode]), new Uint8Array(pskIdHash), new Uint8Array(infoHash));
      const psk = params.psk === void 0 ? EMPTY : toUint8Array(params.psk.key);
      const ikm = this._kdf.buildLabeledIkm(LABEL_SECRET, psk);
      const exporterSecretInfo = this._kdf.buildLabeledInfo(LABEL_EXP, keyScheduleContext, this._kdf.hashSize);
      const exporterSecret = await this._kdf.extractAndExpand(sharedSecret, ikm, exporterSecretInfo, this._kdf.hashSize);
      if (this._aead.id === 65535) {
        return { aead: this._aead, exporterSecret };
      }
      const keyInfo = this._kdf.buildLabeledInfo(LABEL_KEY, keyScheduleContext, this._aead.keySize);
      const key = await this._kdf.extractAndExpand(sharedSecret, ikm, keyInfo, this._aead.keySize);
      const baseNonceInfo = this._kdf.buildLabeledInfo(LABEL_BASE_NONCE, keyScheduleContext, this._aead.nonceSize);
      const baseNonce = await this._kdf.extractAndExpand(sharedSecret, ikm, baseNonceInfo, this._aead.nonceSize);
      return {
        aead: this._aead,
        exporterSecret,
        key,
        baseNonce: new Uint8Array(baseNonce),
        seq: 0
      };
    }
    async _keyScheduleS(mode, sharedSecret, enc, params) {
      const res = await this._keySchedule(mode, sharedSecret, params);
      if (res.key === void 0) {
        return new SenderExporterContextImpl(this._kdf, res.exporterSecret, enc);
      }
      return new SenderContextImpl(this._kdf, res, enc);
    }
    async _keyScheduleR(mode, sharedSecret, params) {
      const res = await this._keySchedule(mode, sharedSecret, params);
      if (res.key === void 0) {
        return new RecipientExporterContextImpl(this._kdf, res.exporterSecret);
      }
      return new RecipientContextImpl(this._kdf, res);
    }
    _validateInputLength(params) {
      if (params.info !== void 0 && params.info.byteLength > INFO_LENGTH_LIMIT) {
        throw new InvalidParamError("Too long info");
      }
      if (params.psk !== void 0) {
        if (params.psk.key.byteLength < MINIMUM_PSK_LENGTH) {
          throw new InvalidParamError(`PSK must have at least ${MINIMUM_PSK_LENGTH} bytes`);
        }
        if (params.psk.key.byteLength > INPUT_LENGTH_LIMIT) {
          throw new InvalidParamError("Too long psk.key");
        }
        if (params.psk.id.byteLength > INPUT_LENGTH_LIMIT) {
          throw new InvalidParamError("Too long psk.id");
        }
      }
      return;
    }
  };

  // node_modules/@hpke/core/esm/src/kems/dhkemNative.js
  var DhkemP256HkdfSha256Native = class extends Dhkem {
    constructor() {
      const kdf = new HkdfSha256Native();
      const prim = new EcDhkemPrimitives(EC_P_256, kdf);
      super(16, prim, kdf);
      Object.defineProperty(this, "id", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 16
      });
      Object.defineProperty(this, "secretSize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 32
      });
      Object.defineProperty(this, "encSize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 65
      });
      Object.defineProperty(this, "publicKeySize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 65
      });
      Object.defineProperty(this, "privateKeySize", {
        enumerable: true,
        configurable: true,
        writable: true,
        value: 32
      });
    }
  };

  // node_modules/@hpke/core/esm/src/native.js
  var CipherSuite = class extends CipherSuiteNative {
  };
  var DhkemP256HkdfSha256 = class extends DhkemP256HkdfSha256Native {
  };
  var HkdfSha256 = class extends HkdfSha256Native {
  };

  // text-crypto.mjs
  var suite = new CipherSuite({ kem: new DhkemP256HkdfSha256(), kdf: new HkdfSha256(), aead: new Aes128Gcm() });
  var utf8 = new TextEncoder();
  var decode = new TextDecoder("utf-8", { fatal: true });
  var info = utf8.encode("Relay text message HPKE RFC9180 v1");
  var uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  var hex = (b) => Array.from(new Uint8Array(b), (n) => n.toString(16).padStart(2, "0")).join("");
  var fromHex = (s) => {
    if (typeof s !== "string" || s.length % 2 || !/^[0-9a-f]+$/.test(s)) throw Error("Invalid encrypted data");
    return Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
  };
  var b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b)));
  var from64 = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
  function fields(meta, device) {
    const v = [meta.id, meta.conversation_id, meta.sender_id, meta.e2ee_sender, device];
    if (!v.every((x) => typeof x === "string" && uuid.test(x))) throw Error("Invalid message metadata");
    return utf8.encode(JSON.stringify(["relay-text-v1", ...v]));
  }
  async function makeDevice(user) {
    if (!uuid.test(user)) throw Error("Invalid user");
    const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
    return { id: crypto.randomUUID(), user_id: user, public_key: hex(await crypto.subtle.exportKey("raw", pair.publicKey)), pair };
  }
  async function importPub(key) {
    if (!/^04[0-9a-f]{128}$/.test(key)) throw Error("Invalid device public key");
    return crypto.subtle.importKey("raw", fromHex(key), { name: "ECDH", namedCurve: "P-256" }, true, []);
  }
  async function sealText(meta, text, device, recipients) {
    if (typeof text !== "string" || !text.trim() || text.length > 4e3 || meta.sender_id !== device.user_id || meta.e2ee_sender !== device.id) throw Error("Invalid message");
    if (!Array.isArray(recipients) || !recipients.length || recipients.length > 32 || new Set(recipients.map((d) => d.id)).size !== recipients.length || !recipients.some((d) => d.id === device.id && d.public_key === device.public_key)) throw Error("Invalid recipients");
    const pt = utf8.encode(text);
    const boxes = await Promise.all(recipients.map(async (r) => {
      const aad = fields(meta, r.id), recipientPublicKey = await importPub(r.public_key);
      const { enc, ct } = await suite.seal({ recipientPublicKey, senderKey: device.pair, info }, pt, aad);
      return { d: r.id, enc: hex(enc), ct: b64(ct) };
    }));
    return { v: 1, boxes };
  }
  async function openText(meta, payload, device, sender) {
    if (payload?.v !== 1 || !Array.isArray(payload.boxes) || payload.boxes.length > 32 || sender.id !== meta.e2ee_sender || sender.user_id !== meta.sender_id) throw Error("Invalid encrypted message");
    const matches = payload.boxes.filter((b2) => b2.d === device.id);
    if (matches.length !== 1) throw Error("This device does not have the message key");
    const b = matches[0];
    if (!/^04[0-9a-f]{128}$/.test(b.enc) || typeof b.ct !== "string" || b.ct.length > 22e3) throw Error("Invalid encrypted message");
    const senderPublicKey = await importPub(sender.public_key);
    const pt = await suite.open({ recipientKey: device.pair, senderPublicKey, enc: fromHex(b.enc), info }, from64(b.ct), fields(meta, device.id));
    return decode.decode(pt);
  }
  function assessDirectory(previous, rows) {
    const current = Object.fromEntries(rows.map((x) => [x.id, x.public_key]));
    if (rows.length !== Object.keys(current).length || rows.some((x) => !uuid.test(x.id) || !/^04[0-9a-f]{128}$/.test(x.public_key))) throw Error("Invalid device directory");
    if (!previous || Object.keys(previous).length === 0) return { changed: false, pins: current };
    if (Object.entries(previous).some(([id, k]) => id in current && current[id] !== k)) return { changed: true, replaced: true, pins: previous };
    return { changed: Object.keys(current).some((k) => !(k in previous)), replaced: false, pins: { ...previous, ...current } };
  }
  var dbPromise;
  var openDb = () => dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("relay-text-security-v1", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("keys");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(Error("Close other Relay tabs before setting up encryption"));
  });
  async function getLocal(key) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const req = db.transaction("keys", "readonly").objectStore("keys").get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function setLocal(key, val, add = false) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("keys", "readwrite"), s = tx.objectStore("keys");
      add ? s.add(val, key) : s.put(val, key);
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error || Error("Could not save encrypted device"));
    });
  }
  async function localDevice(user) {
    const key = "device:" + user;
    let d = await getLocal(key);
    if (d) return d;
    d = await makeDevice(user);
    try {
      await setLocal(key, d, true);
      return d;
    } catch (e) {
      const existing = await getLocal(key);
      if (existing) return existing;
      throw e;
    }
  }
  return __toCommonJS(text_crypto_exports);
})();
