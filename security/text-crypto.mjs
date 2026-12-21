// RFC 9180 authenticated-mode HPKE using @hpke/core and Web Crypto.
// Text only. A fresh HPKE context per recipient/device/message. No custom ciphers.
import {CipherSuite,DhkemP256HkdfSha256,HkdfSha256,Aes128Gcm} from '@hpke/core';
const suite=new CipherSuite({kem:new DhkemP256HkdfSha256(),kdf:new HkdfSha256(),aead:new Aes128Gcm()});
const utf8=new TextEncoder(),decode=new TextDecoder('utf-8',{fatal:true}),info=utf8.encode('Relay text message HPKE RFC9180 v1');
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
const fromHex=s=>{if(typeof s!=='string'||s.length%2||!/^[0-9a-f]+$/.test(s))throw Error('Invalid encrypted data');return Uint8Array.from(s.match(/../g),x=>parseInt(x,16));};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
const from64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function fields(meta,device){
 const v=[meta.id,meta.conversation_id,meta.sender_id,meta.e2ee_sender,device];if(!v.every(x=>typeof x==='string'&&uuid.test(x)))throw Error('Invalid message metadata');
 return utf8.encode(JSON.stringify(['relay-text-v1',...v]));
}
export async function makeDevice(user){
 if(!uuid.test(user))throw Error('Invalid user');
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
 return {id:crypto.randomUUID(),user_id:user,public_key:hex(await crypto.subtle.exportKey('raw',pair.publicKey)),pair};
}
async function importPub(key){if(!/^04[0-9a-f]{128}$/.test(key))throw Error('Invalid device public key');return crypto.subtle.importKey('raw',fromHex(key),{name:'ECDH',namedCurve:'P-256'},true,[]);}
export async function sealText(meta,text,device,recipients){
 if(typeof text!=='string'||!text.trim()||text.length>4000||meta.sender_id!==device.user_id||meta.e2ee_sender!==device.id)throw Error('Invalid message');
 if(!Array.isArray(recipients)||!recipients.length||recipients.length>32||new Set(recipients.map(d=>d.id)).size!==recipients.length||!recipients.some(d=>d.id===device.id&&d.public_key===device.public_key))throw Error('Invalid recipients');
 const pt=utf8.encode(text);
 const boxes=await Promise.all(recipients.map(async r=>{
  const aad=fields(meta,r.id),recipientPublicKey=await importPub(r.public_key);
  const {enc,ct}=await suite.seal({recipientPublicKey,senderKey:device.pair,info},pt,aad);
  return {d:r.id,enc:hex(enc),ct:b64(ct)};
 }));
 return {v:1,boxes};
}
export async function openText(meta,payload,device,sender){
 if(payload?.v!==1||!Array.isArray(payload.boxes)||payload.boxes.length>32||sender.id!==meta.e2ee_sender||sender.user_id!==meta.sender_id)throw Error('Invalid encrypted message');
 const matches=payload.boxes.filter(b=>b.d===device.id);if(matches.length!==1)throw Error('This device does not have the message key');
 const b=matches[0];if(!/^04[0-9a-f]{128}$/.test(b.enc)||typeof b.ct!=='string'||b.ct.length>22000)throw Error('Invalid encrypted message');
 const senderPublicKey=await importPub(sender.public_key);
 const pt=await suite.open({recipientKey:device.pair,senderPublicKey,enc:fromHex(b.enc),info},from64(b.ct),fields(meta,device.id));
 return decode.decode(pt);
}
// Pins are per correspondent, not per chat. A changed public key for the same ID
// is never accepted silently. Additions need a human trust decision, no key typing.
export function assessDirectory(previous,rows){
 const current=Object.fromEntries(rows.map(x=>[x.id,x.public_key]));
 if(rows.length!==Object.keys(current).length||rows.some(x=>!uuid.test(x.id)||!/^04[0-9a-f]{128}$/.test(x.public_key)))throw Error('Invalid device directory');
 // An empty directory has never established a trust pin. First contact is still TOFU.
 if(!previous||Object.keys(previous).length===0)return {changed:false,pins:current};
 if(Object.entries(previous).some(([id,k])=>id in current&&current[id]!==k))return {changed:true,replaced:true,pins:previous};
 return {changed:Object.keys(current).some(k=>!(k in previous)),replaced:false,pins:{...previous,...current}};
}
let dbPromise;
const openDb=()=>dbPromise??=new Promise((resolve,reject)=>{
 const req=indexedDB.open('relay-text-security-v1',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('keys');
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other Relay tabs before setting up encryption'));
});
export async function getLocal(key){
 const db=await openDb();return new Promise((resolve,reject)=>{const req=db.transaction('keys','readonly').objectStore('keys').get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
}
export async function setLocal(key,val,add=false){
 const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction('keys','readwrite'),s=tx.objectStore('keys');(add?s.add(val,key):s.put(val,key));tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||Error('Could not save encrypted device'));});
}
export async function localDevice(user){
 const key='device:'+user;let d=await getLocal(key);if(d)return d;
 d=await makeDevice(user);
 try{await setLocal(key,d,true);return d;}catch(e){const existing=await getLocal(key);if(existing)return existing;throw e;}
}
