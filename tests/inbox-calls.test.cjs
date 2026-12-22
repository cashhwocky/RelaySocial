const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const assets=path.join(__dirname,"../app/src/main/assets");
const app=fs.readFileSync(path.join(assets,"app.js"),"utf8");
const helpers=app.slice(app.indexOf("const inboxOpenedCache="),app.indexOf("async function fetchHome("));
test("opening clears local unread watermark only through latest incoming row",()=>{
 const store=new Map(),state={unread:new Map([["chat",5]])},document={hidden:false};
 let user="a";
 const ctx=vm.createContext({uid:()=>user,document,state,mentionInbox:new Set(["chat"]),localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}});
 vm.runInContext(helpers,ctx);
 const run=code=>vm.runInContext(code,ctx);
 run('noteInboxOpened("chat",[{sender_id:"b",created_at:"2026-12-21T15:00:00Z"},{sender_id:"a",created_at:"2026-12-21T16:00:00Z"}])');
 assert.equal(state.unread.has("chat"),false);
 assert.equal(run('inboxOpenedAt("chat")'),Date.parse("2026-12-21T15:00:00Z"));
 user="other";assert.equal(run('inboxOpenedAt("chat")'),0);
 document.hidden=true;state.unread.set("chat",2);run('noteInboxOpened("chat",[{sender_id:"b",created_at:"2026-12-21T17:00:00Z"}])');assert.equal(state.unread.get("chat"),2);
});
test("WebRTC failed connection wins over stale connected ICE state",()=>{
 const ctx={window:{},clearTimeout,setTimeout};vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(path.join(assets,"calls.js"),"utf8"),ctx);
 const Call=ctx.window.RelayCalls,c=new Call({}, {}, {});
 assert.equal(c.peerStatus({pc:{connectionState:"failed",iceConnectionState:"connected"}}),"failed");
 assert.equal(c.peerStatus({pc:{connectionState:"connected",iceConnectionState:"connected"}}),"connected");
 assert.equal(c.peerStatus({pc:{connectionState:"disconnected",iceConnectionState:"connected"}}),"disconnected");
});
