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
 const tracks=new Set([raw]);let actual=raw;c.active={id:"call"};c.stream={addTrack:t=>tracks.add(t),removeTrack:t=>tracks.delete(t),getTracks:()=>[...tracks]};c.cameraTrack=raw;c.videoTrack=raw;c.peers.set("peer",{videoSender:{replaceTrack:async t=>actual=t},pc:{close(){}}});
 await c.replaceVideo(filtered);assert.equal(actual,filtered);assert.equal(raw.stopped,false);assert.equal(c.videoTrack,filtered);assert(tracks.has(filtered));
 c.filterPipe={dispose(){filtered.stop()}};c.filter="cat";await c.applyFilter("none");assert.equal(actual,raw);assert.equal(raw.stopped,false);assert(filtered.stopped);assert.equal(c.filter,"none");
 await c.leave(false);assert(raw.stopped);assert.equal(c.active,null);
});
