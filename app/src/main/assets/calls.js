/* Relay foreground WebRTC mesh: authenticated database signaling, no media recording. */
(function(global){
"use strict";
class CallController {
 constructor(api,config,hooks={}){
  this.api=api;this.cfg=config;this.hooks=hooks;this.active=null;this.peers=new Map();this.stream=null;this.videoTrack=null;this.audioTrack=null;this.timer=null;this.ticking=false;this.lastSignal=0;this.lastBeat=0;this.muted=false;this.speaker=true;this.facing="user";this.startedAt=0;this.joining=false;this.videoBusy=false;
 }
 get uid(){return this.api.session?.user?.id;}
 async start(conversation,mode){
  if(this.active||this.joining)throw new Error("You're already in a call.");
  const id=await this.api.rpc("start_call",{p_conversation:conversation,p_mode:mode});
  await this.join(id,conversation,mode,false);
 }
 async join(id,conversation,mode,incoming=true){
  if(this.active)throw new Error("You're already in a call.");
  if(!navigator.mediaDevices?.getUserMedia||!global.RTCPeerConnection)throw new Error("This device does not support WebRTC calls.");
  let stream;this.joining=true;this.facing="user";
  const audio={echoCancellation:{ideal:true},noiseSuppression:{ideal:true},autoGainControl:{ideal:true}};
  const wantsVideo=mode==="video"&&!incoming;
  try{
   try{stream=await navigator.mediaDevices.getUserMedia({audio,video:wantsVideo?this.videoConstraints():false});}
   catch(e){if(!wantsVideo)throw e;stream=await navigator.mediaDevices.getUserMedia({audio,video:false});}
   if(!stream.getAudioTracks().length)throw Error("Microphone unavailable");
  }catch(e){stream?.getTracks().forEach(t=>t.stop());try{await this.api.rpc("leave_call",{p_call:id,p_state:"declined"});}catch{}throw new Error("Allow the microphone to join a call.");}
  finally{this.joining=false;}
  this.active={id,conversation,mode};this.stream=stream;this.audioTrack=stream.getAudioTracks()[0];this.audioTrack.enabled=true;this.videoTrack=stream.getVideoTracks()[0]||null;this.muted=false;this.speaker=mode==="video";this.lastSignal=0;this.lastBeat=0;this.startedAt=Date.now();
  if(this.videoTrack)this.watchVideo(this.videoTrack);
  this.audioTrack.onended=()=>{if(this.active)this.hooks.error?.(new Error("Microphone disconnected. Rejoin to restore audio."));};
  try{
   await this.beat();this.native(true);this.hooks.change?.();this.hooks.local?.(stream);if(wantsVideo&&!this.videoTrack)this.hooks.error?.(new Error("Camera unavailable. Voice is connected; turn video on when ready."));await this.tick();this.timer=setInterval(()=>void this.tick(),1000);
  }catch(e){await this.leave();throw e;}
 }
 async beat(){
  if(!this.active)return;
  const id=this.active.id;
  if(this.v2!==false){
   try{await this.api.rpc("join_call",{p_call:id});this.v2=true;this.lastBeat=Date.now();return;}
   catch(e){const m=String(e.message||"");if(this.v2||!/join_call|schema cache|PGRST202|\(404\)/i.test(m))throw new Error(/ended|row-level/i.test(m)?"This call has ended.":m);this.v2=false;}
  }
  try{await this.api.insert("call_members",{call_id:id,user_id:this.uid,state:"joined",heartbeat:new Date().toISOString()},{upsert:true,conflict:"call_id,user_id",returning:false});}
  catch(e){throw new Error(/row-level/i.test(String(e.message))?"This call has ended.":e.message);}
  this.lastBeat=Date.now();
 }
 async signal(other,payload){
  if(!this.active)return;
  await this.api.insert("call_signals",{call_id:this.active.id,sender:this.uid,receiver:other,payload},{returning:false});
 }
 peer(other){
  if(this.peers.has(other))return this.peers.get(other);
  const pc=new RTCPeerConnection({iceServers:this.cfg.iceServers||[]});
  const state={pc,other,stream:new MediaStream(),makingOffer:false,ignoreOffer:false,isSettingRemoteAnswerPending:false,polite:this.uid>other,pendingIce:[],videoSender:null,restartTimer:null,restarts:0,hadConnection:false};
  this.peers.set(other,state);
  if(this.audioTrack)pc.addTrack(this.audioTrack,this.stream);
  // Establish a video transceiver even for audio calls, allowing opt-in camera later.
  const trans=pc.addTransceiver(this.videoTrack||"video",{direction:"sendrecv",...(this.videoTrack?{streams:[this.stream]}:{})});state.videoSender=trans.sender;
  pc.onicecandidate=e=>{if(e.candidate)this.signal(other,{candidate:e.candidate.toJSON()}).catch(err=>this.hooks.error?.(err));};
  pc.onnegotiationneeded=async()=>{
   try{state.makingOffer=true;await pc.setLocalDescription();await this.signal(other,{description:pc.localDescription.toJSON()});}
   catch(e){if(pc.signalingState!=="closed")this.hooks.error?.(e);}finally{state.makingOffer=false;}
  };
  pc.ontrack=e=>{
   if(!state.stream.getTracks().some(t=>t.id===e.track.id))state.stream.addTrack(e.track);
   e.track.onmute=()=>this.hooks.remote?.(other,state.stream,this.peerStatus(state));
   e.track.onunmute=()=>this.hooks.remote?.(other,state.stream,this.peerStatus(state));
   e.track.onended=()=>{state.stream.removeTrack(e.track);this.hooks.remote?.(other,state.stream,this.peerStatus(state));};
   this.hooks.remote?.(other,state.stream,this.peerStatus(state));
  };
  pc.onconnectionstatechange=pc.oniceconnectionstatechange=()=>this.onPeerState(state);
  this.hooks.remote?.(other,state.stream,"connecting");
  return state;
 }
 async ingest(row){
  if(!this.active||row.receiver!==this.uid||row.sender===this.uid)return;
  const state=this.peer(row.sender),pc=state.pc,p=row.payload||{};
  if(p.description&&(p.description.type==="offer"||p.description.type==="answer")){
   const readyForOffer=!state.makingOffer&&(pc.signalingState==="stable"||state.isSettingRemoteAnswerPending);
   const collision=p.description.type==="offer"&&!readyForOffer;
   state.ignoreOffer=!state.polite&&collision;if(state.ignoreOffer)return;
   try{
    state.isSettingRemoteAnswerPending=p.description.type==="answer";
    await pc.setRemoteDescription(p.description);state.isSettingRemoteAnswerPending=false;
    for(const ice of state.pendingIce.splice(0)){try{await pc.addIceCandidate(ice);}catch{}}
    if(p.description.type==="offer"){await pc.setLocalDescription();await this.signal(row.sender,{description:pc.localDescription.toJSON()});}
   }catch(e){state.isSettingRemoteAnswerPending=false;if(pc.signalingState!=="closed")this.hooks.error?.(e);}
  }else if(p.candidate){
   if(state.ignoreOffer)return;
   if(!pc.remoteDescription){state.pendingIce.push(p.candidate);return;}
   try{await pc.addIceCandidate(p.candidate);}catch(e){if(!state.ignoreOffer)console.warn("Candidate rejected");}
  }
 }
 async tick(){
  if(!this.active||this.ticking)return;
  this.ticking=true;const current=this.active.id;
  try{
   if(Date.now()-this.lastBeat>6000){try{await this.beat();}catch(e){const reachable=await this.api.get("calls",{id:"eq."+current,select:"id"});if(!reachable?.length){await this.leave(false);return;}throw e;}}
   const [call,members,signals]=await Promise.all([
    this.api.get("calls",{id:"eq."+current,select:"id"}),
    this.api.get("call_members",{call_id:"eq."+current,state:"eq.joined",heartbeat:"gte."+new Date(Date.now()-45000).toISOString(),select:"user_id"}),
    this.api.get("call_signals",{call_id:"eq."+current,receiver:"eq."+this.uid,id:"gt."+this.lastSignal,order:"id.asc",limit:"100",select:"id,sender,receiver,payload"})
   ]);
   if(!this.active||this.active.id!==current)return;
   if(!call?.length){await this.leave(false);return;}
   const remote=new Set((members||[]).map(m=>m.user_id).filter(id=>id!==this.uid));
   for(const id of remote)this.peer(id);
   for(const [id,s] of this.peers)if(!remote.has(id)){clearTimeout(s.restartTimer);s.pc.close();this.peers.delete(id);this.hooks.remove?.(id);}
   for(const row of signals||[]){this.lastSignal=Math.max(this.lastSignal,Number(row.id));if(remote.has(row.sender))await this.ingest(row);}
   this.hooks.participants?.(remote.size+1);
  }catch(e){this.hooks.error?.(e);}finally{this.ticking=false;}
 }
 toggleMute(){if(!this.audioTrack)return false;this.muted=!this.muted;this.audioTrack.enabled=!this.muted;return this.muted;}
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
  if(status==="connected"){s.hadConnection=true;s.restarts=0;clearTimeout(s.restartTimer);s.restartTimer=null;}
  this.hooks.remote?.(s.other,s.stream,status);
  if((status==="failed"||status==="disconnected")&&!s.restartTimer&&s.restarts<2){
   s.restartTimer=setTimeout(()=>{s.restartTimer=null;if(!this.active||this.peers.get(s.other)!==s||this.peerStatus(s)==="connected")return;s.restarts++;try{s.pc.restartIce();}catch(e){this.hooks.error?.(e);}},status==="failed"?500:4000);
  }
  if(status==="failed"&&s.restarts>=2)this.hooks.error?.(new Error("Connection failed. Try reconnecting or another network."));
 }
 reconnect(){for(const s of this.peers.values()){clearTimeout(s.restartTimer);s.restartTimer=null;s.restarts=0;try{s.pc.restartIce();}catch(e){this.hooks.error?.(e);}}}
 videoConstraints(){return {facingMode:{ideal:this.facing},width:{ideal:960},height:{ideal:720},frameRate:{ideal:24,max:30}};}
 watchVideo(track){track.onended=()=>{if(this.videoTrack===track){this.videoTrack=null;this.stream?.removeTrack(track);this.hooks.local?.(this.stream);}};}
 async replaceVideo(track){
  const old=this.videoTrack;this.videoTrack=track||null;
  if(old)this.stream.removeTrack(old);
  if(track){this.stream.addTrack(track);this.watchVideo(track);}
  const results=await Promise.allSettled([...this.peers.values()].map(s=>s.videoSender.replaceTrack(track)));
  if(old)old.stop();
  if(results.some(x=>x.status==="rejected")){this.reconnect();this.hooks.error?.(new Error("Video is reconnecting."));}
  this.hooks.local?.(this.stream);
 }
 async toggleVideo(){
  if(!this.active||this.videoBusy)return false;
  this.videoBusy=true;const id=this.active.id;
  try{
   if(this.videoTrack){await this.replaceVideo(null);return false;}
   const stream=await navigator.mediaDevices.getUserMedia({video:this.videoConstraints(),audio:false}),track=stream.getVideoTracks()[0];
   if(!track||this.active?.id!==id){stream.getTracks().forEach(t=>t.stop());return false;}
   await this.replaceVideo(track);return true;
  }finally{this.videoBusy=false;}
 }
 async flipCamera(){
  if(!this.active||!this.videoTrack||this.videoBusy)return false;
  this.videoBusy=true;const id=this.active.id;this.facing=this.facing==="user"?"environment":"user";
  try{await this.replaceVideo(null);const stream=await navigator.mediaDevices.getUserMedia({video:this.videoConstraints(),audio:false}),track=stream.getVideoTracks()[0];if(!track||this.active?.id!==id){stream.getTracks().forEach(t=>t.stop());return false;}await this.replaceVideo(track);return true;}
  finally{this.videoBusy=false;}
 }
 native(on){
  const n=global.RelayNative;if(!n)return;
  try{if(on&&n.callActive)n.callActive(JSON.stringify({id:this.active.id,mode:this.active.mode,title:this.hooks.title?.(this.active)||"Relay call"}));else if(!on&&n.callEnded)n.callEnded();}catch{}
 }
 setSpeaker(on){this.speaker=on;try{global.RelayNative?.setSpeaker?.(on);}catch{}return on;}
 async decline(id){await this.api.rpc("leave_call",{p_call:id,p_state:"declined"});}
 async leave(notify=true){
  const old=this.active;this.active=null;clearInterval(this.timer);this.timer=null;
  for(const s of this.peers.values()){clearTimeout(s.restartTimer);s.pc.close();}this.peers.clear();
  for(const t of this.stream?.getTracks()||[])t.stop();this.stream=null;this.videoTrack=null;this.audioTrack=null;this.startedAt=0;
  if(old)this.native(false);
  if(notify&&old){try{await this.api.rpc("leave_call",{p_call:old.id,p_state:"left"});}catch{}}
  this.hooks.change?.();
 }
}
global.RelayCalls=CallController;
})(window);
