"""Four-peer WebRTC integration test with synthetic microphone/camera and fake signaling.
No production network or users. Run CHROMIUM_PATH=/usr/bin/chromium python tests/call_mesh_browser.py.
"""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,headless=True,args=["--no-sandbox","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--autoplay-policy=no-user-gesture-required"])
    page=browser.new_page()
    page.route("https://relay-screenshot.test/**",lambda r:r.fulfill(status=200,content_type="text/html",body="<html><body>Relay synthetic call test</body></html>"))
    page.goto("https://relay-screenshot.test")
    page.add_script_tag(path=str(ROOT/"app/src/main/assets/calls.js"))
    results=page.evaluate("""async()=>{
      const ids=[1,2,3,4].map(n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'));
      const members=new Map(),signals=[],clients=new Map(),trackEvents=new Map();
      const sleep=ms=>new Promise(r=>setTimeout(r,ms));
      const call='00000000-0000-4000-8000-000000000099';
      const wait=async(fn,limit=25000)=>{const t=Date.now();while(Date.now()-t<limit){if(await fn())return;await sleep(200);}throw Error('Timed out waiting for media; '+JSON.stringify([...clients].map(([id,c])=>[id,[...c.peers].map(([k,s])=>[k,c.peerStatus(s),s.pc.signalingState,s.pc.iceConnectionState])])));}
      const newClient=id=>{
       const api={session:{user:{id}},rpc:async(name,params)=>{if(name==='join_call'){members.set(id,{user_id:id,heartbeat:new Date().toISOString()});return true;}if(name==='leave_call'){members.delete(id);return null;}},get:async(table,q)=>{
        if(table==='calls')return [{id:call}];
        if(table==='call_members')return [...members.values()];
        if(table==='call_signals')return signals.filter(s=>s.receiver===id&&s.id>+q.id.substring(3)).slice(0,200);
        return [];
       },insert:async(table,row)=>{if(table==='call_signals')signals.push({...row,id:signals.length+1});}};
       const c=new RelayCalls(api,{iceServers:[]},{remote:(other,stream,status)=>trackEvents.set(id+'|'+other,status)});clients.set(id,c);return c;
      };
      for(const id of ids)newClient(id);
      try{
       await Promise.all([...clients.values()].map(c=>c.join(call,'group','voice')));
       await wait(()=>[...clients.values()].every(c=>c.peers.size===3&&[...c.peers.values()].every(s=>c.peerStatus(s)==='connected'&&s.stream.getAudioTracks().length===1)));
       const first=clients.get(ids[0]),mic=first.audioTrack;
       await wait(async()=>{const stats=await Promise.all([...clients.values()].flatMap(c=>[...c.peers.values()].map(s=>s.pc.getStats())));return stats.every(report=>[...report.values()].some(r=>r.type==='inbound-rtp'&&r.kind==='audio'&&r.bytesReceived>0));},15000);
       for(let i=0;i<2;i++){
        await first.toggleVideo();
        if(!first.videoTrack||first.audioTrack!==mic||mic.readyState!=='live')throw Error('Camera toggle interrupted local microphone');
        await wait(async()=>{const stats=await Promise.all([...first.peers.values()].map(s=>s.pc.getStats()));return stats.every(report=>[...report.values()].some(r=>r.type==='outbound-rtp'&&r.kind==='video'&&r.bytesSent>0));},10000);
        await first.toggleVideo();
        if(first.videoTrack||first.audioTrack!==mic||mic.readyState!=='live')throw Error('Camera off interrupted local microphone');
       }
       if([...clients.values()].some(c=>c.peers.size!==3||c.peers.has(c.uid)))throw Error('Duplicate/self peer detected');
       await wait(async()=>{const stats=await Promise.all([...first.peers.values()].map(s=>s.pc.getStats()));return stats.every(report=>[...report.values()].some(r=>r.type==='outbound-rtp'&&r.kind==='audio'&&r.bytesSent>0));});
       // Simulate a suspended/killed client re-opening the same account without ending
       // the group call. Its peers must discard only the old generation.
       const returning=ids[2],old=clients.get(returning),oldPeer=first.peers.get(returning);
       await old.leave(false);await newClient(returning).join(call,'group','voice');
       await wait(()=>first.peers.get(returning)!==oldPeer&&[...clients.values()].every(c=>c.peers.size===3&&[...c.peers.values()].every(s=>c.peerStatus(s)==='connected'&&s.stream.getAudioTracks().length===1)),25000);
       await wait(async()=>{const stats=await Promise.all([...clients.values()].flatMap(c=>[...c.peers.values()].map(s=>s.pc.getStats())));return stats.every(report=>[...report.values()].some(r=>r.type==='inbound-rtp'&&r.kind==='audio'&&r.bytesReceived>0));},15000);
       return {rejoinedSameAccount:true,participants:clients.size,connectedPairs: [...clients.values()].reduce((n,c)=>n+c.peers.size,0)/2,allAudioReceived:true,cameraToggleCycles:2,microphonePreserved:true};
      }finally{await Promise.all([...clients.values()].map(c=>c.leave(false)));}
    }""")
    print(results)
    assert results["participants"]==4 and results["connectedPairs"]==6 and results["microphonePreserved"] and results["rejoinedSameAccount"]
    browser.close()
