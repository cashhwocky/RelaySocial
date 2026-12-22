const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../app/src/main/assets");
const app=fs.readFileSync(path.join(root,"app.js"),"utf8");
const piece=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end,app.indexOf(start)));
test("direct call swaps visible primary tile and minimization preserves selection",()=>{
 const cx=vm.createContext({});
 vm.runInContext(piece("function callLayoutSelection(","function updateCallLayout("),cx);
 const select=(ids,video,local,chosen,group,mini)=>JSON.parse(JSON.stringify(cx.callLayoutSelection(ids,video,local,chosen,group,mini)));
 assert.deepEqual(select(["friend","me"],["friend","me"],"me",null,false,false),{primary:"friend",miniPrimary:"friend"});
 assert.deepEqual(select(["friend","me"],["friend","me"],"me","me",false,false),{primary:"me",miniPrimary:"me"});
 assert.deepEqual(select(["friend","me"],["friend","me"],"me","me",false,true),{primary:"me",miniPrimary:"me"});
 assert.deepEqual(select(["friend","me","other"],["other"],"me",null,true,false),{primary:null,miniPrimary:"other"});
 assert.deepEqual(select(["me","other"],["other"],"me","friend",true,true),{primary:"other",miniPrimary:"other"});
});
test("floating call clamping prevents losing the widget when the keyboard reduces the viewport",()=>{
 const cx=vm.createContext({});vm.runInContext(piece("function clampCallPosition(","function positionMiniCall("),cx);
 const result=cx.clampCallPosition(900,800,150,210,{left:0,top:140,width:393,height:380});
 assert.equal(result.x,231);assert.equal(result.y,298);
});
test("preloaded chats are bounded, isolated by login, and purged when membership changes",()=>{
 let owner="me";const state={members:[],conversations:[]},cx=vm.createContext({uid:()=>owner,state,myMembership:c=>state.members.find(m=>m.conversation_id===c.id&&m.user_id===owner),textDirectoryCache:new Map()});
 vm.runInContext(piece("let chatRawSignature=","async function loadChat("),cx);
 for(let i=0;i<8;i++){let id="c"+i;state.conversations.push({id});state.members.push({conversation_id:id,user_id:"me",status:"accepted"},{conversation_id:id,user_id:"peer",status:"accepted"});cx.rememberChatSnapshot(id,"me",[{id}], [{id}]);}
 assert.equal(cx.readChatSnapshot("c0"),null);assert.equal(cx.readChatSnapshot("c7").rows[0].id,"c7");
 owner="other";assert.equal(cx.readChatSnapshot("c7"),null);owner="me";
 const before=state.members.slice(),after=before.filter(x=>x.conversation_id!=="c7"||x.user_id!=="peer");cx.pruneChatSnapshots(before,after,state.conversations);state.members=after;
 assert.equal(cx.readChatSnapshot("c7"),null);assert(cx.readChatSnapshot("c6"));
});
test("ordinary video messages render only a dedicated Relay player launch tile",()=>{
 const cx=vm.createContext({esc:s=>s,mediaTag:()=>"<img>"});vm.runInContext(piece("function chatMedia(","function messageHtml("),cx);
 const html=cx.chatMedia({kind:"video",id:"v1",media_path:"test"});assert(html.includes('data-action="view-chat-video"'));assert(!html.includes("<video"));assert(!html.includes("controls"));assert.equal(cx.chatMedia({kind:"image"}),"<img>");
});
test("replacing a filtered sender track preserves the raw camera and removes filter on hangup",async()=>{
 const cx=vm.createContext({window:{},clearTimeout,setTimeout,clearInterval,setInterval});
 vm.runInContext(fs.readFileSync(path.join(root,"calls.js"),"utf8"),cx);
 const c=new cx.window.RelayCalls({}, {}, {}),raw={id:"raw",stopped:false,stop(){this.stopped=true}},filtered={id:"filter",stopped:false,stop(){this.stopped=true}};
 const tracks=new Set([raw]);let actual=raw;c.active={id:"call"};c.stream={addTrack:t=>tracks.add(t),removeTrack:t=>tracks.delete(t),getTracks:()=>[...tracks]};c.cameraTrack=raw;c.videoTrack=raw;c.peers.set("peer",{other:"peer",videoSender:{replaceTrack:async t=>actual=t},pc:{close(){}}});
 await c.replaceVideo(filtered);assert.equal(actual,filtered);assert.equal(raw.stopped,false);assert.equal(c.videoTrack,filtered);assert(tracks.has(filtered));
 c.filterPipe={dispose(){filtered.stop()}};c.filter="cat";await c.applyFilter("none");assert.equal(actual,raw);assert.equal(raw.stopped,false);assert(filtered.stopped);assert.equal(c.filter,"none");
 await c.leave(false);assert(raw.stopped);assert.equal(c.active,null);
});

