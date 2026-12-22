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

class CallController {
 constructor(api,config,hooks={}){
  this.api=api;this.cfg=config;this.hooks=hooks;this.active=null;this.peers=new Map();this.stream=null;this.videoTrack=null;this.cameraTrack=null;this.filterPipe=null;this.pendingFilterPipe=null;this.filter="none";this.audioTrack=null;this.timer=null;this.ticking=false;this.lastSignal=0;this.lastBeat=0;this.muted=false;this.speaker=true;this.facing="user";this.startedAt=0;this.joining=false;this.videoBusy=false;this.shareTrack=null;this.resumeBusy=false;this.ownerMutes=new Set();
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
   try{stream=await navigator.mediaDevices.getUserMedia({audio,video:wantsVideo?this.videoConstraints():false});}
   catch(e){if(!wantsVideo)throw e;stream=await navigator.mediaDevices.getUserMedia({audio,video:false});}
   if(!stream.getAudioTracks().length)throw Error("Microphone unavailable");
  }catch(e){stream?.getTracks().forEach(t=>t.stop());try{await this.api.rpc("leave_call",{p_call:id,p_state:"declined"});}catch{}throw new Error("Allow the microphone to join a call.");}
  finally{this.joining=false;}
  if(this.api.session?.user?.id!==userId){stream.getTracks().forEach(t=>t.stop());throw Error("Session changed.");}
  this.active={id,conversation,mode,userId,generation:crypto.randomUUID()};try{if(navigator.audioSession)navigator.audioSession.type="play-and-record";}catch{}this.stream=stream;this.audioTrack=stream.getAudioTracks()[0];this.audioTrack.enabled=true;this.videoTrack=stream.getVideoTracks()[0]||null;this.cameraTrack=this.videoTrack;this.filter="none";this.muted=false;this.ownerMutes.clear();this.speaker=mode==="video";this.lastSignal=0;this.lastBeat=0;this.startedAt=Date.now();this.signalSince=new Date(this.startedAt-30000).toISOString();
  if(this.cameraTrack)this.watchCamera(this.cameraTrack);
  this.watchAudio(this.audioTrack);
  try{
   await this.beat();this.native(true);this.hooks.change?.();this.hooks.local?.(stream);if(wantsVideo&&!this.videoTrack)this.hooks.error?.(new Error("Camera unavailable. Voice is connected; turn video on when ready."));this.timer=setInterval(()=>void this.tick(),800);void this.tick();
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
 async signal(other,payload){
  if(!this.active||!this.validPeer(other)||this.api.session?.user?.id!==this.uid)return;
  await this.api.insert("call_signals",{call_id:this.active.id,sender:this.uid,receiver:other,payload},{returning:false});
 }
 peer(other){
  if(!this.active||!this.validPeer(other))return null;
  if(this.peers.has(other))return this.peers.get(other);
  const pc=new RTCPeerConnection({iceServers:this.cfg.iceServers||[]});
  const state={pc,other,stream:new MediaStream(),offerer:this.uid<other,offerId:null,remoteOfferId:null,legacy:false,pendingIce:[],videoSender:null,audioSender:null,restartTimer:null,restarts:0,hadConnection:false,queue:Promise.resolve(),offerAt:0,requestAt:0,createdAt:Date.now(),lastRequestId:null,lastAnswer:null,localIce:[],iceTimer:null};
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
  const s=this.peer(row.sender);if(!s)return;const pc=s.pc,p=row.payload||{};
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
 async tick(){
  if(!this.active||this.ticking)return;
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
  }catch(e){if(this.active===active)this.hooks.error?.(e);}finally{this.ticking=false;}
 }
 applyOwnerMutes(rows){const before=this.ownerMutes;const next=new Set(rows.map(m=>m.user_id));if(before.size===next.size&&[...before].every(id=>next.has(id)))return;this.ownerMutes=next;if(next.has(this.uid)&&!this.muted){this.muted=true;if(this.audioTrack)this.audioTrack.enabled=false;this.announceCamera();this.hooks.error?.(new Error("Your microphone was muted by the call moderator."));}
  // Clearing a restriction never turns the microphone back on.
  this.hooks.local?.(this.stream);for(const s of this.peers.values())this.hooks.remote?.(s.other,s.stream,this.peerStatus(s));
 }
 async setOwnerMute(target,on){if(!this.active||target===this.uid||!this.peers.has(target))throw Error("This participant is unavailable.");const call=this.active.id;if(on)await this.api.insert("call_owner_mutes",{call_id:call,user_id:target},{returning:false});else await this.api.delete("call_owner_mutes",{call_id:"eq."+call,user_id:"eq."+target});if(this.active?.id===call){const next=new Set(this.ownerMutes);if(on)next.add(target);else next.delete(target);this.applyOwnerMutes([...next].map(user_id=>({user_id})));}}
 toggleMute(){if(!this.audioTrack)return false;if(this.ownerMutes.has(this.uid)){this.hooks.error?.(new Error("The call moderator has muted your microphone."));return true;}this.muted=!this.muted;this.audioTrack.enabled=!this.muted;this.announceCamera();return this.muted;}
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
 reconnect(){for(const s of this.peers.values()){if(this.peerStatus(s)==="connected")continue;clearTimeout(s.restartTimer);s.restartTimer=null;s.restarts=0;if(s.offerer)this.enqueuePeer(s,()=>this.makeOffer(s,true));else this.requestOffer(s);}void this.tick();}
 watchAudio(track){track.onended=()=>{if(this.active&&this.audioTrack===track){this.hooks.error?.(new Error("Microphone disconnected. Tap Enable audio to restore."));if(!global.document?.hidden)void this.resumeMedia();}};track.onunmute=()=>{if(this.active&&this.audioTrack===track)this.hooks.local?.(this.stream);};track.onmute=()=>{if(global.document?.hidden)return;setTimeout(()=>{if(this.active&&this.audioTrack===track&&track.muted&&!global.document?.hidden)void this.resumeMedia();},1000);};}
 async replaceSenders(kind,track){
  await Promise.allSettled([...this.peers.values()].map(async s=>{
   const sender=s[kind+"Sender"];if(!sender||!this.isCurrent(s))return;
   try{await sender.replaceTrack(track);}catch{if(this.isCurrent(s)){if(this.peerStatus(s)==="connected"){if(s.offerer)this.enqueuePeer(s,()=>this.makeOffer(s,true));else this.requestOffer(s);}else this.scheduleRecovery(s);}}
  }));
 }
 async resumeMedia(){
  if(!this.active||this.resumeBusy)return;
  this.resumeBusy=true;const id=this.active.id;
  try{
   try{if(navigator.audioSession)navigator.audioSession.type="play-and-record";}catch{}
   void this.tick();
   if(!this.audioTrack||this.audioTrack.readyState==="ended"||this.audioTrack.muted){
    const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false}),next=media.getAudioTracks()[0];
    if(!next||this.active?.id!==id){media.getTracks().forEach(t=>t.stop());return;}
    next.enabled=!this.muted&&!this.ownerMutes.has(this.uid);const old=this.audioTrack;
    if(old)this.stream.removeTrack(old);this.audioTrack=next;this.stream.addTrack(next);this.watchAudio(next);
    this.hooks.local?.(this.stream);await this.replaceSenders("audio",next);old?.stop();
    if(this.active?.id!==id){next.stop();return;}this.announceCamera();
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
  const old=this.active;this.active=null;this.heartbeatJob=null;clearInterval(this.timer);this.timer=null;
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
