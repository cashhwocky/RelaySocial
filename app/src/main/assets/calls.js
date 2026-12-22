/* Relay foreground WebRTC mesh: authenticated database signaling, no media recording. */
(function(global){
"use strict";
// Locally rendered costume props. No images or landmarks leave this device apart
// from the normal outgoing video. FaceDetector is optional; centered props are
// the fallback on browsers without it.
const CALL_FILTERS=Object.freeze(["none","cat","clown","party","alien"]);
function propStar(g,x,y,r,color){
 g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.48:r;const px=x+Math.cos(a)*k,py=y+Math.sin(a)*k;i?g.lineTo(px,py):g.moveTo(px,py);}g.closePath();g.fillStyle=color;g.fill();
}
function drawCallProps(g,kind,box){
 if(kind==="none"||!box)return;
 const {x,y,width:w,height:h}=box;g.save();g.translate(x+w/2,y+h/2);g.scale(w,h);g.lineCap="round";g.lineJoin="round";
 const circle=(x,y,r,c)=>{g.beginPath();g.ellipse(x,y,r,r*.82,0,0,Math.PI*2);g.fillStyle=c;g.fill();};
 const line=(x1,y1,x2,y2,c,width=.025)=>{g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=c;g.lineWidth=width;g.stroke();};
 const ear=(x,dir)=>{g.beginPath();g.moveTo(x-.18,-.35);g.lineTo(x+dir*.055,-.84);g.lineTo(x+.18,-.35);g.closePath();g.fillStyle="#583341";g.fill();g.strokeStyle="#fff0dd";g.lineWidth=.018;g.stroke();g.beginPath();g.moveTo(x-.095,-.43);g.lineTo(x+dir*.049,-.7);g.lineTo(x+.095,-.43);g.closePath();g.fillStyle="#ff9bae";g.fill();};
 if(kind==="cat"){
  ear(-.32,-1);ear(.32,1);circle(0,.12,.075,"#ff86a6");
  for(const dir of [-1,1])for(let i=0;i<3;i++)line(dir*.13,.16+i*.065,dir*.56,.1+i*.13,"#fff4ec",.018);
 }else if(kind==="clown"){
  circle(0,.13,.13,"#ff365b");circle(-.033,.09,.035,"#ffbbc4");
  for(const dir of [-1,1]){circle(dir*.34,.2,.075,"#ffb640");propStar(g,dir*.28,-.22,.13,"#ffe064");}
  g.fillStyle="#41e4c1";g.beginPath();g.moveTo(-.05,.57);g.lineTo(-.27,.45);g.lineTo(-.27,.71);g.closePath();g.fill();g.beginPath();g.moveTo(.05,.57);g.lineTo(.27,.45);g.lineTo(.27,.71);g.closePath();g.fill();circle(0,.57,.07,"#ff6da8");
 }else if(kind==="party"){
  line(-.14,-.1,.14,-.1,"#fff9d7",.045);propStar(g,-.25,-.1,.245,"#ffca42");propStar(g,.25,-.1,.245,"#d19bff");
  circle(-.25,-.1,.095,"#392047");circle(.25,-.1,.095,"#392047");
  for(let i=0;i<6;i++){const a=Math.PI+i*Math.PI/5;propStar(g,Math.cos(a)*.67,Math.sin(a)*.65,.06,i%2?"#67f5c9":"#ff9dbb");}
 }else if(kind==="alien"){
  line(-.25,-.45,-.4,-.76,"#77eb67",.055);line(.25,-.45,.4,-.76,"#77eb67",.055);circle(-.4,-.76,.10,"#b6ff78");circle(.4,-.76,.1,"#b6ff78");
  for(const dir of [-1,1]){circle(dir*.25,-.12,.225,"#76ec83");circle(dir*.25,-.12,.155,"#183a3a");circle(dir*.28,-.18,.055,"#d9ffcd");}
  circle(0,.16,.06,"#89f8b5");
 }
 g.restore();
}
class CallFilterPipeline {
 constructor(raw,kind){this.raw=raw;this.kind=kind;this.face=null;this.detecting=false;this.closed=false;this.detector=null;this.lastDetect=0;}
 async start(){
  const video=this.video=document.createElement("video"),canvas=this.canvas=document.createElement("canvas");
  if(typeof canvas.captureStream!=="function")throw Error("Live filters aren’t supported on this device.");
  video.className="relay-filter-source";video.muted=true;video.playsInline=true;video.autoplay=true;video.setAttribute("aria-hidden","true");video.srcObject=new MediaStream([this.raw]);document.body.appendChild(video);
  try{
   await video.play();
   if(!video.videoWidth||!video.videoHeight)await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{video.removeEventListener("loadeddata",ready);reject(Error("Camera filter could not start."));},2200);const ready=()=>{clearTimeout(timer);resolve();};video.addEventListener("loadeddata",ready,{once:true});if(video.readyState>=2&&video.videoWidth)ready();});
   if(this.closed||this.raw.readyState==="ended"||!video.videoWidth)throw Error("Camera filter could not start.");
   const scale=Math.min(1,720/Math.max(video.videoWidth,video.videoHeight));canvas.width=Math.max(2,Math.round(video.videoWidth*scale/2)*2);canvas.height=Math.max(2,Math.round(video.videoHeight*scale/2)*2);
   this.g=canvas.getContext("2d",{alpha:false});if(!this.g)throw Error("Camera effects are unavailable.");
   if(typeof global.FaceDetector==="function"){try{this.detector=new global.FaceDetector({fastMode:true,maxDetectedFaces:1});}catch{}}
   this.draw();
   this.output=canvas.captureStream(18).getVideoTracks()[0];if(!this.output)throw Error("Camera effects are unavailable.");
   this.timer=setInterval(()=>this.draw(),56);
   return this.output;
  }catch(e){this.dispose();throw e;}
 }
 draw(){
  if(this.closed||this.video.readyState<2||this.raw.readyState==="ended")return;
  const {canvas,g,video}=this,w=canvas.width,h=canvas.height;
  // Preserve the camera framing; costume props track a detected face when supported.
  g.drawImage(video,0,0,w,h);
  if(this.detector&&!this.detecting&&Date.now()-this.lastDetect>250){
   this.detecting=true;this.lastDetect=Date.now();
   Promise.resolve().then(()=>this.detector?.detect(video)).then(faces=>{const b=faces?.[0]?.boundingBox;if(!this.closed)this.face=b?{x:b.x*w/video.videoWidth,y:b.y*h/video.videoHeight,width:b.width*w/video.videoWidth,height:b.height*h/video.videoHeight}:null;}).catch(()=>{this.detector=null;this.face=null;}).finally(()=>{this.detecting=false;});
  }
  const fw=Math.min(w*.52,h*.48),fh=fw*1.2;
  const face=this.face||{x:(w-fw)/2,y:h*.46-fh/2,width:fw,height:fh};
  if(this.kind!=="none")drawCallProps(g,this.kind,face);
 }
 dispose(){if(this.closed)return;this.closed=true;clearInterval(this.timer);if(this.output)this.output.stop();if(this.video){this.video.pause();this.video.srcObject=null;this.video.remove();}this.face=null;this.detector=null;}
}

