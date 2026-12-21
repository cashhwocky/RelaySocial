import test from 'node:test';import assert from 'node:assert/strict';
import {makeDevice,sealText,openText,assessDirectory} from './text-crypto.mjs';
const users=Array.from({length:4},()=>crypto.randomUUID());
const [a,b,c,outside]=await Promise.all(users.map(makeDevice));
const meta={id:crypto.randomUUID(),conversation_id:crypto.randomUUID(),sender_id:a.user_id,e2ee_sender:a.id};
test('ordinary text works for multiple recipients, not an outside device',async()=>{
 const p=await sealText(meta,'hello friends 🌻',a,[a,b,c]);assert(!JSON.stringify(p).includes('hello friends'));assert(!a.pair.privateKey.extractable);
 for(const d of [a,b,c])assert.equal(await openText(meta,p,d,a),'hello friends 🌻');
 await assert.rejects(openText(meta,p,outside,a));
});
test('tampering or transplant to another chat or sender fails authentication',async()=>{
 const p=await sealText(meta,'fixture',a,[a,b]);const altered=structuredClone(p);altered.boxes[1].ct=(altered.boxes[1].ct[0]==='A'?'B':'A')+altered.boxes[1].ct.slice(1);
 await assert.rejects(openText(meta,altered,b,a));
 await assert.rejects(openText({...meta,id:crypto.randomUUID()},p,b,a));
 await assert.rejects(openText({...meta,conversation_id:crypto.randomUUID()},p,b,a));
 await assert.rejects(openText(meta,p,b,c));
});
test('first-contact pinning notices new keys and rejects substituted keys',async()=>{
 const p=assessDirectory(null,[a]);assert(!p.changed);assert(!assessDirectory(p.pins,[a]).changed);
 assert(assessDirectory(p.pins,[a,b]).changed);assert(assessDirectory(p.pins,[{...a,public_key:b.public_key}]).replaced);
});
test('empty first-contact directory does not block the first registered peer',()=>{const empty=assessDirectory(null,[]);assert.deepEqual(empty.pins,{});const peer=assessDirectory(empty.pins,[b]);assert.equal(peer.changed,false);assert.equal(peer.pins[b.id],b.public_key);});
test('not reusing HPKE context',async()=>{
 const p=await sealText(meta,'fixture',a,[a,b]);const q=await sealText(meta,'fixture',a,[a,b]);assert.notEqual(p.boxes[0].enc,q.boxes[0].enc);assert.notEqual(p.boxes[1].ct,q.boxes[1].ct);
});
