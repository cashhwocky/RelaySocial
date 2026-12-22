const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('../app/src/main/assets/core.js');
const uid='00000000-0000-4000-8000-000000000001';
const config={url:'https://example.invalid',publishableKey:'test'};
const session={access_token:'test-token',refresh_token:'refresh-token',expires_in:3600,user:{id:uid}};
test('escapes user content',()=>assert.equal(C.escapeHtml('<img onerror="x"> & \'hello\''),'&lt;img onerror=&quot;x&quot;&gt; &amp; &#39;hello&#39;'));
test('normalizes avatar data and refuses style injection',()=>{const a=C.normalizeAvatar({hairStyle:'bad',hair:'red;display:none',shirt:'#dbafed',accessory:'glasses'});assert.equal(a.hairStyle,'wave');assert.equal(a.hair,C.avatarDefaults.hair);assert.equal(a.shirt,'#dbafed');assert.equal(a.accessory,'glasses');});
test('validates usernames and UUIDs',()=>{assert(C.validName('relay_friend'));assert(!C.validName('bad@name'));assert(!C.validName('a'));assert(C.validUUID(uid));assert(!C.validUUID('bad'));assert.equal(C.emailFor('RELAY'),'relay@relay-social.invalid');});
test('normalizes MIME types and encodes object path',()=>{assert.equal(C.cleanMime('audio/webm; codecs=opus'),'audio/webm');assert.equal(C.storagePath('chat/a b/file.png'),'chat/a%20b/file.png');});
test('login and authenticated REST request',async()=>{const seen=[];const api=new C.Api(config,async(url,opts)=>{seen.push({url,opts});return new Response(JSON.stringify(seen.length===1?session:[]),{status:200});});await api.login('relay_friend','a-secure-test-password');await api.get('profiles',{id:'eq.'+uid});assert.equal(JSON.parse(seen[0].opts.body).email,'relay_friend@relay-social.invalid');assert.equal(seen[0].opts.headers.Authorization,undefined);assert.equal(seen[1].opts.headers.Authorization,'Bearer test-token');assert.equal(seen[1].opts.headers.apikey,'test');});
test('refreshes expired access token',async()=>{let paths=[];const api=new C.Api(config,async(url,opts)=>{paths.push(url);return new Response(JSON.stringify(paths.length===1?{...session,access_token:'new'}:[]),{status:200});});api.session={...session,expires_at:1};await api.get('profiles');assert(paths[0].includes('grant_type=refresh_token'));assert.equal(api.session.access_token,'new');});
test('rejects unsupported or oversized attachments',async()=>{const api=new C.Api(config,()=>assert.fail('No request should be sent'));await assert.rejects(api.upload({type:'text/html',size:0},'post/a'),/isn't supported/);await assert.rejects(api.upload({type:'image/png',size:21*1024*1024},'post/a'),/20 MB/);});

test('open registration sends age confirmation without an invite and logs in',async()=>{
 const seen=[];const api=new C.Api(config,async(url,opts)=>{seen.push({url,opts});return new Response(JSON.stringify(seen.length===1?{ok:true}:session),{status:200});});
 await api.register({username:'relay_friend',password:'fictional-test-password',display_name:'Test',age_confirmed:true});
 const body=JSON.parse(seen[0].opts.body);assert(seen[0].url.endsWith('/functions/v1/register'));assert.equal(body.age_confirmed,true);assert.equal(Object.hasOwn(body,'invite_code'),false);assert.equal(seen.length,2);
});

test('only one latest outgoing regular message receives chat status',()=>{
 const m=[{id:'first',sender_id:uid},{id:'second',sender_id:uid},{id:'incoming',sender_id:'peer'},{id:'flick',sender_id:uid,flick:true}];
 assert.equal(C.latestReceiptMessageId(m,uid),'second');
 assert.equal(C.latestReceiptMessageId(m,'peer'),'incoming');
 assert.equal(C.latestReceiptMessageId(m,'unknown'),null);
});

test('portrait viewfinder crops an upright landscape stream without stretching',()=>{
 const r=C.coverCrop(1280,960,9,16);
 assert.equal(r.w,540);assert.equal(r.h,960);assert.equal(r.x,370);assert.equal(r.y,0);
 const portrait=C.coverCrop(720,1280,9,16);assert.deepEqual(portrait,{x:0,y:0,w:720,h:1280});
 assert.throws(()=>C.coverCrop(0,960,9,16),/unavailable/);
});

test('digital zoom crops the same centered area as the preview',()=>{
 assert.deepEqual(C.coverCrop(1280,960,9,16,2),{x:505,y:240,w:270,h:480});
 assert.deepEqual(C.coverCrop(720,1280,9,16,4),{x:270,y:480,w:180,h:320});
 assert.deepEqual(C.coverCrop(720,1280,9,16,8),C.coverCrop(720,1280,9,16,4));
});

test("web login persists when the browser or home-screen app is reopened and signout removes it",async()=>{
 const data=new Map(),temp=new Map();
 const store=m=>({getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
 const oldLocal=global.localStorage, oldSession=global.sessionStorage;
 Object.defineProperty(global,"localStorage",{configurable:true,value:store(data)});Object.defineProperty(global,"sessionStorage",{configurable:true,value:store(temp)});
 try{
  const api=new C.Api(config,async()=>new Response(JSON.stringify(session),{status:200}));
  await api.login("relay_friend","fixture-password");
  assert(data.has("relay-session"));assert(!temp.has("relay-session"));
  const reopened=new C.Api(config,()=>assert.fail("No login request expected"));assert.equal(reopened.restore().user.id,uid);
  reopened.clear();assert.equal(new C.Api(config).restore(),null);
  temp.set("relay-session",JSON.stringify(session));assert.equal(new C.Api(config).restore().user.id,uid);assert(data.has("relay-session"));assert(!temp.has("relay-session"));
 }finally{Object.defineProperty(global,"localStorage",{configurable:true,value:oldLocal});Object.defineProperty(global,"sessionStorage",{configurable:true,value:oldSession});}
});
test("refresh network and server failures do not sign out a user",async()=>{
 const api=new C.Api(config,async()=>new Response(JSON.stringify({message:"Temporary upstream failure"}),{status:503}));
 api.session={...session,expires_at:1};await assert.rejects(api.refresh(),/Temporary/);assert.equal(api.session.refresh_token,"refresh-token");
});
test("a definitively revoked refresh token clears the session",async()=>{
 const api=new C.Api(config,async()=>new Response(JSON.stringify({error_code:"refresh_token_not_found",message:"Invalid Refresh Token"}),{status:400}));
 api.session={...session,expires_at:1};await assert.rejects(api.refresh(),/Invalid Refresh Token/);assert.equal(api.session,null);
});
test("concurrent refresh callers share the refresh operation",async()=>{
 let calls=0;const api=new C.Api(config,async()=>{calls++;await new Promise(r=>setTimeout(r,20));return new Response(JSON.stringify({...session,access_token:"new",refresh_token:"rotated"}),{status:200});});
 api.session={...session,expires_at:1};await Promise.all([api.refresh(),api.refresh(),api.refresh()]);assert.equal(calls,1);assert.equal(api.session.refresh_token,"rotated");
});

test("recognizes iPhone video MIME and filename fallback without accepting arbitrary files",()=>{assert.equal(C.fileMime({type:"video/quicktime",name:"IMG_123.MOV"}),"video/quicktime");assert.equal(C.fileMime({type:"",name:"IMG_123.MOV"}),"video/quicktime");assert.equal(C.fileMime({type:"text/html",name:"bad.mov"}),"text/html");assert.equal(C.fileMime({type:"video/x-m4v"}),"video/mp4");});
test("50 MB video limit is enforced before network upload",async()=>{const api=new C.Api(config,()=>assert.fail("No request"));await assert.rejects(api.upload({type:"video/quicktime",size:50000001},"post/a"),/50 MB/);});

test("auth requests never silently downgrade to an anonymous empty chat list",async()=>{
 const api=new C.Api(config,()=>assert.fail("No unauthenticated REST request"));
 await assert.rejects(api.get("conversation_members"),/Sign in again/);
});
test("stale 401 after a successful concurrent refresh retries the new token without rotating it again",async()=>{
 let release,rotations=0;const first=new Promise(r=>release=r);let reads=0;
 const api=new C.Api(config,async(url,options)=>{
  if(url.includes("grant_type=refresh_token")){rotations++;return new Response(JSON.stringify({...session,access_token:"new",refresh_token:"rotated"}));}
  if(++reads===1){await first;return new Response("{}",{status:401});}
  assert.equal(options.headers.Authorization,"Bearer new");return new Response("[]");
 });
 api.session={...session,expires_at:Date.now()/1000+3600};
 const p=api.get("conversations");await api.refresh();release();await p;assert.equal(rotations,1);
});
test("an in-flight authenticated response is discarded on signout",async()=>{
 let release;const gate=new Promise(r=>release=r);const api=new C.Api(config,async()=>{await gate;return new Response('[{"id":"old"}]');});
 api.session={...session,expires_at:Date.now()/1000+3600};
 const p=api.get("conversations");api.clear();release();await assert.rejects(p,/Session changed/);
});
