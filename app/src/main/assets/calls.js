/* Relay foreground WebRTC mesh: authenticated database signaling, no media recording. */
(function(global){
"use strict";
class CallController {
 constructor(api,config,hooks={}){
  this.api=api;this.cfg=config;this.hooks=hooks;this.active=null;this.peers=new Map();this.stream=null;this.videoTrack=null;this.audioTrack=null;this.timer=null;this.ticking=false;this.lastSignal=0;this.lastBeat=0;this.muted=false;this.speaker=true;
 }
 get uid(){return this.api.session?.user?.id;}
 async start(conversation,mode){
  if(this.active)throw new Error("You're already in a call.");
  const id=await this.api.rpc("start_call",{p_conversation:conversation,p_mode:mode});
  await this.join(id,conversation,mode,false);
 }
 async join(id,conversation,mode,incoming=true){
  if(this.active)throw new Error("You're already in a call.");
  if(!navigator.mediaDevices?.getUserMedia||!global.RTCPeerConnection)throw new Error("This device does not support WebRTC calls.");
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:mode==="video"&&!incoming?{facingMode:"user"}:false});}
  catch(e){try{await this.api.rpc("leave_call",{p_call:id,p_state:"declined"});}catch{}throw new Error("Allow the microphone (and camera for video) to join a call.");}
  this.active={id,conversation,mode};this.stream=stream;this.audioTrack=stream.getAudioTracks()[0];this.videoTrack=stream.getVideoTracks()[0]||null;this.muted=false;this.speaker=mode==="video";this.lastSignal=0;this.lastBeat=0;
  try{
   await this.beat();this.native(true);this.hooks.change?.();this.hooks.local?.(stream);await this.tick();this.timer=setInterval(()=>void this.tick(),1000);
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
  const state={pc,other,stream:new MediaStream(),makingOffer:false,ignoreOffer:false,polite:this.uid>other,pendingIce:[],videoSender:null};
  this.peers.set(other,state);
  if(this.audioTrack)pc.addTrack(this.audioTrack,this.stream);
  // Establish a video transceiver even for audio calls, allowing opt-in camera later.
  const trans=pc.addTransceiver("video",{direction:"sendrecv"});state.videoSender=trans.sender;
  if(this.videoTrack)state.videoSender.replaceTrack(this.videoTrack).catch(()=>{});
  pc.onicecandidate=e=>{if(e.candidate)this.signal(other,{candidate:e.candidate.toJSON()}).catch(err=>this.hooks.error?.(err));};
  pc.onnegotiationneeded=async()=>{
   try{state.makingOffer=true;await pc.setLocalDescription();await this.signal(other,{description:pc.localDescription.toJSON()});}
   catch(e){if(pc.signalingState!=="closed")this.hooks.error?.(e);}finally{state.makingOffer=false;}
  };
  pc.ontrack=e=>{
   if(!state.stream.getTracks().some(t=>t.id===e.track.id))state.stream.addTrack(e.track);
   e.track.onmute=()=>this.hooks.remote?.(other,state.stream,pc.connectionState);
   e.track.onunmute=()=>this.hooks.remote?.(other,state.stream,pc.connectionState);
   this.hooks.remote?.(other,state.stream,pc.connectionState);
  };
  pc.onconnectionstatechange=()=>{this.hooks.remote?.(other,state.stream,pc.connectionState);if(pc.connectionState==="failed"){this.hooks.error?.(new Error("A peer couldn't connect. This network may need a TURN server."));}};
  this.hooks.remote?.(other,state.stream,"connecting");
  return state;
 }
 async ingest(row){
  if(!this.active||row.receiver!==this.uid||row.sender===this.uid)return;
  const state=this.peer(row.sender),pc=state.pc,p=row.payload||{};
  if(p.description&&(p.description.type==="offer"||p.description.type==="answer")){
   const collision=p.description.type==="offer"&&(state.makingOffer||pc.signalingState!=="stable");
   state.ignoreOffer=!state.polite&&collision;if(state.ignoreOffer)return;
   try{
    if(collision&&state.polite&&pc.signalingState==="have-local-offer")await pc.setLocalDescription({type:"rollback"});
    await pc.setRemoteDescription(p.description);
    for(const ice of state.pendingIce.splice(0)){try{await pc.addIceCandidate(ice);}catch{}}
    if(p.description.type==="offer"){await pc.setLocalDescription();await this.signal(row.sender,{description:pc.localDescription.toJSON()});}
   }catch(e){if(pc.signalingState!=="closed")this.hooks.error?.(e);}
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
   if(Date.now()-this.lastBeat>6000)await this.beat();
   const [call,members,signals]=await Promise.all([
    this.api.get("calls",{id:"eq."+current,select:"id"}),
    this.api.get("call_members",{call_id:"eq."+current,state:"eq.joined",heartbeat:"gte."+new Date(Date.now()-45000).toISOString(),select:"user_id"}),
    this.api.get("call_signals",{call_id:"eq."+current,receiver:"eq."+this.uid,id:"gt."+this.lastSignal,order:"id.asc",limit:"100",select:"id,sender,receiver,payload"})
   ]);
   if(!this.active||this.active.id!==current)return;
   if(!call?.length){await this.leave(false);return;}
   const remote=new Set((members||[]).map(m=>m.user_id).filter(id=>id!==this.uid));
   for(const id of remote)this.peer(id);
   for(const [id,s] of this.peers)if(!remote.has(id)){s.pc.close();this.peers.delete(id);this.hooks.remove?.(id);}
   for(const row of signals||[]){this.lastSignal=Math.max(this.lastSignal,Number(row.id));if(remote.has(row.sender))await this.ingest(row);}
   this.hooks.participants?.(remote.size+1);
  }catch(e){this.hooks.error?.(e);}finally{this.ticking=false;}
 }
 toggleMute(){if(!this.audioTrack)return false;this.muted=!this.muted;this.audioTrack.enabled=!this.muted;return this.muted;}
 async toggleVideo(){
  if(!this.active)return false;
  if(this.videoTrack){const track=this.videoTrack;this.videoTrack=null;for(const s of this.peers.values())await s.videoSender.replaceTrack(null);this.stream.removeTrack(track);track.stop();this.hooks.local?.(this.stream);return false;}
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user"},audio:false});
  const track=stream.getVideoTracks()[0];this.videoTrack=track;this.stream.addTrack(track);for(const s of this.peers.values())await s.videoSender.replaceTrack(track);this.hooks.local?.(this.stream);return true;
 }
 native(on){
  const n=global.RelayNative;if(!n)return;
  try{if(on&&n.callActive)n.callActive(JSON.stringify({id:this.active.id,mode:this.active.mode,title:this.hooks.title?.(this.active)||"Relay call"}));else if(!on&&n.callEnded)n.callEnded();}catch{}
 }
 setSpeaker(on){this.speaker=on;try{global.RelayNative?.setSpeaker?.(on);}catch{}return on;}
 async decline(id){await this.api.rpc("leave_call",{p_call:id,p_state:"declined"});}
 async leave(notify=true){
  const old=this.active;this.active=null;clearInterval(this.timer);this.timer=null;
  for(const s of this.peers.values())s.pc.close();this.peers.clear();
  for(const t of this.stream?.getTracks()||[])t.stop();this.stream=null;this.videoTrack=null;this.audioTrack=null;
  if(old)this.native(false);
  if(notify&&old){try{await this.api.rpc("leave_call",{p_call:old.id,p_state:"left"});}catch{}}
  this.hooks.change?.();
 }
}
global.RelayCalls=CallController;
})(window);