// A socket only wakes the existing authenticated REST signaling reader. It never
// creates a peer from an unsolicited event or bypasses the database's RLS checks.
class CallSignalWake {
 constructor(api,active,wake){
  this.api=api;this.active=active;this.wake=wake;this.ref=0;this.ready=false;this.closed=false;this.delay=1000;this.topic="realtime:relay-call-"+active.id+"-"+active.userId;
 }
 send(event,payload,topic=this.topic){if(this.ws?.readyState!==1)return null;const ref=String(++this.ref);this.ws.send(JSON.stringify({topic,event,payload,ref,join_ref:topic===this.topic?this.joinRef:null}));return ref;}
 start(){
  if(this.closed||this.ws||!this.api.url||!this.api.key||!this.api.session?.access_token||typeof global.WebSocket!=="function")return;
  let url;try{url=new URL(this.api.url);if(url.protocol!=="https:")return;url.protocol="wss:";url.pathname="/realtime/v1/websocket";url.search=new URLSearchParams({apikey:this.api.key,vsn:"1.0.0"}).toString();}catch{return;}
  let ws;try{ws=new global.WebSocket(url.toString());}catch{return;}this.ws=ws;this.lastHeartbeat=0;this.lastHeartbeatAck=true;
  ws.onopen=()=>{if(this.closed||this.ws!==ws)return;this.token=this.api.session?.access_token;this.joinRef=String(this.ref+1);
   this.send("phx_join",{config:{broadcast:{ack:false,self:false},presence:{enabled:false},private:false,postgres_changes:[
    {event:"INSERT",schema:"public",table:"call_signals",filter:"receiver=eq."+this.active.userId},
    {event:"INSERT",schema:"public",table:"call_members",filter:"call_id=eq."+this.active.id},
    {event:"UPDATE",schema:"public",table:"call_members",filter:"call_id=eq."+this.active.id}
   ]},access_token:this.token});
   this.heartbeat=setInterval(()=>{if(this.ws!==ws||this.closed)return;const token=this.api.session?.access_token;if(!token||this.api.session?.user?.id!==this.active.userId){this.stop();return;}if(this.lastHeartbeat&&!this.lastHeartbeatAck&&Date.now()-this.lastHeartbeat>=19000){ws.close();return;}if(token!==this.token){this.token=token;this.send("access_token",{access_token:token});}this.lastHeartbeat=Date.now();this.lastHeartbeatAck=false;this.heartbeatRef=this.send("heartbeat",{},"phoenix");},20000);
  };
  ws.onmessage=e=>{if(this.closed||this.ws!==ws)return;let msg;try{msg=JSON.parse(e.data);}catch{return;}
   if(msg.topic==="phoenix"&&msg.ref===this.heartbeatRef&&msg.event==="phx_reply"){this.lastHeartbeatAck=true;return;}
   if(msg.topic!==this.topic)return;
   if(msg.event==="phx_reply"&&msg.ref===this.joinRef){if(msg.payload?.status==="ok"){this.ready=true;this.delay=1000;this.wake();}else ws.close();return;}
   if(msg.event==="postgres_changes"){const data=msg.payload?.data;
    if(data?.schema==="public"&&((data.table==="call_signals"&&data.record?.call_id===this.active.id&&data.record?.receiver===this.active.userId)||(data.table==="call_members"&&data.record?.call_id===this.active.id)))this.wake();
   }
   if(msg.event==="phx_error"||msg.event==="phx_close")ws.close();
  };
  ws.onerror=()=>{try{ws.close();}catch{}};
  ws.onclose=()=>{if(this.ws!==ws)return;this.ws=null;this.ready=false;clearInterval(this.heartbeat);if(!this.closed){this.retry=setTimeout(()=>this.start(),this.delay);this.delay=Math.min(15000,this.delay*2);}};
 }
 refresh(){if(this.closed)return;const ws=this.ws;this.ws=null;this.ready=false;clearTimeout(this.retry);clearInterval(this.heartbeat);this.lastHeartbeat=0;try{ws?.close();}catch{}this.start();}
 stop(){this.closed=true;clearTimeout(this.retry);clearInterval(this.heartbeat);const ws=this.ws;this.ws=null;this.ready=false;try{ws?.close();}catch{}}
}