test("call identity is stable across token refreshes; self and empty peer identities are ignored",()=>{
 const cx=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(path.join(root,"calls.js"),"utf8"),cx);
 const api={session:{user:{id:"me"}}},c=new cx.window.RelayCalls(api,{},{});c.active={id:"call",userId:"me"};
 api.session=null;assert.equal(c.uid,"me");assert.equal(c.peer("me"),null);assert.equal(c.peer(""),null);assert.equal(c.peers.size,0);
});
test("camera failure on one peer cannot roll back the local preview or other participants' video",async()=>{
 const cx=vm.createContext({window:{},setTimeout,clearTimeout});vm.runInContext(fs.readFileSync(path.join(root,"calls.js"),"utf8"),cx);
 const c=new cx.window.RelayCalls({}, {}, {});c.active={id:"call",userId:"me"};
 const audio={kind:"audio",id:"mic"},video={kind:"video",id:"camera"};const tracks=new Set([audio]);
 c.stream={addTrack:t=>tracks.add(t),removeTrack:t=>tracks.delete(t)};c.audioTrack=audio;
 let good=null;const pc={connectionState:"connecting",iceConnectionState:"checking",signalingState:"stable"};
 let recovery=0;c.scheduleRecovery=()=>recovery++;
 c.peers.set("good",{other:"good",pc,videoSender:{replaceTrack:async t=>good=t}});
 c.peers.set("bad",{other:"bad",pc,videoSender:{replaceTrack:async()=>{throw Error("stale sender");}}});
 await c.replaceVideo(video);assert.equal(c.videoTrack,video);assert.equal(good,video);assert(tracks.has(audio));assert(tracks.has(video));assert.equal(recovery,1);
 await c.replaceVideo(null);assert.equal(c.videoTrack,null);assert.equal(good,null);assert.deepEqual([...tracks],[audio]);assert.equal(recovery,2);
});
test("removed participant callbacks cannot be treated as current",()=>{
 const cx=vm.createContext({window:{},clearTimeout});vm.runInContext(fs.readFileSync(path.join(root,"calls.js"),"utf8"),cx);
 let removed=0;const c=new cx.window.RelayCalls({}, {}, {remove:()=>removed++});c.active={id:"call",userId:"me"};
 const s={other:"peer",pc:{signalingState:"stable",close(){this.signalingState="closed";}}};c.peers.set("peer",s);
 assert(c.isCurrent(s));c.removePeer("peer");assert(!c.isCurrent(s));assert.equal(removed,1);assert.equal(c.peers.size,0);
});

test("Realtime notification socket authenticates in the join frame, scopes wakeups, and closes cleanly",()=>{
 const source=fs.readFileSync(path.join(root,"calls.js"),"utf8");
 const sent=[];let socket,wakes=0;
 class WS {constructor(url){this.url=url;this.readyState=1;socket=this;}send(text){sent.push(JSON.parse(text));}close(){this.readyState=3;this.onclose?.();}}
 const cx=vm.createContext({window:{WebSocket:WS},URL,URLSearchParams,setTimeout,clearTimeout,setInterval,clearInterval});
 vm.runInContext("const global=window;"+source.slice(source.indexOf("class CallSignalWake"),source.indexOf("class CallController"))+"\nwindow.Wake=CallSignalWake;",cx);
 const api={url:"https://example.invalid",key:"public-key",session:{access_token:"private-token",user:{id:"user"}}};
 const w=new cx.window.Wake(api,{id:"call",userId:"user"},()=>wakes++);w.start();socket.onopen();
 assert(!socket.url.includes("private-token"));assert.equal(sent[0].payload.access_token,"private-token");
 assert.equal(sent[0].payload.config.postgres_changes[0].filter,"receiver=eq.user");
 const emit=(event,payload,ref)=>socket.onmessage({data:JSON.stringify({topic:w.topic,event,payload,ref})});
 emit("phx_reply",{status:"ok"},sent[0].ref);assert.equal(wakes,1);
 emit("postgres_changes",{data:{schema:"public",table:"call_signals",record:{call_id:"other",receiver:"user"}}});assert.equal(wakes,1);
 emit("postgres_changes",{data:{schema:"public",table:"call_signals",record:{call_id:"call",receiver:"user"}}});assert.equal(wakes,2);
 w.stop();assert.equal(w.ready,false);assert.equal(socket.readyState,3);
});
test("TURN credentials are requested per active call and applied without exposing a server-side key",async()=>{
 const source=fs.readFileSync(path.join(root,"calls.js"),"utf8"),cx=vm.createContext({window:{},setTimeout,clearTimeout});
 vm.runInContext(source,cx);let config;const api={rpc:async(name,p)=>{assert.equal(name,"relay_call_ice_servers");assert.equal(p.p_call,"call");return {iceServers:[{urls:["turn:relay.invalid:3478"],username:"exp:user",credential:"temporary"}]};}};
 const c=new cx.window.RelayCalls(api,{iceServers:[{urls:"stun:example.invalid"}]},{});c.active={id:"call",userId:"user"};c.peers.set("peer",{other:"peer",pc:{getConfiguration:()=>({}),setConfiguration:v=>config=v,connectionState:"connected"}});
 await c.loadIceServers();assert.equal(c.turnAvailable,true);assert.equal(config.iceServers.length,2);assert.equal(config.iceServers[1].credential,"temporary");
});
test("kick waits for the authoritative moderator RPC before removing the peer",async()=>{
 const cx=vm.createContext({window:{},clearTimeout});vm.runInContext(fs.readFileSync(path.join(root,"calls.js"),"utf8"),cx);
 let rejected=true,removed=0;
 const c=new cx.window.RelayCalls({rpc:async(name,p)=>{assert.equal(name,"kick_call_member");assert.equal(p.p_user,"peer");if(rejected)throw Error("Moderators only");}},{},{remove:()=>removed++});
 c.active={id:"call",userId:"me"};c.peers.set("peer",{other:"peer",pc:{close(){}}});c.tick=async()=>{};
 await assert.rejects(c.kickPeer("peer"),/Moderators/);assert.equal(c.peers.size,1);assert.equal(removed,0);
 rejected=false;await c.kickPeer("peer");assert.equal(c.peers.size,0);assert.equal(removed,1);
});
