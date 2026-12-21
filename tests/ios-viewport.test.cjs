const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const src=fs.readFileSync(path.join(__dirname,"../app/src/main/assets/app.js"),"utf8");
const fix=src.slice(src.indexOf("function installIOSChatViewport(){"),src.indexOf("\ninstallIOSChatViewport();"));
function simulate({native=false,ios=true}={}){
 const properties=new Map(),classes=new Set(),listeners={},viewportListeners={},windowListeners={},frames=[];
 const root={clientHeight:852,style:{getPropertyValue:n=>properties.get(n)||"",setProperty:(n,v)=>properties.set(n,v),removeProperty:n=>properties.delete(n)},classList:{add:n=>classes.add(n),remove:(...names)=>names.forEach(n=>classes.delete(n)),toggle:(n,on)=>on?classes.add(n):classes.delete(n)}};
 const input={matches:()=>true},list={scrollTop:0,scrollHeight:2500};
 const screen={classList:{contains:n=>n==="chat-screen"},contains:e=>e===input,querySelector:()=>list};
 const main={firstElementChild:screen,contains:e=>e===input};
 const vv={height:852,width:393,offsetTop:0,scale:1,addEventListener:(n,fn)=>viewportListeners[n]=fn};
 const win={visualViewport:vv,innerHeight:852,RelayNative:native?{}:undefined,addEventListener:(n,fn)=>windowListeners[n]=fn};
 const doc={documentElement:root,getElementById:()=>main,activeElement:null,addEventListener:(n,fn)=>listeners[n]=fn};
 let mutation;
 const context=vm.createContext({window:win,document:doc,navigator:{userAgent:ios?"iPhone":"Chrome",platform:"",maxTouchPoints:0},MutationObserver:class{constructor(fn){mutation=fn;}observe(){}},requestAnimationFrame:fn=>frames.push(fn)});
 vm.runInContext(fix+"\ninstallIOSChatViewport();",context);
 const flush=()=>{while(frames.length)frames.shift()();};
 return {properties,classes,list,input,main,vv,win,doc,focus:()=>{doc.activeElement=input;listeners.focusin({target:input});flush();},viewport:(h,y,event="resize")=>{vv.height=h;vv.offsetTop=y;viewportListeners[event]();flush();},exit:()=>{main.firstElementChild={classList:{contains:()=>false}};mutation();flush();}};
}
test("iOS keyboard resize and viewport pan keep a fixed chat in the visible area",()=>{
 const s=simulate();assert.equal(s.properties.get("--chat-viewport-height"),"852px");assert(s.classes.has("relay-ios-chat"));assert(!s.classes.has("relay-ios-keyboard"));
 s.focus();s.viewport(480,0);assert.equal(s.properties.get("--chat-viewport-height"),"480px");assert(s.classes.has("relay-ios-keyboard"));assert.equal(s.list.scrollTop,2500);
 s.list.scrollTop=10;s.viewport(480,140,"scroll");assert.equal(s.properties.get("--relay-chat-top"),"140px");assert.equal(s.list.scrollTop,2500);
 s.doc.activeElement=null;s.viewport(852,0);assert(!s.classes.has("relay-ios-keyboard"));assert.equal(s.properties.get("--relay-chat-top"),"0px");
 s.exit();assert(!s.classes.has("relay-ios-chat"));assert(!s.properties.has("--chat-viewport-height"));assert(!s.properties.has("--relay-chat-top"));
});
test("chat keyboard correction does not force-scroll a user reading history without focus",()=>{
 const s=simulate();s.list.scrollTop=91;s.viewport(810,0);assert.equal(s.list.scrollTop,91);
});
test("Android native and desktop web keep their existing viewport behavior",()=>{
 for(const options of [{native:true},{ios:false}]){const s=simulate(options);assert(!s.classes.has("relay-ios-chat"));assert.equal(s.properties.size,0);}
});
