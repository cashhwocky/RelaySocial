const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {randomUUID}=require("node:crypto");
const app=fs.readFileSync(path.join(__dirname,"../app/src/main/assets/app.js"),"utf8");
const calls=fs.readFileSync(path.join(__dirname,"../app/src/main/assets/calls.js"),"utf8");
test("mention token and roster parsing preserve exact usernames and exclude emails, outsiders and duplicates",()=>{
 const owner="00000000-0000-4000-8000-000000000001",a="00000000-0000-4000-8000-000000000002",b="00000000-0000-4000-8000-000000000003",profiles=new Map([[a,{id:a,username:"alex_2"}],[b,{id:b,username:"bob"}]]);
 const ctx=vm.createContext({state:{members:[{conversation_id:"c",user_id:a,status:"accepted"},{conversation_id:"c",user_id:b,status:"pending"}]},C:{validUUID:()=>true},uid:()=>owner,profile:id=>profiles.get(id)});
 vm.runInContext(app.slice(app.indexOf("function mentionMembers("),app.indexOf("function mentionText(")),ctx);
 assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(mentionToken("hey @alxx there",7))',ctx)),{start:4,end:9,query:"al"});
 assert.equal(vm.runInContext('mentionToken("alex@example",12)',ctx),null);
 assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(mentionIds("@alex_2 hi @ALEX_2, @bob @alex_22 a@alex_2","c"))',ctx)),[a]);
});
test("three-person mesh creates exactly one offerer per pair and rejects stale answers",async()=>{
 class Stream{constructor(){this.tracks=[]}getTracks(){return this.tracks}addTrack(t){this.tracks.push(t)}}
 class PC{
  constructor(){this.signalingState="stable";this.trans=[];this.remoteDescription=null;this.connectionState="new";}
  addTransceiver(track){const kind=typeof track==="string"?track:track.kind;const t={receiver:{track:{kind}},sender:{replaceTrack:async()=>{}},direction:"sendrecv"};this.trans.push(t);return t;}
  getTransceivers(){return this.trans;}
  async createOffer(){return {type:"offer",toJSON(){return {type:"offer"}}}}
  async createAnswer(){return {type:"answer",toJSON(){return {type:"answer"}}}}
  async setLocalDescription(d){this.localDescription=d;this.signalingState=d.type==="offer"?"have-local-offer":"stable";}
  async setRemoteDescription(d){this.remoteDescription=d;if(d.type==="offer"){this.addTransceiver("audio");this.addTransceiver("video");this.signalingState="have-remote-offer";}else{assert.equal(this.signalingState,"have-local-offer");this.signalingState="stable";}}
  async addIceCandidate(){}
  close(){this.signalingState="closed";}
 }
 const ctx=vm.createContext({window:{},crypto:{randomUUID},RTCPeerConnection:PC,MediaStream:Stream,setTimeout,clearTimeout});vm.runInContext(calls,ctx);
 const Call=ctx.window.RelayCalls,signals=[],clients=new Map();
 for(const id of ["a","b","c"]){let c=new Call({session:{user:{id}}},{},{});c.active={id:"call"};c.signal=async(other,payload)=>signals.push({sender:id,receiver:other,payload});clients.set(id,c);}
 for(const [id,c] of clients)for(const other of clients.keys())if(id!==other)c.peer(other);
 for(const c of clients.values())await Promise.all([...c.peers.values()].map(s=>s.queue));
 assert.equal(signals.filter(x=>x.payload.description?.type==="offer").length,3);
 assert(signals.filter(x=>x.payload.description?.type==="offer").every(x=>x.sender<x.receiver));
 const first=signals.find(x=>x.payload.description?.type==="offer"&&x.sender==="a"&&x.receiver==="b");
 const a=clients.get("a"),b=clients.get("b");
 await a.ingest({sender:"b",receiver:"a",payload:{description:{type:"answer"},negotiation:"stale"}});
 assert.equal(a.peers.get("b").pc.signalingState,"have-local-offer");
 await b.ingest(first);
 const answer=signals.find(x=>x.sender==="b"&&x.receiver==="a"&&x.payload.description?.type==="answer");
 assert.equal(answer.payload.negotiation,first.payload.negotiation);
 await a.ingest(answer);
 assert.equal(a.peers.get("b").pc.signalingState,"stable");
 assert.equal(b.peers.get("a").pc.getTransceivers().length,2);
});