class CallController {
 constructor(api,config,hooks={}){
  this.api=api;this.cfg=config;this.hooks=hooks;this.active=null;this.peers=new Map();this.stream=null;this.videoTrack=null;this.cameraTrack=null;this.filterPipe=null;this.pendingFilterPipe=null;this.filter="none";this.audioTrack=null;this.timer=null;this.ticking=false;this.lastSignal=0;this.lastBeat=0;this.muted=false;this.speaker=true;this.facing="user";this.startedAt=0;this.joining=false;this.videoBusy=false;this.shareTrack=null;this.resumeBusy=false;this.ownerMutes=new Set();this.iceServers=this.cfg.iceServers||[];this.retiredGenerations=new Map();this.lastTickAt=0;this.tickPending=false;
 }
 get uid(){return this.active?.userId||this.api.session?.user?.id;}
 isCurrent(s){return !!this.active&&this.peers.get(s.other)===s&&s.pc.signalingState!=="closed";}
 validPeer(id){return typeof id==="string"&&id.length>0&&id!==this.uid;}
 async start(conversation,mode){
  if(this.active||this.joining)throw new Error("You're already in a call.");
  const id=await this.api.rpc("start_call",{p_conversation:conversation,p_mode:mode});
  await this.join(id,conversation,mode,false);
 }
 async join(id,conversation,mode,incoming=true){
  if(this.active||this.joining)throw new Error("You're already in a call.");
  if(!navigator.mediaDevices?.getUserMedia||!global.RTCPeerConnection)throw new Error("This device does not support WebRTC calls.");
  const userId=this.api.session?.user?.id;if(!userId)throw Error("Sign in again.");
  let stream;this.joining=true;this.facing="user";
  const audio={echoCancellation:{ideal:true},noiseSuppression:{ideal:true},autoGainControl:{ideal:true}};
  const wantsVideo=mode==="video"&&!incoming;
  try{
   this.isBot=!!this.botStream;
   if(this.botStream){stream=this.botStream;this.botStream=null;}
   else{try{stream=await navigator.mediaDevices.getUserMedia({audio,video:wantsVideo?this.videoConstraints():false});}
   catch(e){if(!wantsVideo)throw e;stream=await navigator.mediaDevices.getUserMedia({audio,video:false});}}
   if(!stream.getAudioTracks().length)throw Error("Microphone unavailable");
  }catch(e){stream?.getTracks().forEach(t=>t.stop());try{await this.api.rpc("leave_call",{p_call:id,p_state:"declined"});}catch{}throw new Error("Allow the microphone to join a call.");}
  finally{this.joining=false;}
  if(this.api.session?.user?.id!==userId){stream.getTracks().forEach(t=>t.stop());throw Error("Session changed.");}
  this.active={id,conversation,mode,userId,generation:crypto.randomUUID()};try{if(navigator.audioSession)navigator.audioSession.type="play-and-record";}catch{}this.stream=stream;this.audioTrack=stream.getAudioTracks()[0];this.audioTrack.enabled=true;this.videoTrack=stream.getVideoTracks()[0]||null;this.cameraTrack=this.videoTrack;this.filter="none";this.muted=false;this.ownerMutes.clear();this.speaker=mode==="video";this.lastSignal=0;this.lastBeat=0;this.startedAt=Date.now();this.retiredGenerations.clear();this.iceServers=this.cfg.iceServers||[];this.tickPending=false;this.lastTickAt=0;this.signalSince=new Date(this.startedAt-30000).toISOString();
  if(this.cameraTrack)this.watchCamera(this.cameraTrack);
  this.watchAudio(this.audioTrack);
  try{
   await this.beat();const active=this.active;void this.loadIceServers(active);this.signalWake=new CallSignalWake(this.api,active,()=>void this.tick(true));this.signalWake.start();this.native(true);this.hooks.change?.();this.hooks.local?.(stream);if(wantsVideo&&!this.videoTrack)this.hooks.error?.(new Error("Camera unavailable. Voice is connected; turn video on when ready."));this.timer=setInterval(()=>void this.tick(),800);void this.tick(true);
  }catch(e){await this.leave();throw e;}
 }
 async beat(){
  if(!this.active)return;
  const active=this.active,id=active.id;if(this.api.session?.user?.id!==this.uid)throw Error("Sign in again.");
  if(this.v2!==false){
   try{await this.api.rpc("join_call",{p_call:id});this.v2=true;if(this.active===active)this.lastBeat=Date.now();return;}
   catch(e){const m=String(e.message||"");if(this.v2||!/join_call|schema cache|PGRST202|\(404\)/i.test(m))throw new Error(/ended|row-level/i.test(m)?"This call has ended.":m);this.v2=false;}
  }
  if(this.active!==active)return;
  try{await this.api.insert("call_members",{call_id:id,user_id:this.uid,state:"joined",heartbeat:new Date().toISOString()},{upsert:true,conflict:"call_id,user_id",returning:false});}
  catch(e){throw new Error(/row-level/i.test(String(e.message))?"This call has ended.":e.message);}
  if(this.active===active)this.lastBeat=Date.now();
 }
 async loadIceServers(active=this.active){
  if(!active||this.active!==active)return;
  try{
   const result=await this.api.rpc("relay_call_ice_servers",{p_call:active.id});
   if(this.active!==active||!Array.isArray(result?.iceServers))return;
   const servers=result.iceServers.filter(x=>x&&Array.isArray(x.urls)&&x.urls.length&&x.urls.every(u=>typeof u==="string"&&/^turns?:[^\s]+$/i.test(u))&&typeof x.username==="string"&&typeof x.credential==="string");
   if(!servers.length)return;
   this.iceServers=[...(this.cfg.iceServers||[]),...servers];this.turnAvailable=true;
   for(const s of this.peers.values())try{s.pc.setConfiguration({...s.pc.getConfiguration(),iceServers:this.iceServers});if(this.peerStatus(s)!=="connected"){s.restarts=0;this.scheduleRecovery(s);}}catch{}
   clearTimeout(this.iceRefresh);const expires=Number(result.expiresAt)*1000;if(Number.isFinite(expires))this.iceRefresh=setTimeout(()=>void this.loadIceServers(active),Math.max(30000,expires-Date.now()-600000));
  }catch{/* A configured relay is optional. Keep direct calling available. */}
 }
 async signal(other,payload){
  if(!this.active||!this.validPeer(other)||this.api.session?.user?.id!==this.uid)return;
  const generation=this.active.generation,remote=this.peers.get(other)?.remoteGeneration;
  await this.api.insert("call_signals",{call_id:this.active.id,sender:this.uid,receiver:other,payload:{...payload,...(generation?{generation}:{}),...(remote&&!payload.hello?{targetGeneration:remote}:{})}},{returning:false});
 }
 peer(other,remoteGeneration=null){
  if(!this.active||!this.validPeer(other))return null;
  if(this.peers.has(other))return this.peers.get(other);
  const pc=new RTCPeerConnection({iceServers:this.iceServers||this.cfg.iceServers||[]});
  const state={pc,other,remoteGeneration,stream:new MediaStream(),offerer:this.uid<other,offerId:null,remoteOfferId:null,legacy:false,pendingIce:[],videoSender:null,audioSender:null,restartTimer:null,restarts:0,hadConnection:false,queue:Promise.resolve(),offerAt:0,requestAt:0,createdAt:Date.now(),lastRequestId:null,lastAnswer:null,localIce:[],iceTimer:null};
  this.peers.set(other,state);
  // The offerer reserves media sections in a fixed order. The answerer binds offered transceivers.
  if(state.offerer){state.audioSender=pc.addTransceiver(this.audioTrack||"audio",{direction:"sendrecv",...(this.audioTrack?{streams:[this.stream]}:{})}).sender;
  state.videoSender=pc.addTransceiver(this.videoTrack||"video",{direction:"sendrecv",...(this.videoTrack?{streams:[this.stream]}:{})}).sender;}
  pc.onicecandidate=e=>{if(e.candidate&&this.isCurrent(state)){
   // Send ICE individually for compatibility with older Relay versions.
   this.signal(other,{candidate:e.candidate.toJSON(),negotiation:state.offerId||state.remoteOfferId}).catch(()=>{});
  }};
  // Creating two offers at once caused incompatible m-line ordering on WebKit.
  pc.onnegotiationneeded=()=>{if(state.offerer&&!state.offerId)this.enqueuePeer(state,()=>this.makeOffer(state));};
  pc.ontrack=e=>{
   if(!this.isCurrent(state))return;
   for(const old of state.stream.getTracks())if(old.kind===e.track.kind&&old.id!==e.track.id)state.stream.removeTrack(old);
   if(!state.stream.getTracks().some(t=>t.id===e.track.id))state.stream.addTrack(e.track);
   e.track.onmute=()=>{if(this.isCurrent(state))this.hooks.remote?.(other,state.stream,this.peerStatus(state));};
   e.track.onunmute=()=>{if(this.isCurrent(state))this.hooks.remote?.(other,state.stream,this.peerStatus(state));};
   e.track.onended=()=>{if(this.isCurrent(state)){state.stream.removeTrack(e.track);this.hooks.remote?.(other,state.stream,this.peerStatus(state));}};
   this.hooks.remote?.(other,state.stream,this.peerStatus(state));
  };
  pc.onconnectionstatechange=pc.oniceconnectionstatechange=()=>this.onPeerState(state);
  this.hooks.remote?.(other,state.stream,"connecting");
  if(this.active.generation)void this.signal(other,{hello:true}).catch(()=>{});
  if(state.offerer)this.enqueuePeer(state,()=>this.makeOffer(state));
  else this.requestOffer(state);
  this.announceCamera(state);
  return state;
 }
 enqueuePeer(s,fn){
  const work=s.queue.then(async()=>{if(this.active&&this.peers.get(s.other)===s&&s.pc.signalingState!=="closed")await fn();});
  s.queue=work.catch(()=>{if(this.active&&this.peers.get(s.other)===s)this.scheduleRecovery(s);});return s.queue;
 }
 requestOffer(s){if(!this.isCurrent(s))return;s.requestAt=Date.now();void this.signal(s.other,{requestOffer:true,requestId:crypto.randomUUID(),restart:true}).catch(()=>{});}
 async makeOffer(s,restart=false){
  if(!s.offerer||!this.isCurrent(s))return;
  const pc=s.pc;
  if(pc.signalingState==="have-local-offer"){if(!restart)return;await pc.setLocalDescription({type:"rollback"});}
  if(pc.signalingState!=="stable")return;
  if(s.offerId&&!restart)return;
  for(const [sender,track] of [[s.audioSender,this.audioTrack],[s.videoSender,this.videoTrack]]){
   if(sender&&sender.track!==track)try{await sender.replaceTrack(track||null);}catch{}
  }
  if(!this.isCurrent(s))return;
  s.offerId=crypto.randomUUID();s.remoteOfferId=null;s.offerAt=Date.now();s.pendingIce=[]; 
  const offer=await pc.createOffer(restart?{iceRestart:true}:undefined);if(!this.isCurrent(s))return;await pc.setLocalDescription(offer);
  if(!this.isCurrent(s))return;await this.signal(s.other,{description:pc.localDescription.toJSON(),negotiation:s.offerId});
 }
 async flushIce(s,id){const rows=s.pendingIce.splice(0);for(const item of rows){if(item.id&&id&&item.id!==id)continue;try{await s.pc.addIceCandidate(item.candidate);}catch{}}}
 async ingest(row){
  if(!this.active||row.receiver!==this.uid||row.sender===this.uid)return;
  let s=this.peer(row.sender);if(!s)return;const p=row.payload||{};
  if(p.targetGeneration&&this.active.generation&&p.targetGeneration!==this.active.generation)return;
  if(typeof p.generation==="string"&&p.generation.length<=64){
   const retired=this.retiredGenerations.get(row.sender)||new Set();
   if(retired.has(p.generation))return;
   if(s.remoteGeneration&&s.remoteGeneration!==p.generation){
    // Only the explicit hello establishes a new peer after a device reload.
    // A late candidate or answer from a superseded connection cannot reset it.
    if(p.hello!==true)return;
    retired.add(s.remoteGeneration);this.retiredGenerations.set(row.sender,retired);
    this.removePeer(row.sender);s=this.peer(row.sender,p.generation);if(!s)return;
   }else s.remoteGeneration=p.generation;
  }
  if(p.hello===true)return;
  const pc=s.pc;
  if(typeof p.react==="string"){this.hooks.react?.(row.sender,p.react.slice(0,8));return;}
  if(typeof p.cam==="boolean"){s.stream.camOff=!p.cam;s.stream.sharing=p.sharing===true;if(typeof p.micMuted==="boolean")s.stream.micMuted=p.micMuted;this.hooks.remote?.(row.sender,s.stream,this.peerStatus(s));return;}
  return this.enqueuePeer(s,async()=>{
   if(p.requestOffer===true){
    if(!s.offerer||p.requestId&&p.requestId===s.lastRequestId)return;
    s.lastRequestId=p.requestId||null;
    if(!s.offerId||Date.now()-s.offerAt>3500&&(this.peerStatus(s)!=="connected"||p.restart===true))await this.makeOffer(s,!!s.offerId);
    else if(pc.signalingState==="have-local-offer"&&pc.localDescription)await this.signal(s.other,{description:pc.localDescription.toJSON(),negotiation:s.offerId});
    return;
   }
   const d=p.description,id=typeof p.negotiation==="string"?p.negotiation:null;
   if(d?.type==="offer"){
    if(s.offerer)return; // The other endpoint is responsible for all offers.
    if(pc.signalingState!=="stable")return;
    if(id&&id===s.remoteOfferId){if(s.lastAnswer)await this.signal(s.other,{description:s.lastAnswer,negotiation:id});return;}
    s.remoteOfferId=id;s.legacy=!id;s.lastAnswer=null;
    await pc.setRemoteDescription(d);
    // Bind local tracks to the offered m-lines instead of creating extra answerer sections.
    for(const t of pc.getTransceivers()){
     const kind=t.receiver.track.kind,track=kind==="audio"?this.audioTrack:kind==="video"?this.videoTrack:null;
     if(kind!=="audio"&&kind!=="video")continue;
     t.direction="sendrecv";await t.sender.replaceTrack(track||null);
     if(kind==="audio")s.audioSender=t.sender;else s.videoSender=t.sender;
    }
    await this.flushIce(s,id);
    await pc.setLocalDescription(await pc.createAnswer());
    if(!this.isCurrent(s))return;s.lastAnswer=pc.localDescription.toJSON();await this.signal(row.sender,{description:s.lastAnswer,negotiation:id});return;
   }
   if(d?.type==="answer"){
    if(!s.offerer||pc.signalingState!=="have-local-offer"||(id&&id!==s.offerId))return;
    await pc.setRemoteDescription(d);s.remoteOfferId=s.offerId;await this.flushIce(s,s.offerId);return;
   }
   if(p.candidate){
    const expected=s.offerer?s.offerId:s.remoteOfferId;
    if(!pc.remoteDescription||(id&&id!==expected)||(s.offerer&&pc.signalingState==="have-local-offer")){
     if(s.pendingIce.length<128)s.pendingIce.push({candidate:p.candidate,id});return;
    }
    try{await pc.addIceCandidate(p.candidate);}catch{}
   }
  });
 }
 scheduleRecovery(s){
  if(!this.isCurrent(s)||s.restartTimer)return;
  if(s.restarts>=4){this.hooks.error?.(new Error("A participant still cannot connect. Try another network or Reconnect."));return;}
  const delay=this.peerStatus(s)==="failed"?250:1500;
  s.restartTimer=setTimeout(()=>{s.restartTimer=null;if(!this.isCurrent(s)||this.peerStatus(s)==="connected")return;s.restarts++;
   if(s.offerer)this.enqueuePeer(s,()=>this.makeOffer(s,true));else this.requestOffer(s);
  },delay);
 }
 removePeer(id){const s=this.peers.get(id);if(!s)return;this.peers.delete(id);clearTimeout(s.restartTimer);s.pc.ontrack=null;s.pc.onconnectionstatechange=null;s.pc.oniceconnectionstatechange=null;s.pc.onicecandidate=null;s.pc.onnegotiationneeded=null;s.pc.close();this.hooks.remove?.(id);}
 keepMember(m){
  const age=Date.now()-Date.parse(m.heartbeat||0),peer=this.peers.get(m.user_id);
  // An explicitly departed member is absent from the joined-only response.
  if(peer&&this.peerStatus(peer)==="connected")return true;
  return Number.isFinite(age)&&age<180000;
 }
 async tick(wake=false){
  if(!this.active)return;
  if(this.ticking){if(wake)this.tickPending=true;return;}
  if(!wake&&this.signalWake?.ready&&this.peers.size&&[...this.peers.values()].every(s=>this.peerStatus(s)==="connected")&&Date.now()-this.lastTickAt<2400)return;
  this.lastTickAt=Date.now();
  const active=this.active,current=active.id;
  if(this.api.session?.user?.id!==this.uid){await this.leave(false);return;}
  this.ticking=true;
  try{
   // Never queue signaling behind the heartbeat request.
   if(Date.now()-this.lastBeat>8000&&!this.heartbeatJob){const job=this.beat().catch(()=>{});this.heartbeatJob=job;void job.finally(()=>{if(this.heartbeatJob===job)this.heartbeatJob=null;});}
   const [call,members,signals,ownerMutes]=await Promise.all([
    this.api.get("calls",{id:"eq."+current,select:"id"}),
    this.api.get("call_members",{call_id:"eq."+current,state:"eq.joined",select:"user_id,heartbeat"}),
    this.api.get("call_signals",{call_id:"eq."+current,receiver:"eq."+this.uid,id:"gt."+this.lastSignal,created_at:"gte."+this.signalSince,order:"id.asc",limit:"200",select:"id,sender,receiver,payload"}),
    this.api.get("call_owner_mutes",{call_id:"eq."+current,select:"user_id"}).catch(()=>null)
   ]);
   if(this.active!==active)return;
   if(!Array.isArray(call)||!Array.isArray(members)||!Array.isArray(signals))throw Error("Call connection interrupted. Retrying.");
   if(!call.length){await this.leave(false);return;}
   if(Array.isArray(ownerMutes))this.applyOwnerMutes(ownerMutes);
   const remote=new Set(members.filter(m=>this.validPeer(m.user_id)&&this.keepMember(m)).map(m=>m.user_id));
   for(const id of remote)this.peer(id);
   for(const id of this.peers.keys())if(!remote.has(id))this.removePeer(id);
   // Serialize SDP per pair, not the whole group: one slow peer cannot block another.
   const groups=new Map();
   for(const row of signals){this.lastSignal=Math.max(this.lastSignal,Number(row.id));if(!remote.has(row.sender))continue;let rows=groups.get(row.sender);if(!rows)groups.set(row.sender,rows=[]);rows.push(row);}
   await Promise.all([...groups.values()].map(async rows=>{for(const row of rows){if(this.active!==active)return;await this.ingest(row);}}));
   if(this.active!==active)return;
   for(const s of this.peers.values())if(this.peerStatus(s)!=="connected"&&Date.now()-Math.max(s.offerAt,s.requestAt,s.createdAt)>6500)this.scheduleRecovery(s);
   this.hooks.participants?.(remote.size+1);
  }catch(e){if(this.active===active)this.hooks.error?.(e);}finally{this.ticking=false;if(this.active===active&&this.tickPending){this.tickPending=false;void this.tick(true);}}
 }
 applyOwnerMutes(rows){const before=this.ownerMutes;const next=new Set(rows.map(m=>m.user_id));if(before.size===next.size&&[...before].every(id=>next.has(id)))return;this.ownerMutes=next;if(next.has(this.uid)&&!this.muted){this.muted=true;if(this.audioTrack)this.audioTrack.enabled=false;this.announceCamera();this.hooks.error?.(new Error("Your microphone was muted by the owner. Tap Unmute to speak again."));}
  // Clearing a restriction never turns the microphone back on.
  this.hooks.local?.(this.stream);for(const s of this.peers.values())this.hooks.remote?.(s.other,s.stream,this.peerStatus(s));
 }
 async setOwnerMute(target,on){if(!this.active||target===this.uid||!this.peers.has(target))throw Error("This participant is unavailable.");const call=this.active.id;if(on)await this.api.insert("call_owner_mutes",{call_id:call,user_id:target},{returning:false});else await this.api.delete("call_owner_mutes",{call_id:"eq."+call,user_id:"eq."+target});if(this.active?.id===call){const next=new Set(this.ownerMutes);if(on)next.add(target);else next.delete(target);this.applyOwnerMutes([...next].map(user_id=>({user_id})));}}
 async kickPeer(target){if(!this.active||target===this.uid||!this.peers.has(target))throw Error("Participant is unavailable.");const active=this.active;await this.api.rpc("kick_call_member",{p_call:active.id,p_user:target});if(this.active===active){this.removePeer(target);void this.tick(true);}}
 async toggleMute(){
  if(!this.active||!this.audioTrack)return false;const active=this.active;
  if(this.ownerMutes.has(this.uid)){
   await this.api.delete("call_owner_mutes",{call_id:"eq."+active.id,user_id:"eq."+this.uid});
   if(this.active!==active)return true;this.ownerMutes.delete(this.uid);this.muted=true;
  }
  this.muted=!this.muted;this.audioTrack.enabled=!this.muted;if(!this.muted&&(this.audioTrack.readyState==="ended"||this.audioTrack.muted))void this.resumeMedia();this.announceCamera();this.hooks.local?.(this.stream);return this.muted;
 }
 peerStatus(s){
  const pc=s.pc,ice=pc.iceConnectionState;
  if(pc.connectionState==="failed"||ice==="failed")return "failed";
  if(pc.connectionState==="disconnected"||ice==="disconnected")return "disconnected";
  if(pc.connectionState==="closed"||ice==="closed")return "closed";
  if(pc.connectionState==="connected"||(!pc.connectionState&&(ice==="connected"||ice==="completed")))return "connected";
  return "connecting";
 }
 onPeerState(s){
  if(!this.active||this.peers.get(s.other)!==s)return;
  const status=this.peerStatus(s);
  if(status==="connected"){if(!s.hadConnection)this.announceCamera(s);s.hadConnection=true;s.restarts=0;clearTimeout(s.restartTimer);s.restartTimer=null;}
  this.hooks.remote?.(s.other,s.stream,status);
  if(status==="failed"||status==="disconnected")this.scheduleRecovery(s);
  if(status==="failed"&&s.restarts>=3)this.hooks.error?.(new Error("Connection failed. Try reconnecting or another network."));
 }
 reconnect(){if(!this.turnAvailable)void this.loadIceServers();for(const s of this.peers.values()){if(this.peerStatus(s)==="connected")continue;clearTimeout(s.restartTimer);s.restartTimer=null;s.restarts=0;if(s.offerer)this.enqueuePeer(s,()=>this.makeOffer(s,true));else this.requestOffer(s);}void this.tick();}
 watchAudio(track){track.onended=()=>{if(this.active&&this.audioTrack===track){this.hooks.error?.(new Error("Microphone disconnected. Tap Enable audio to restore."));if(!global.document?.hidden)void this.resumeMedia();}};track.onunmute=()=>{if(this.active&&this.audioTrack===track)this.hooks.local?.(this.stream);};track.onmute=()=>{if(global.document?.hidden)return;setTimeout(()=>{if(this.active&&this.audioTrack===track&&track.muted&&!global.document?.hidden)void this.resumeMedia();},1000);};}
 async replaceSenders(kind,track){
  await Promise.allSettled([...this.peers.values()].map(async s=>{
   const sender=s[kind+"Sender"];if(!sender||!this.isCurrent(s))return;
   try{await sender.replaceTrack(track);}catch{if(this.isCurrent(s)){if(this.peerStatus(s)==="connected"){if(s.offerer)this.enqueuePeer(s,()=>this.makeOffer(s,true));else this.requestOffer(s);}else this.scheduleRecovery(s);}}
  }));
 }
 async resumeMedia(forceMic=false){
  if(!this.active||this.resumeBusy||this.isBot)return;
  this.resumeBusy=true;const active=this.active,id=active.id;
  try{
   try{if(navigator.audioSession)navigator.audioSession.type="play-and-record";}catch{}
   if(forceMic)this.signalWake?.refresh();void this.tick(true);
   if(!this.muted&&!this.ownerMutes.has(this.uid)&&(!this.audioTrack||this.audioTrack.readyState==="ended"||this.audioTrack.muted||forceMic)){
    const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false}),next=media.getAudioTracks()[0];
    if(!next||this.active!==active){media.getTracks().forEach(t=>t.stop());return;}
    next.enabled=!this.muted&&!this.ownerMutes.has(this.uid);const old=this.audioTrack;
    if(old)this.stream.removeTrack(old);this.audioTrack=next;this.stream.addTrack(next);this.watchAudio(next);
    this.hooks.local?.(this.stream);await this.replaceSenders("audio",next);old?.stop();
    if(this.active!==active){next.stop();return;}this.announceCamera();
   }
   for(const s of this.peers.values())if(this.peerStatus(s)!=="connected"){s.restarts=0;this.scheduleRecovery(s);}
  }catch(e){this.hooks.error?.(new Error("Audio interrupted. Tap Enable audio to reconnect."));}finally{this.resumeBusy=false;}
 }
 async toggleShare(){
  if(!this.active||this.videoBusy)return false;
  if(this.shareTrack){await this.stopShare();return false;}
  if(!navigator.mediaDevices?.getDisplayMedia)throw Error("Screen sharing is not supported by this browser. Desktop Relay supports sharing; you can watch a shared screen on mobile.");
  this.videoBusy=true;const id=this.active.id;let screen;
  try{
   screen=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});const track=screen.getVideoTracks()[0];
   if(!track||this.active?.id!==id){screen.getTracks().forEach(t=>t.stop());return false;}
   // Stop the camera when screen sharing begins; don't silently turn it back on.
   await this.replaceVideo(track);if(this.active?.id!==id){track.stop();return false;}
   this.stopFilter();this.cameraTrack?.stop();this.cameraTrack=null;this.shareTrack=track;this.announceCamera();
   track.onended=()=>{if(this.shareTrack===track)void this.stopShare().catch(()=>{});};this.hooks.local?.(this.stream);return true;
  }catch(e){screen?.getTracks().forEach(t=>t.stop());throw e;}finally{this.videoBusy=false;}
 }
 async stopShare(){const track=this.shareTrack;if(!track)return;await this.replaceVideo(null);this.shareTrack=null;track.stop();this.announceCamera();this.hooks.local?.(this.stream);}
 videoConstraints(){return {facingMode:{ideal:this.facing},width:{ideal:960},height:{ideal:720},frameRate:{ideal:24,max:30}};}
 watchCamera(track){track.onended=()=>{if(this.cameraTrack===track&&this.active){this.stopFilter();this.cameraTrack=null;void this.replaceVideo(null).catch(e=>this.hooks.error?.(e));}};}
 stopFilter(){this.pendingFilterPipe?.dispose();this.pendingFilterPipe=null;this.filterPipe?.dispose();this.filterPipe=null;this.filter="none";}
 async replaceVideo(track){
  if(!this.active||!this.stream)throw Error("The call has ended.");
  const active=this.active.id,old=this.videoTrack;
  if(old===track)return;
  this.videoTrack=track||null;
  if(old)this.stream.removeTrack(old);if(track)this.stream.addTrack(track);
  // Local preview updates instantly. A stale/disconnected sender can't roll back the camera for everyone.
  this.hooks.local?.(this.stream);
  await this.replaceSenders("video",track);
  if(this.active?.id===active){this.hooks.local?.(this.stream);this.announceCamera();}
 }
 sendReact(e){if(!this.active)return;for(const s of this.peers.values())void this.signal(s.other,{react:e}).catch(()=>{});this.hooks.react?.(this.uid,e);}
 announceCamera(only){const on=!!this.videoTrack;for(const s of this.peers.values())if(!only||s===only)void this.signal(s.other,{cam:on,sharing:!!this.shareTrack,micMuted:this.muted}).catch(()=>{});}
 async applyFilter(kind){
  if(!CALL_FILTERS.includes(kind))throw Error("Unknown filter.");
  if(!this.cameraTrack||!this.active)throw Error("Turn your camera on first.");
  const active=this.active.id,raw=this.cameraTrack,old=this.filterPipe;
  if(kind===this.filter)return;
  if(kind!=="none"&&old){old.kind=kind;this.filter=kind;this.hooks.local?.(this.stream);return;}
  if(kind==="none"){await this.replaceVideo(raw);if(this.active?.id!==active)return;this.stopFilter();this.hooks.local?.(this.stream);return;}
  const pipe=new CallFilterPipeline(raw,kind);this.pendingFilterPipe=pipe;
  try{
   const output=await pipe.start();
   if(this.active?.id!==active||this.cameraTrack!==raw){pipe.dispose();return;}
   await this.replaceVideo(output);
   if(this.active?.id!==active||this.cameraTrack!==raw){pipe.dispose();return;}
   this.filterPipe=pipe;this.filter=kind;this.hooks.local?.(this.stream);
  }catch(e){pipe.dispose();throw e;}finally{if(this.pendingFilterPipe===pipe)this.pendingFilterPipe=null;}
 }
 async setFilter(kind){
  if(this.videoBusy)return;
  this.videoBusy=true;try{await this.applyFilter(kind);}finally{this.videoBusy=false;}
 }
 async releaseCamera(){
  await this.replaceVideo(null);this.stopFilter();const raw=this.cameraTrack;this.cameraTrack=null;raw?.stop();
 }
 async acquireCamera(id){
  const stream=await navigator.mediaDevices.getUserMedia({video:this.videoConstraints(),audio:false}),track=stream.getVideoTracks()[0];
  if(!track||this.active?.id!==id){stream.getTracks().forEach(t=>t.stop());return false;}
  this.cameraTrack=track;this.watchCamera(track);
  try{await this.replaceVideo(track);if(this.active?.id!==id){track.stop();return false;}return true;}
  catch(e){if(this.cameraTrack===track)this.cameraTrack=null;track.stop();throw e;}
 }
 async toggleVideo(){
  if(!this.active||this.videoBusy)return false;
  if(this.shareTrack){await this.stopShare();return false;}
  this.videoBusy=true;const id=this.active.id;
  try{
   if(this.cameraTrack){await this.releaseCamera();this.hooks.local?.(this.stream);return false;}
   return await this.acquireCamera(id);
  }finally{this.videoBusy=false;}
 }
 async flipCamera(){
  if(!this.active||!this.cameraTrack||this.videoBusy)return false;
  this.videoBusy=true;const id=this.active.id,filter=this.filter,previous=this.facing;
  try{
   await this.releaseCamera();if(this.active?.id!==id)return false;this.facing=previous==="user"?"environment":"user";
   try{if(!await this.acquireCamera(id))return false;}catch(e){this.facing=previous;try{await this.acquireCamera(id);}catch{}throw e;}
   if(filter!=="none")try{await this.applyFilter(filter);}catch(e){this.hooks.error?.(e);}
   return true;
  }finally{this.videoBusy=false;}
 }
 native(on){
  const n=global.RelayNative;if(!n)return;
  try{if(on&&n.callActive)n.callActive(JSON.stringify({id:this.active.id,mode:this.active.mode,title:this.hooks.title?.(this.active)||"Relay call"}));else if(!on&&n.callEnded)n.callEnded();}catch{}
 }
 setSpeaker(on){this.speaker=on;try{global.RelayNative?.setSpeaker?.(on);}catch{}return on;}
 async decline(id){await this.api.rpc("leave_call",{p_call:id,p_state:"declined"});}
 async leave(notify=true){
  const old=this.active;this.active=null;this.heartbeatJob=null;this.signalWake?.stop();this.signalWake=null;clearTimeout(this.iceRefresh);this.turnAvailable=false;this.tickPending=false;clearInterval(this.timer);this.timer=null;
  for(const id of this.peers.keys())this.removePeer(id);this.peers.clear();this.ownerMutes.clear();
  this.stopFilter();this.shareTrack?.stop();this.shareTrack=null;const raw=this.cameraTrack;this.cameraTrack=null;raw?.stop();for(const t of this.stream?.getTracks()||[])t.stop();this.stream=null;this.videoTrack=null;this.audioTrack=null;this.startedAt=0;
  try{if(navigator.audioSession)navigator.audioSession.type="auto";}catch{}
  if(old)this.native(false);
  this.hooks.change?.();
  if(notify&&old){try{await this.api.rpc("leave_call",{p_call:old.id,p_state:"left"});}catch{}}
 }
}
global.RelayCalls=CallController;
})(window);