test("a connected peer is retained even when iOS suspends its heartbeat",()=>{
 const ctx=vm.createContext({window:{},Date});vm.runInContext(calls,ctx);
 const c=new ctx.window.RelayCalls({}, {}, {});
 c.peers.set("b",{pc:{connectionState:"connected",iceConnectionState:"connected"}});
 const old=new Date(Date.now()-600000).toISOString();
 assert.equal(c.keepMember({user_id:"b",heartbeat:old}),true);
 assert.equal(c.keepMember({user_id:"c",heartbeat:old}),false);
 assert.equal(c.keepMember({user_id:"c",heartbeat:new Date().toISOString()}),true);
});

test("Clips contains only other users' explicitly posted videos and has an end",()=>{
 const ctx=vm.createContext({Date});vm.runInContext(app.slice(app.indexOf("function clipFeedRows("),app.indexOf("let clipsObserver=")),ctx);
 const fixture=[{id:"me",kind:"clip",author_id:"a",media_kind:"video",media_path:"own",created_at:"2026-12-21"}, {id:"story",kind:"moment",author_id:"b",media_kind:"video",media_path:"x",created_at:"2026-12-21"}, {id:"clip",kind:"clip",author_id:"b",media_kind:"video",media_path:"x",created_at:"2026-12-21"}, {id:"photo",kind:"clip",author_id:"b",media_kind:"image",media_path:"x",created_at:"2026-12-21"}];
 ctx.rows=fixture;assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(clipFeedRows(rows,"a").map(x=>x.id))',ctx)),["clip"]);
 ctx.rows=Array.from({length:100},(_,i)=>({...fixture[2],id:String(i)}));assert.equal(vm.runInContext('clipFeedRows(rows,"a").length',ctx),40);
});
test("dual moderator theme is only for two accepted moderators in a direct conversation",()=>{
 const ctx=vm.createContext({isModUser:id=>["a","b"].includes(id),state:{members:[{conversation_id:"c",user_id:"a",status:"accepted"},{conversation_id:"c",user_id:"b",status:"accepted"}]}});
 vm.runInContext(app.slice(app.indexOf("function modPair("),app.indexOf("function chatScreen(")),ctx);
 assert.equal(vm.runInContext('modPair({id:"c",kind:"direct"},"a","b")',ctx),true);
 assert.equal(vm.runInContext('modPair({id:"c",kind:"group"},"a","b")',ctx),false);
 assert.equal(vm.runInContext('modPair({id:"c",kind:"direct"},"a","other")',ctx),false);
});
test("owner restriction disables the microphone and releasing it never unmutes",()=>{
 const ctx=vm.createContext({Set,Error});
 vm.runInContext(calls.slice(calls.indexOf(" applyOwnerMutes(rows)"),calls.indexOf(" peerStatus(s)")).replace(/^ /gm,"").replace(/^applyOwnerMutes/m,"function applyOwnerMutes").replace(/^async setOwnerMute/m,"async function setOwnerMute").replace(/^toggleMute/m,"function toggleMute"),ctx);
 const track={enabled:true};
 const c={uid:"me",muted:false,audioTrack:track,ownerMutes:new Set(),peers:new Map(),hooks:{},announceCamera(){}};
 ctx.c=c;
 vm.runInContext('applyOwnerMutes.call(c,[{user_id:"me"}])',ctx);assert.equal(track.enabled,false);assert.equal(c.muted,true);
 vm.runInContext('toggleMute.call(c)',ctx);assert.equal(track.enabled,false);
 vm.runInContext('applyOwnerMutes.call(c,[])',ctx);assert.equal(track.enabled,false);assert.equal(c.muted,true);
 vm.runInContext('toggleMute.call(c)',ctx);assert.equal(track.enabled,true);
});
