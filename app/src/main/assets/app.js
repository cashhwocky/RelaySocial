(()=>{
"use strict";
const C=RelayCore, api=new C.Api(RELAY_CONFIG), $=id=>document.getElementById(id), app=$("app"), overlay=$("overlay"), esc=C.escapeHtml;
const I={
 bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',palette:'<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.5-1.3-2-1.3-3.3 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4c0-4-4-7-9-7Z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15.5" cy="7.5" r="1.2"/>',paw:'<circle cx="6" cy="10" r="2"/><circle cx="10" cy="5.5" r="2"/><circle cx="14" cy="5.5" r="2"/><circle cx="18" cy="10" r="2"/><path d="M12 11c-3 0-6 4-6 7a3 3 0 0 0 3 3c1.2 0 2-.6 3-.6s1.8.6 3 .6a3 3 0 0 0 3-3c0-3-3-7-6-7Z"/>',sparkle:'<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7ZM19 16c.2 1.4.9 2.1 2 2.3-1.1.2-1.8.9-2 2.3-.2-1.4-.9-2.1-2-2.3 1.1-.2 1.8-.9 2-2.3Z"/>',home:'<path d="M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10"/>',moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>',type:'<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 pin:'<path d="m15 3 6 6-4 2-2 6-3-3-6 6-2-2 6-6-3-3 6-2Z"/>',exchange:'<path d="M4 7h15l-4-4M19 7l-4 4M20 17H5l4-4M5 17l4 4"/>',chat:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-4a8.5 8.5 0 1 1 15-4.5Z"/><path d="M9 12h6"/>',users:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M17 3a4 4 0 0 1 0 8M22 21v-2a5 5 0 0 0-3-5"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',camera:'<path d="M4 6h4l2-3h4l2 3h4a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',photos:'<rect x="5" y="3" width="16" height="16" rx="3"/><path d="M3 7v12a3 3 0 0 0 3 3h12M7 16l5-5 3 3 2-2 4 4"/><circle cx="10" cy="8" r="1.5"/>',plus:'<path d="M12 4v16M4 12h16"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',edit:'<path d="M4 16v4h4L21 7l-4-4L4 16ZM14 6l4 4"/>',back:'<path d="m15 5-7 7 7 7"/>',chev:'<path d="m9 5 7 7-7 7"/>',phone:'<path d="M7 3h4l1 5-3 2a15 15 0 0 0 5 5l2-3 5 1v4a3 3 0 0 1-3 3A18 18 0 0 1 4 6a3 3 0 0 1 3-3Z"/>',video:'<rect x="3" y="5" width="13" height="14" rx="3"/><path d="m16 10 5-4v12l-5-4"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',send:'<path d="m3 3 18 9-18 9 4-9-4-9Z"/><path d="M7 12h14"/>',mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6"/>',image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m21 16-6-6L5 21"/>',check:'<path d="m5 12 4 4L19 6"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 9h18c0-1-3-1-3-9M10 21h4"/>',shield:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z"/><path d="m8 12 3 3 5-5"/>',personplus:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M18 7v8M14 11h8"/>',speaker:'<path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',end:'<path d="M3 15c0-5 4-8 9-8s9 3 9 8v3h-5v-4a9 9 0 0 0-8 0v4H3Z"/>',flip:'<path d="M3 8h13l-3-3M21 16H8l3 3M16 8l-3 3M8 16l3-3"/>',heart:'<path d="M20 8a5 5 0 0 0-8-4 5 5 0 0 0-8 4c0 5 8 11 8 11s8-6 8-11Z"/>',block:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',flag:'<path d="M5 22V3M5 4h12l-2 5 2 5H5"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m10 2-1 3-3 1-3-1-2 4 3 2v3l-3 2 2 4 3-1 3 1 1 3h4l1-3 3-1 3 1 2-4-3-2v-3l3-2-2-4-3 1-3-1-1-3Z"/>',logout:'<path d="M10 4H4v16h6M10 12h11m-4-4 4 4-4 4"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',trash:'<path d="M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',play:'<path d="m8 4 13 8-13 8Z"/>',smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14a4 4 0 0 0 8 0M9 9h.01M15 9h.01"/>',invite:'<path d="M10 14 14 10M8 6l2-2a5 5 0 0 1 7 7l-2 2M16 18l-2 2a5 5 0 0 1-7-7l2-2"/>'
};
const icon=(n,small=false)=>'<svg aria-hidden="true" class="icon'+(small?' small-icon':'')+'" viewBox="0 0 24 24">'+(I[n]||I.more)+'</svg>';
const btn=(action,label,i,cls="",val="")=>'<button type="button" class="iconbtn '+cls+'" data-action="'+action+'" data-id="'+esc(val)+'" aria-label="'+esc(label)+'">'+icon(i)+'</button>';
const uid=()=>api.session?.user?.id;
const relayMark=()=>'<span class="relay-mark" aria-hidden="true"></span>';
if(window.RelayNative)document.documentElement.classList.add("native-relay");else if("serviceWorker" in navigator&&location.hostname!=="relay-screenshot.test")navigator.serviceWorker.register("worker.js").catch(()=>{});
const PREF_DEFAULTS={callStyle:"full",dockStyle:"split",appStyle:"default",chatLayout:"thread",launch:"chats",haptics:true,motion:true,accent:"ember",base:"amoled",bubble:"round",compact:false,sparks:true,rings:true,textSize:"normal",receipts:true,typingList:true,typingNotifications:true,enterSend:true,rearFirst:false,mirrorSave:true,petMotion:true,chatBg:"none",bestEmoji:true};
const LAUNCH_TABS=[["activity","bell","Activity"],["clips","video","Clips"],["chats","chat","Chats"],["moments","clock","Stories"],["camera","camera","Camera"],["friends","users","Friends"],["profile","user","You"]];
let prefs=(()=>{try{return Object.assign({},PREF_DEFAULTS,JSON.parse(localStorage.getItem("relay-prefs")||"{}"));}catch{return {...PREF_DEFAULTS};}})();
if(!prefs.enterSendV2){prefs.enterSend=true;prefs.enterSendV2=true;try{localStorage.setItem("relay-prefs",JSON.stringify(prefs));}catch{}}
function launchTab(){return LAUNCH_TABS.some(t=>t[0]===prefs.launch)?prefs.launch:"chats";}
function applyPrefs(){const r=document.documentElement;r.dataset.accent=prefs.accent;r.dataset.base=prefs.base;r.dataset.bubble=prefs.bubble;r.dataset.chatLayout=prefs.chatLayout;r.dataset.call=["full","card","chat"].includes(prefs.callStyle)?prefs.callStyle:"full";const own=window.__relayOwner===true;r.dataset.dock=own?prefs.dockStyle:"split";r.dataset.style=own?prefs.appStyle:"default";r.classList.toggle("compact",!!prefs.compact);r.classList.toggle("reduce-motion",!prefs.motion);r.classList.toggle("large-text",prefs.textSize==="large");r.classList.toggle("no-sparks",!prefs.sparks);r.classList.toggle("still-pets",!prefs.petMotion);}
function setPref(k,v){prefs[k]=v;try{localStorage.setItem("relay-prefs",JSON.stringify(prefs));}catch{}applyPrefs();if(k==="typingNotifications"&&webNotificationsEnabled())void registerWebPush(false).catch(()=>{});}
applyPrefs();
function chatPref(cid){if(!cid)return {};try{return JSON.parse(localStorage.getItem("relay-chat-"+cid)||"{}");}catch{return {};}}
function setChatPref(cid,k,v){const o=chatPref(cid);if(v===""||v==null)delete o[k];else o[k]=v;try{localStorage.setItem("relay-chat-"+cid,JSON.stringify(o));}catch{toast("Couldn't save on this device.");}}
const state={tab:launchTab(),prevTab:"chats",authStage:"welcome",v2:true,sparks:new Map(),opens:[],views:[],unopened:new Set(),screenKey:"",view:"",authMode:"login",me:null,profiles:new Map(),friendships:[],blocks:[],conversations:[],members:[],messages:[],latest:new Map(),unread:new Map(),posts:[],reactions:[],calls:[],callMembers:[],chat:null,filter:"all",momentFilter:"all",avatarDraft:null,activePost:null,attachment:null,shareTargets:new Set(),shareMoment:false,mediaStream:null,facing:prefs.rearFirst?"environment":"user",recordMode:"photo",recorder:null,voiceRecorder:null,remoteStreams:new Map(),callReturn:null,loading:false,modal:"",poll:null,busy:false,lastChatKey:"",lastHomeKey:"",localCallStream:null,navDragging:false,avatarSection:"hairStyle"};
const display=p=>p?.display_name||p?.username||"Relay friend";
const profile=id=>state.profiles.get(id)||(id===uid()?state.me:null);
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=(n>>16)+amt,g=(n>>8&255)+amt,b=(n&255)+amt;r=Math.max(0,Math.min(255,r));g=Math.max(0,Math.min(255,g));b=Math.max(0,Math.min(255,b));return "#"+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1);}
let avSeq=0;
function avatarSvg(v){
 const sk=v.skin,skD=shade(sk,-28),hr=v.hair,hrD=shade(hr,-25),sh=v.shirt,shD=shade(sh,-30),bg=v.background,id="av"+(++avSeq);
 const face={round:'<ellipse cx="50" cy="46" rx="21" ry="23"/>',oval:'<ellipse cx="50" cy="46" rx="19" ry="25"/>',square:'<rect x="29" y="23" width="42" height="46" rx="15"/>',heart:'<path d="M29 40c0-12 9-19 21-19s21 7 21 19c0 14-9 28-21 30-12-2-21-16-21-30Z"/>'}[v.faceShape];
 const back={long:'<path d="M26 44c0-20 10-28 24-28s24 8 24 28v34H26Z" fill="'+hr+'"/>',braids:'<path d="M27 44v38M73 44v38" stroke="'+hr+'" stroke-width="9" stroke-linecap="round" stroke-dasharray="6 3"/>',ponytail:'<path d="M70 32c12 4 14 18 8 30" stroke="'+hr+'" stroke-width="10" fill="none" stroke-linecap="round"/>',afro:'<circle cx="50" cy="38" r="31" fill="'+hr+'"/>'}[v.hairStyle]||"";
 const front={wave:'<path d="M27 44c-1-17 9-25 23-25s25 8 23 25c-3-9-8-12-14-13-8 5-22 6-30 1-1 4-2 8-2 12Z" fill="'+hr+'"/>',crop:'<path d="M29 40c0-14 9-20 21-20s21 6 21 20c-5-6-12-8-21-8s-16 2-21 8Z" fill="'+hr+'"/>',bun:'<circle cx="50" cy="17" r="10" fill="'+hr+'"/><path d="M28 42c0-15 9-22 22-22s22 7 22 22c-6-7-13-10-22-10s-16 3-22 10Z" fill="'+hr+'"/>',curls:[[33,30],[41,23],[50,20],[59,23],[67,30],[30,39],[70,39]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="8" fill="'+hr+'"/>').join(""),side:'<path d="M27 46c0-20 10-27 24-27s22 9 22 21c-13 0-28-3-35-11-3 6-7 11-11 17Z" fill="'+hr+'"/>',buzz:'<path d="M30 38c1-12 9-17 20-17s19 5 20 17c-6-5-13-7-20-7s-14 2-20 7Z" fill="'+hr+'" opacity=".85"/>',long:'<path d="M28 44c0-16 9-24 22-24s22 8 22 24c-4-8-10-12-16-13-6 3-15 4-22 2-3 3-5 7-6 11Z" fill="'+hr+'"/>',afro:'',braids:'<path d="M28 42c0-15 9-22 22-22s22 7 22 22c-6-7-13-10-22-10s-16 3-22 10Z" fill="'+hr+'"/><path d="M50 21v10" stroke="'+hrD+'" stroke-width="1.5"/>',spiky:'<path d="M28 40l3-13 5 7 4-12 5 9 5-12 4 11 6-9 2 11 6-6-1 14c-6-6-13-8-21-8s-13 2-18 8Z" fill="'+hr+'"/>',ponytail:'<path d="M28 42c0-15 9-22 22-22s22 7 22 22c-6-7-13-10-22-10s-16 3-22 10Z" fill="'+hr+'"/>',bald:''}[v.hairStyle];
 const eyeY=48,ec=v.eyeColor;
 const eye=(x,w)=>({normal:'<ellipse cx="'+x+'" cy="'+eyeY+'" rx="2.6" ry="3" fill="'+ec+'"/><circle cx="'+(x+.8)+'" cy="'+(eyeY-1)+'" r=".8" fill="#fff"/>',happy:'<path d="M'+(x-3)+' '+(eyeY+1)+'q3-4 6 0" stroke="'+ec+'" stroke-width="2" fill="none" stroke-linecap="round"/>',wink:w?'<path d="M'+(x-3)+' '+eyeY+'h6" stroke="'+ec+'" stroke-width="2" stroke-linecap="round"/>':'<ellipse cx="'+x+'" cy="'+eyeY+'" rx="2.6" ry="3" fill="'+ec+'"/><circle cx="'+(x+.8)+'" cy="'+(eyeY-1)+'" r=".8" fill="#fff"/>',sleepy:'<path d="M'+(x-3)+' '+eyeY+'q3 3 6 0" stroke="'+ec+'" stroke-width="2" fill="none" stroke-linecap="round"/>',lashes:'<ellipse cx="'+x+'" cy="'+eyeY+'" rx="2.6" ry="3" fill="'+ec+'"/><path d="M'+(x-3.5)+' '+(eyeY-2.5)+'l-1.5-1.5M'+(x+3.5)+' '+(eyeY-2.5)+'l1.5-1.5" stroke="#1b1210" stroke-width="1.2" stroke-linecap="round"/><circle cx="'+(x+.8)+'" cy="'+(eyeY-1)+'" r=".8" fill="#fff"/>',wide:'<circle cx="'+x+'" cy="'+eyeY+'" r="4" fill="#fff"/><circle cx="'+x+'" cy="'+eyeY+'" r="2.4" fill="'+ec+'"/>'})[v.eyes];
 const brow={soft:'<path d="M38 41q4-2 8 0M54 41q4-2 8 0" stroke="'+hrD+'" stroke-width="1.6" fill="none" stroke-linecap="round"/>',bold:'<path d="M37 41.5q5-3 9-.5M54 41q4-2.5 9 .5" stroke="'+hrD+'" stroke-width="2.8" fill="none" stroke-linecap="round"/>',raised:'<path d="M38 39q4-4 8-1M54 40q4-3 8 1" stroke="'+hrD+'" stroke-width="1.8" fill="none" stroke-linecap="round"/>',none:''}[v.brows];
 const mouth={smile:'<path d="M43 57q7 6 14 0" stroke="#5a2a2a" stroke-width="2" fill="none" stroke-linecap="round"/>',grin:'<path d="M42 56q8 9 16 0Z" fill="#5a2a2a"/><path d="M44 57h12" stroke="#fff" stroke-width="2"/>',open:'<ellipse cx="50" cy="58" rx="4" ry="4.5" fill="#5a2a2a"/>',smirk:'<path d="M44 58q6 2 12-3" stroke="#5a2a2a" stroke-width="2" fill="none" stroke-linecap="round"/>',neutral:'<path d="M44 58h12" stroke="#5a2a2a" stroke-width="2" stroke-linecap="round"/>',tongue:'<path d="M42 56q8 7 16 0Z" fill="#5a2a2a"/><ellipse cx="50" cy="60.5" rx="3.5" ry="3" fill="#ff7d8f"/>'}[v.mouth];
 const fh={none:'',stubble:'<path d="M33 54c3 12 10 16 17 16s14-4 17-16c-4 5-10 7-17 7s-13-2-17-7Z" fill="'+hrD+'" opacity=".28"/>',mustache:'<path d="M42 54c3-2 6-2 8 0 2-2 5-2 8 0-2 3-6 3-8 1-2 2-6 2-8-1Z" fill="'+hr+'"/>',beard:'<path d="M31 50c1 16 9 22 19 22s18-6 19-22c-3 6-8 9-12 9-2-2-5-3-7-3s-5 1-7 3c-4 0-9-3-12-9Z" fill="'+hr+'"/>',goatee:'<path d="M45 62c1 5 3 7 5 7s4-2 5-7c-3 1-7 1-10 0Z" fill="'+hr+'"/>'}[v.facialHair];
 const gl={none:'',round:'<g fill="none" stroke="#1d1a24" stroke-width="1.8"><circle cx="42" cy="48" r="5.5"/><circle cx="58" cy="48" r="5.5"/><path d="M47.5 48h5"/></g>',square:'<g fill="none" stroke="#1d1a24" stroke-width="1.8"><rect x="35.5" y="43" width="12" height="10" rx="3"/><rect x="52.5" y="43" width="12" height="10" rx="3"/><path d="M47.5 47h5"/></g>',sunnies:'<g><rect x="34.5" y="43" width="13" height="10" rx="4" fill="#15121c"/><rect x="52.5" y="43" width="13" height="10" rx="4" fill="#15121c"/><path d="M47.5 47h5" stroke="#15121c" stroke-width="2"/><path d="M37 45l3 0" stroke="#fff6" stroke-width="1.5"/></g>',star:'<g fill="'+v.hatColor+'" stroke="#1d1a24" stroke-width="1"><path d="M42 41l2 4.5 5 .5-3.8 3.3 1.2 4.9-4.4-2.7-4.4 2.7 1.2-4.9L35 46l5-.5Z"/><path d="M58 41l2 4.5 5 .5-3.8 3.3 1.2 4.9-4.4-2.7-4.4 2.7 1.2-4.9L51 46l5-.5Z"/></g>'}[v.glasses];
 const hc=v.hatColor,hcD=shade(hc,-30);
 const hat={none:'',cap:'<path d="M27 37c0-13 10-20 23-20s23 7 23 20Z" fill="'+hc+'"/><path d="M50 35h30c3 0 3 5 0 5H50Z" fill="'+hcD+'"/><circle cx="50" cy="18" r="2" fill="'+hcD+'"/>',beanie:'<path d="M27 39c0-15 10-23 23-23s23 8 23 23Z" fill="'+hc+'"/><rect x="26" y="34" width="48" height="8" rx="4" fill="'+hcD+'"/><circle cx="50" cy="15" r="4.5" fill="'+hcD+'"/>',bucket:'<path d="M31 35c1-11 9-16 19-16s18 5 19 16Z" fill="'+hc+'"/><path d="M22 37h56l-6-5H28Z" fill="'+hcD+'"/>',headband:'<path d="M28 34q22-8 44 0" stroke="'+hc+'" stroke-width="5" fill="none" stroke-linecap="round"/>',crown:'<path d="M35 27l4-10 6 7 5-10 5 10 6-7 4 10Z" fill="#ffc93c" stroke="#d99a00" stroke-width="1"/>'}[v.hat];
 const ear={none:'',studs:'<circle cx="28.5" cy="55" r="1.8" fill="#ffd76a"/><circle cx="71.5" cy="55" r="1.8" fill="#ffd76a"/>',hoops:'<circle cx="28.5" cy="57" r="3.2" fill="none" stroke="#ffd76a" stroke-width="1.5"/><circle cx="71.5" cy="57" r="3.2" fill="none" stroke="#ffd76a" stroke-width="1.5"/>'}[v.earrings];
 const outfit={tee:'<path d="M16 100c2-19 15-27 34-27s32 8 34 27Z" fill="'+sh+'"/><path d="M43 73q7 6 14 0" stroke="'+shD+'" stroke-width="2" fill="none"/>',hoodie:'<path d="M14 100c2-20 16-29 36-29s34 9 36 29Z" fill="'+sh+'"/><path d="M34 74c4 8 10 11 16 11s12-3 16-11" stroke="'+shD+'" stroke-width="3" fill="none"/><path d="M46 84v10M54 84v10" stroke="'+shD+'" stroke-width="1.6" stroke-linecap="round"/>',jacket:'<path d="M15 100c2-19 15-27 35-27s33 8 35 27Z" fill="'+sh+'"/><path d="M42 73l8 27 8-27" fill="#f3efe9"/><path d="M42 73l-6 12 8 3M58 73l6 12-8 3" stroke="'+shD+'" stroke-width="2" fill="'+shD+'"/>',jersey:'<path d="M16 100c2-19 15-27 34-27s32 8 34 27Z" fill="'+sh+'"/><path d="M41 73l9 9 9-9" stroke="#fff" stroke-width="2.5" fill="none"/><text x="50" y="97" font-size="11" font-weight="900" text-anchor="middle" fill="#fff" font-family="Inter,sans-serif">7</text>',turtleneck:'<path d="M16 100c2-19 15-27 34-27s32 8 34 27Z" fill="'+sh+'"/><rect x="40" y="66" width="20" height="11" rx="5" fill="'+shD+'"/>'}[v.outfit];
 return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="'+id+'" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="'+shade(bg,40)+'"/><stop offset="1" stop-color="'+bg+'"/></radialGradient></defs><rect width="100" height="100" fill="url(#'+id+')"/>'+back+outfit+'<rect x="43" y="62" width="14" height="13" rx="6" fill="'+skD+'"/><ellipse cx="28.5" cy="49" rx="4" ry="5.5" fill="'+sk+'"/><ellipse cx="71.5" cy="49" rx="4" ry="5.5" fill="'+sk+'"/><g fill="'+sk+'">'+face+'</g>'+(v.blush?'<ellipse cx="36" cy="56" rx="4" ry="2.4" fill="#ff7d8f" opacity=".45"/><ellipse cx="64" cy="56" rx="4" ry="2.4" fill="#ff7d8f" opacity=".45"/>':"")+(v.freckles?'<g fill="'+skD+'">'+[[37,53],[40,55],[35,56],[63,53],[60,55],[65,56]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r=".9"/>').join("")+'</g>':"")+fh+front+brow+eye(42,false)+eye(58,true)+mouth+ear+gl+hat+'</svg>';
}

const PET_NAMES={none:"No pet",cat:"Cat",dog:"Pup",bunny:"Bunny",frog:"Frog",dino:"Dino",axolotl:"Axolotl",chick:"Chick",panda:"Panda"};
function petSvg(kind,color){
 if(!kind||kind==="none")return "";
 const c=kind==="panda"?"#f4f1ec":color,d=shade(c,-45),l=shade(c,55),ink="#1b1519",pink="#ff8fa6";
 let back="",front="",eyes=true,head='<circle cx="32" cy="30" r="15" fill="'+c+'"/>';
 if(kind==="cat"){back='<path d="M45 52q14-2 10-17" stroke="'+c+'" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M19 24 19.5 9 30 17Z" fill="'+c+'"/><path d="M45 24 44.5 9 34 17Z" fill="'+c+'"/><path d="M21 20 21.3 13 26 17Z" fill="'+pink+'"/><path d="M43 20 42.7 13 38 17Z" fill="'+pink+'"/>';front='<path d="M30 34.5q2 2 4 0" stroke="'+ink+'" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M14 31h7M14 35l7-1.5M50 31h-7M50 35l-7-1.5" stroke="'+d+'" stroke-width="1.1" stroke-linecap="round"/>';}
 else if(kind==="dog"){back='<path d="M46 50q9-6 6-13" stroke="'+c+'" stroke-width="4.5" fill="none" stroke-linecap="round"/>';front='<ellipse cx="18.5" cy="29" rx="5" ry="10" fill="'+d+'" transform="rotate(16 18.5 29)"/><ellipse cx="45.5" cy="29" rx="5" ry="10" fill="'+d+'" transform="rotate(-16 45.5 29)"/><ellipse cx="32" cy="35.5" rx="6.5" ry="4.5" fill="'+l+'"/><ellipse cx="32" cy="34" rx="2.6" ry="1.9" fill="'+ink+'"/><path d="M30.5 38.5q1.5 3.5 3 0Z" fill="'+pink+'"/>';}
 else if(kind==="bunny"){back='<ellipse cx="25" cy="11" rx="4.6" ry="12" fill="'+c+'"/><ellipse cx="39" cy="11" rx="4.6" ry="12" fill="'+c+'"/><ellipse cx="25" cy="12" rx="2.2" ry="8" fill="'+pink+'"/><ellipse cx="39" cy="12" rx="2.2" ry="8" fill="'+pink+'"/><circle cx="47" cy="51" r="4.5" fill="#fff"/>';front='<path d="M30.5 34h3l-1.5 1.6Z" fill="'+pink+'"/><path d="M32 35.6v1.6M32 37.2q-1.8 1.4-3 0M32 37.2q1.8 1.4 3 0" stroke="'+ink+'" stroke-width="1.1" fill="none" stroke-linecap="round"/>';}
 else if(kind==="frog"){eyes=false;head='<ellipse cx="32" cy="32" rx="17" ry="13" fill="'+c+'"/>';back='<circle cx="23" cy="20" r="7" fill="'+c+'"/><circle cx="41" cy="20" r="7" fill="'+c+'"/>';front='<circle cx="23" cy="20" r="4.4" fill="#fff"/><circle cx="41" cy="20" r="4.4" fill="#fff"/><circle cx="23.6" cy="20.6" r="2.3" fill="'+ink+'"/><circle cx="41.6" cy="20.6" r="2.3" fill="'+ink+'"/><path d="M22 35q10 7 20 0" stroke="'+ink+'" stroke-width="1.6" fill="none" stroke-linecap="round"/>';}
 else if(kind==="dino"){back='<path d="M44 54q14 1 16-9-6 5-13 3Z" fill="'+c+'"/><path d="M22 18l3-7 4 5 3-7 3 7 4-5 3 7Z" fill="'+d+'"/>';front='<circle cx="29" cy="36" r=".9" fill="'+d+'"/><circle cx="35" cy="36" r=".9" fill="'+d+'"/><path d="M27 38.5q5 3 10 0" stroke="'+ink+'" stroke-width="1.4" fill="none" stroke-linecap="round"/>';}
 else if(kind==="axolotl"){back='<g stroke="'+shade(c,-25)+'" stroke-width="3.2" stroke-linecap="round"><path d="M18 26l-7-5M17 31h-8M18 36l-7 4M46 26l7-5M47 31h8M46 36l7 4"/></g><path d="M45 52q12 0 13-8" stroke="'+c+'" stroke-width="5" fill="none" stroke-linecap="round"/>';front='<path d="M25 36q7 5 14 0" stroke="'+ink+'" stroke-width="1.5" fill="none" stroke-linecap="round"/>';}
 else if(kind==="chick"){back='<path d="M29 15q2-6 5-1 1-4 3 0" stroke="'+d+'" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="17.5" cy="46" rx="4" ry="7" fill="'+d+'" transform="rotate(25 17.5 46)"/><ellipse cx="46.5" cy="46" rx="4" ry="7" fill="'+d+'" transform="rotate(-25 46.5 46)"/>';front='<path d="M28.5 34h7l-3.5 4Z" fill="#ff9f1c"/>';}
 else if(kind==="panda"){back='<circle cx="20" cy="18" r="5.5" fill="'+ink+'"/><circle cx="44" cy="18" r="5.5" fill="'+ink+'"/>';front='<ellipse cx="26" cy="30" rx="4.4" ry="5.4" fill="'+ink+'" transform="rotate(20 26 30)"/><ellipse cx="38" cy="30" rx="4.4" ry="5.4" fill="'+ink+'" transform="rotate(-20 38 30)"/><ellipse cx="32" cy="35" rx="2.4" ry="1.6" fill="'+ink+'"/><path d="M20 43q12 6 24 0v4q-12 6-24 0Z" fill="'+color+'"/>';}
 const eyeSvg=eyes?(kind==="panda"?'<circle cx="26.5" cy="30" r="1.7" fill="#fff"/><circle cx="37.5" cy="30" r="1.7" fill="#fff"/>':'<ellipse cx="26.5" cy="30" rx="2.3" ry="2.7" fill="'+ink+'"/><ellipse cx="37.5" cy="30" rx="2.3" ry="2.7" fill="'+ink+'"/><circle cx="27.3" cy="29" r=".8" fill="#fff"/><circle cx="38.3" cy="29" r=".8" fill="#fff"/>'):"";
 return '<svg viewBox="0 0 64 64" aria-hidden="true">'+back+'<ellipse cx="32" cy="48" rx="15" ry="11" fill="'+c+'"/><ellipse cx="32" cy="50" rx="8.5" ry="6.5" fill="'+(kind==="panda"?"#fff":l)+'" opacity=".85"/><ellipse cx="25" cy="58.5" rx="4.5" ry="2.6" fill="'+(kind==="panda"?ink:d)+'"/><ellipse cx="39" cy="58.5" rx="4.5" ry="2.6" fill="'+(kind==="panda"?ink:d)+'"/>'+head+(kind!=="frog"?'<ellipse cx="22" cy="35" rx="3" ry="1.8" fill="'+pink+'" opacity=".55"/><ellipse cx="42" cy="35" rx="3" ry="1.8" fill="'+pink+'" opacity=".55"/>':"")+eyeSvg+front+'</svg>';
}
function petBuddy(p,size=""){const v=C.normalizeAvatar(p?.avatar||{});if(!v.pet||v.pet==="none")return "";return '<span class="pet-buddy '+size+'" title="'+esc(PET_NAMES[v.pet]||"Pet")+'">'+petSvg(v.pet,v.petColor)+'</span>';}
const WALLS=[["none","AMOLED"],["graphite","Graphite"],["ember","Ember glow"],["violet","Violet haze"],["mint","Mint glow"],["dusk","Dusk"],["ocean","Deep sea"],["sunset","Sunset"],["dots","Dots"],["grid","Grid"],["stars","Starfield"],["waves","Waves"]];
const FRIEND_EMOJIS=["💛","🔥","😎","👑","🫶","😂","🌙","⭐","🍕","👻","🐸","💀"];
// Old per-device choices remain local until explicitly shared. Shared settings take precedence.
const WALL_BUCKET="relay-chat-backgrounds";
let sharedWall=null,wallSeq=0,wallSaving=false;
const validWall=k=>WALLS.some(([id])=>id===k)||k==="img";
const localWallPhoto=cid=>{try{const data=localStorage.getItem("relay-chatbgimg-"+(cid||"global"))||"";return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data)?data:"";}catch{return "";}};
function localWallInfo(cid){const own=cid&&chatPref(cid).bg;const k=own||prefs.chatBg||"none";const img=k==="img"?localWallPhoto(own?cid:"global"):"";return {k:validWall(k)&&(k!=="img"||img)?k:"none",img};}
function wallInfo(cid){const w=sharedWall?.cid===cid?sharedWall:null;if(w?.row){const k=w.row.background;if(k==="default")return localWallInfo("");if(k==="img")return {k:w.img?"img":"none",img:w.img||""};return {k:validWall(k)?k:"none",img:""};}return localWallInfo(cid);}
const wallStyle=(img,shade=false)=>img?' style="background-image:'+(shade?'linear-gradient(#0000004d,#000000a6),':'')+'url(&quot;'+esc(img)+'&quot;)"':"";
function chatWall(cid){const w=wallInfo(cid);return '<div class="chat-wall wall-'+esc(w.k)+'"'+wallStyle(w.img,true)+' aria-hidden="true"></div>';}
function refreshWall(){const el=document.querySelector(".chat-wall");if(el&&state.chat)el.outerHTML=chatWall(state.chat.id);}
async function loadSharedWall(cid){
 if(!cid||wallSaving||state.chat?.id!==cid||state.view!=="chat")return;
 const seq=++wallSeq,user=uid();
 try{
  const rows=await api.get("chat_backgrounds",{conversation_id:"eq."+cid,select:"conversation_id,background,media_path,updated_by",limit:"1"});
  if(seq!==wallSeq||uid()!==user||state.chat?.id!==cid||state.view!=="chat")return;
  const row=rows?.[0]||null,old=sharedWall?.cid===cid?sharedWall:null;
  if(old&&old.row?.background===row?.background&&old.row?.media_path===row?.media_path&&(row?.background!=="img"||old.img))return;
  let img="";if(row?.background==="img"&&row.media_path){try{img=await api.mediaUrl(row.media_path,WALL_BUCKET);}catch{}}
  if(seq!==wallSeq||uid()!==user||state.chat?.id!==cid||state.view!=="chat")return;
  sharedWall={cid,row,img};refreshWall();
 }catch{/* Older clients/backends and transient network failures keep the current wallpaper. */}
}
async function setSharedWall(cid,k,photo=null){
 if(wallSaving)return;
 if(state.chat?.id!==cid||state.view!=="chat")throw new Error("Open the chat before sharing a background.");
 if(k!=="default"&&!validWall(k))throw new Error("Invalid background.");
 const user=uid();wallSaving=true;const seq=++wallSeq;
 try{
  let path=null;
  if(k==="img"){if(!photo||photo.type!=="image/jpeg"||photo.size>2097152)throw new Error("Choose a smaller photo.");
   toast("Sharing background…");const media=await api.upload(photo,"background/"+cid+"/"+user,WALL_BUCKET);path=media.path;}
  if(uid()!==user)throw new Error("Session changed");
  const result=await api.rpc("set_chat_background",{p_conversation:cid,p_background:k,p_media_path:path});
  const row=Array.isArray(result)?result[0]:result;
  if(!row||row.conversation_id!==cid)throw new Error("Couldn't save shared background.");
  let img="";if(path){try{img=await api.mediaUrl(path,WALL_BUCKET);}catch{}}
  if(seq===wallSeq&&uid()===user&&state.chat?.id===cid&&state.view==="chat"){sharedWall={cid,row,img};setChatPref(cid,"bg","");refreshWall();if(state.modal==="chat-style")chatStyleSheet(cid);}
  hap("confirm");toast(k==="default"?"Shared background reset":"Background shared with this chat");
 }finally{wallSaving=false;}
}
function refreshChatHead(){const b=document.querySelector(".chat-who b");if(b&&state.chat)b.innerHTML=esc(titleFor(state.chat))+friendEmoji(state.chat);}
function chatStyleSheet(cid){
 const cp=chatPref(cid),shared=cid&&sharedWall?.cid===cid?sharedWall.row:null,cur=cid?(shared?.background==="default"?"":shared?.background||cp.bg||""):(prefs.chatBg||"none"),c=cid&&state.conversations.find(x=>x.id===cid);
 const img=cid?(wallInfo(cid).img||""):localWallPhoto("");
 const opt=(k,l)=>'<button class="wall-opt '+(cur===k?"on":"")+'" data-action="set-wall" data-id="'+esc((cid||"")+"|"+k)+'"><span class="wall-prev wall-'+k+'"></span><small>'+esc(l)+'</small></button>';
 sheet(cid?"Chat style":"Default chat background",'<div class="lbl">Background</div>'+(cid?'<p class="muted wall-share-note">Choosing a background shares it with everyone in this chat. Your default wallpaper stays private.</p>':"")+'<div class="walls">'+(cid?'<button class="wall-opt '+(!cur?"on":"")+'" data-action="set-wall" data-id="'+esc(cid)+'|"><span class="wall-prev wall-'+esc(wallInfo("").k)+'"></span><small>Default</small></button>':"")+WALLS.map(([k,l])=>opt(k,l)).join("")+'<button class="wall-opt '+(cur==="img"?"on":"")+'" data-action="pick-wall" data-id="'+esc(cid||"")+'"><span class="wall-prev wall-pick"'+(img?wallStyle(img):"")+'>'+(img?"":icon("image"))+'</span><small>'+(img?"Your photo":"Pick a photo")+'</small></button></div>'+(img&&cur==="img"?'<button class="linkbtn" data-action="pick-wall" data-id="'+esc(cid||"")+'">Choose a different photo</button>':"")+(cid&&!shared&&cp.bg==="img"&&localWallPhoto(cid)?'<button class="linkbtn" data-action="share-local-wall" data-id="'+esc(cid)+'">Share your current device photo</button>':"")+
 (c?'<div class="lbl">Friend emoji</div><div class="emoji-row">'+FRIEND_EMOJIS.map(e=>'<button class="emo '+(cp.emoji===e?"on":"")+'" data-action="set-emoji" data-id="'+esc(cid+"|"+e)+'">'+e+'</button>').join("")+'<button class="emo none '+(!cp.emoji?"on":"")+'" data-action="set-emoji" data-id="'+esc(cid)+'|" aria-label="No emoji">✕</button></div><div class="lbl">Nickname · only you see it</div><form id="nick-form" class="row"><input type="hidden" name="cid" value="'+esc(cid)+'"><label class="field grow"><input name="nick" maxlength="40" value="'+esc(cp.nick||"")+'" placeholder="'+esc(titleBase(c))+'"></label><button class="btn inline" type="submit">Save</button></form>'+prefRowHtml("toggle-pin",cid,"pin","Pin to top","Keep this chat above the others",!!cp.pinned)+(textPolicy?settingRow("legacy-history","clock",legacyHistory?"Back to new texts":"Older chat history","Read-only archived messages"):""):'<p class="muted" style="margin-top:12px">Used for every chat that doesn’t have its own background. Set one per chat from the palette button in a chat.</p>'),"chat-style");
}
function pickWall(cid){const inp=document.createElement("input");inp.type="file";inp.accept="image/*";inp.onchange=()=>{const f=inp.files?.[0];if(!f)return;const url=URL.createObjectURL(f),im=new Image();im.onload=async()=>{try{const sc=Math.min(1,1080/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.round(im.width*sc);cv.height=Math.round(im.height*sc);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);
  if(cid){const photo=await new Promise(resolve=>cv.toBlob(resolve,"image/jpeg",.78));await setSharedWall(cid,"img",photo);}
  else{let data=cv.toDataURL("image/jpeg",.78);try{localStorage.setItem("relay-chatbgimg-global",data);}catch{data=cv.toDataURL("image/jpeg",.5);localStorage.setItem("relay-chatbgimg-global",data);}setPref("chatBg","img");hap("confirm");refreshWall();if(state.view==="settings")render();else chatStyleSheet("");toast("Default background set");}
 }catch(e){err(e);}finally{URL.revokeObjectURL(url);}};im.onerror=()=>{URL.revokeObjectURL(url);toast("Couldn't open that image.");};im.src=url;};inp.click();}
function localPhotoBlob(cid){const data=localWallPhoto(cid);if(!data)throw new Error("No device photo to share.");return new Blob([Uint8Array.from(atob(data.split(",")[1]),c=>c.charCodeAt(0))],{type:"image/jpeg"});}
const prefRowHtml=(action,id,i,title,desc,on)=>'<button class="settings-row" data-action="'+action+'" data-id="'+esc(id)+'"><span class="iconbtn">'+icon(i,true)+'</span><div class="grow"><b>'+esc(title)+'</b><div class="muted">'+esc(desc)+'</div></div><span class="switch'+(on?" on":"")+'" role="switch" aria-checked="'+(on?"true":"false")+'"><i></i></span></button>';
const prefToggle=(k,i,title,desc)=>prefRowHtml("pref-toggle",k,i,title,desc,!!prefs[k]);
const PREF_CHOICES={launch:{title:"Open Relay on",opts:()=>LAUNCH_TABS.map(t=>[t[0],t[2]])},accent:{title:"Accent color",opts:()=>[["ember","Ember"],["violet","Violet"],["mint","Mint"],["ocean","Ocean"],["rose","Rose"],["gold","Gold"]]},base:{title:"App background",opts:()=>[["amoled","AMOLED black"],["graphite","Graphite gray"]]},bubble:{title:"Chat bubbles",opts:()=>[["round","Rounded"],["sharp","Sharp"],["outline","Outline"]]},textSize:{title:"Text size",opts:()=>[["normal","Normal"],["large","Large"]]}};
const prefChoice=(k,i,desc="")=>{const P=PREF_CHOICES[k],cur=P.opts().find(o=>o[0]===prefs[k]);return settingRow("pref-choose",i,P.title,(cur?cur[1]:"")+(desc?" · "+desc:"")).replace('data-action="pref-choose"','data-action="pref-choose" data-id="'+k+'"');};
function prefChooseSheet(k){const P=PREF_CHOICES[k];if(!P)return;if(k==="launch"){launchSheet();return;}sheet(P.title,'<div class="choice-list">'+P.opts().map(([v,l])=>'<button class="choice '+(prefs[k]===v?"on":"")+'" data-action="pref-set" data-id="'+esc(k+"|"+v)+'">'+(k==="accent"?'<span class="acc-dot acc-'+v+'"></span>':k==="base"?'<span class="acc-dot base-'+v+'"></span>':"")+'<b class="grow">'+esc(l)+'</b>'+(prefs[k]===v?icon("check",true):"")+'</button>').join("")+'</div>',"pref");}
function viewersSheet(){const mine=new Set(state.posts.filter(x=>x.author_id===uid()&&x.kind==="moment").map(x=>x.id)),by=new Map();for(const v of state.views)if(mine.has(v.post_id)&&v.viewer!==uid())by.set(v.viewer,(by.get(v.viewer)||0)+1);const list=[...by.entries()].sort((a,b)=>b[1]-a[1]);sheet("Who viewed your Story",list.length?list.map(([id,n])=>'<button class="user-row" data-action="friend-profile" data-id="'+esc(id)+'">'+avatar(profile(id))+'<div class="grow"><b>'+esc(display(profile(id)))+'</b><div class="muted">Viewed '+n+(n===1?" snap":" times").replace(" snap"," time")+'</div></div>'+icon("eye",true)+'</button>').join(""):'<div class="muted">No views yet. They’ll show up here.</div>',"viewers");}
let typingListAt=0,typingListBusy=false,typingListRetry=0;
async function pollTypingList(){const now=Date.now();if(typingListBusy||now-typingListAt<2800||now<typingListRetry)return;typingListAt=now;typingListBusy=true;try{const rows=await api.get("chat_typing",{select:"conversation_id",user_id:"neq."+uid()});state.typingIn=new Set((rows||[]).map(r=>r.conversation_id));document.querySelectorAll(".crow[data-cid]").forEach(el=>el.classList.toggle("is-typing",state.typingIn.has(el.dataset.cid)));}catch{typingListRetry=Date.now()+60000;}finally{typingListBusy=false;}}
let lpTimer=null,lpFired=false,lpStart=null;
document.addEventListener("pointerdown",e=>{const t=e.target.closest?.(".tabbar [data-action=tab]");if(!t)return;lpFired=false;lpStart={x:e.clientX,y:e.clientY};clearTimeout(lpTimer);lpTimer=setTimeout(()=>{lpFired=true;t.classList.add("held");setTimeout(()=>t.classList.remove("held"),300);launchSheet();},480);},true);
document.addEventListener("pointermove",e=>{if(lpStart&&Math.hypot(e.clientX-lpStart.x,e.clientY-lpStart.y)>12){clearTimeout(lpTimer);lpStart=null;}},true);
["pointerup","pointercancel"].forEach(n=>document.addEventListener(n,()=>{clearTimeout(lpTimer);lpStart=null;},true));
document.addEventListener("click",e=>{if(lpFired&&e.target.closest?.(".tabbar")){lpFired=false;e.preventDefault();e.stopPropagation();}},true);
document.addEventListener("contextmenu",e=>{if(e.target.closest?.(".tabbar"))e.preventDefault();});
document.addEventListener("keydown",e=>{if(e.target.id==="message-input"&&handleMentionKey(e))return;if(prefs.enterSend&&e.target.id==="message-input"&&e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.form?.requestSubmit();}});
function avatar(p,size=""){const v=C.normalizeAvatar(p?.avatar||p||{});return '<span class="avatar svg-av '+size+'">'+avatarSvg(v)+'</span>';}
const groupAvatar=()=>'<span class="group-avatar">'+icon("users")+'</span>';
const titleFor=c=>chatPref(c?.id).nick||titleBase(c);
const friendEmoji=c=>{const e=prefs.bestEmoji&&chatPref(c?.id).emoji;return e?' <span class="fem">'+esc(e)+'</span>':"";};
const titleBase=c=>c?.kind==="group"?(c.name||"Group chat"):display(profile(state.members.find(m=>m.conversation_id===c?.id&&m.user_id!==uid())?.user_id));
const avatarFor=c=>c?.kind==="group"?groupAvatar():avatar(profile(state.members.find(m=>m.conversation_id===c?.id&&m.user_id!==uid())?.user_id));
const acceptedFriends=()=>state.friendships.filter(f=>f.status==="accepted").map(f=>f.requester===uid()?f.recipient:f.requester).map(id=>profile(id)).filter(Boolean);
const myMembership=c=>state.members.find(m=>m.conversation_id===c.id&&m.user_id===uid());
const allowedChats=()=>state.conversations.filter(c=>myMembership(c)?.status==="accepted");
const pendingGroups=()=>state.conversations.filter(c=>myMembership(c)?.status==="pending");
const time=t=>{if(!t)return"";const d=new Date(t),delta=Math.max(0,Date.now()-d.getTime());if(delta<60000)return"Now";if(delta<3600000)return Math.floor(delta/60000)+"m";if(delta<86400000)return Math.floor(delta/3600000)+"h";return d.toLocaleDateString(undefined,{month:"short",day:"numeric"});};
let toastTimer;function toast(text){const t=$("toast");t.textContent=text;t.style.display="block";clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.display="none",4200);}
function hap(kind="tap"){if(!prefs.haptics)return;try{if(window.RelayNative?.haptic)window.RelayNative.haptic(kind);else navigator.vibrate?.(kind==="reject"?[20,40,20]:kind==="confirm"?14:kind==="long"?24:6);}catch{}}
function err(e){hap("reject");toast(e?.message||String(e||"Something went wrong."));}
function showError(e){const node=document.querySelector(".error");if(node){node.textContent=e.message||String(e);node.classList.add("show");}else err(e);}
function busy(button,run){if(state.busy)return;state.busy=true;if(button)button.disabled=true;Promise.resolve().then(run).catch(showError).finally(()=>{state.busy=false;if(button?.isConnected)button.disabled=false;});}
function empty(i,title,desc,action="",label=""){return '<div class="empty">'+icon(i)+'<b>'+esc(title)+'</b><p>'+esc(desc)+'</p>'+(action?'<button class="btn" data-action="'+action+'">'+esc(label)+'</button>':"")+'</div>';}
const header=(title,actions="",back=false)=>'<header class="header">'+(back?btn("back","Back","back","flat"):"")+'<div class="grow"><h1>'+esc(title)+'</h1></div><div class="row">'+actions+'</div></header>';
const navTabs=[["clips","video","Clips"],["chats","chat","Chats"],["friends","users","People"],["moments","photos","Stories"],["profile","user","You"]];
function nav(){const unread=allowedChats().filter(c=>state.unread.get(c.id)>0||state.unopened.has(c.id)).length,pending=state.friendships.filter(f=>f.status==="pending"&&f.recipient===uid()).length,newM=newMomentList().length,cam=state.tab==="camera";
 const t=(id,i,l,b)=>'<button class="tab '+(state.tab===id?"on":"")+(prefs.launch===id?" launch":"")+'" data-action="tab" data-id="'+id+'" aria-label="'+l+'">'+(id==="profile"&&state.me?avatar(state.me,"s"):icon(i))+(b?'<i class="bd">'+(b===true?"":Math.min(b,99))+'</i>':"")+'<span class="tl">'+l+'</span></button>';
 return '<nav class="tabbar dock'+(cam?" on-cam":"")+'" aria-label="Main. Hold any icon to choose where Relay opens"><div class="pill">'+t("chats","chat","Chats",unread)+t("moments","clock","Stories",newM?true:0)+t("activity","bell","Activity",mentionInbox.size+pending)+'</div><button class="capbtn'+(cam?" on":"")+(prefs.launch==="camera"?" launch":"")+'" data-action="tab" data-id="camera" aria-label="Camera">'+icon("camera")+'<span class="tl">Camera</span></button><div class="pill">'+t("clips","video","Clips",0)+t("friends","users","Friends",pending)+t("profile","user","You",0)+'</div></nav>';}
function launchSheet(){hap("long");sheet("Open Relay on…",'<p class="muted" style="margin:0 0 12px">Pick the screen Relay shows when you open it.</p><div class="launch-grid">'+LAUNCH_TABS.map(([id,i,l])=>'<button class="launch-opt '+(prefs.launch===id?"on":"")+'" data-action="set-launch" data-id="'+id+'"><span class="lo-ic">'+icon(i)+'</span><b>'+l+'</b>'+(prefs.launch===id?'<small>Current</small>':id==="chats"?'<small>Default</small>':"")+'</button>').join("")+'</div>',"launch");}
function topbar(title,search=false){const pending=state.friendships.some(f=>f.status==="pending"&&f.recipient===uid());return '<header class="topbar v12"><h1 class="grow">'+esc(title)+'</h1>'+(search?"":btn("chat-search","Search","search","gbtn"))+'<button class="me-btn" data-action="tab" data-id="profile" aria-label="Your profile"><span class="ring sm"><span>'+avatar(state.me,"s")+'</span></span></button></header>'+(search?'<div class="searchrow"><button class="fakesearch" data-action="chat-search">'+icon("search",true)+'<span>Search friends & chats</span></button><button class="iconbtn addf" data-action="tab" data-id="friends" aria-label="Add friends">'+icon("personplus")+(pending?'<i class="cbd"></i>':"")+'</button></div>':"");}
function wireGlassNav(){return;
 const navEl=app.querySelector(".glass-nav");if(!navEl)return;
 const lens=navEl.querySelector(".glass-lens"),buttons=Array.from(navEl.querySelectorAll(".nav-item"));
 let gesture=null,suppressClick=false;
 function reset(){state.navDragging=false;navEl.classList.remove("dragging");lens.style.width="";lens.style.transform="translateX("+Math.max(0,navTabs.findIndex(t=>t[0]===state.tab))*100+"%)";buttons.forEach(b=>b.classList.toggle("active",b.dataset.id===state.tab));}
 navEl.addEventListener("pointerdown",e=>{if(e.button!==0||!e.isPrimary)return;const r=navEl.getBoundingClientRect(),w=buttons[0].getBoundingClientRect().width,active=Math.max(0,navTabs.findIndex(t=>t[0]===state.tab));gesture={id:e.pointerId,start:e.clientX,active,index:active,offset:e.clientX-(r.left+5+(active+.5)*w),moved:false};});
 navEl.addEventListener("pointermove",e=>{if(!gesture||gesture.id!==e.pointerId)return;if(!gesture.moved&&Math.abs(e.clientX-gesture.start)<5)return;
  if(!gesture.moved){gesture.moved=true;state.navDragging=true;navEl.classList.add("dragging");navEl.setPointerCapture(e.pointerId);}
  const r=navEl.getBoundingClientRect(),w=buttons[0].getBoundingClientRect().width;
  let x=Math.max(0,Math.min(3*w,e.clientX-r.left-5-w/2-gesture.offset));gesture.index=Math.max(0,Math.min(3,Math.round(x/w)));
  const stretch=Math.min(10,Math.abs(e.clientX-gesture.start)/18);lens.style.width=(w+stretch)+"px";lens.style.transform="translateX("+Math.min(x,3*w-stretch)+"px)";buttons.forEach((b,i)=>b.classList.toggle("active",i===gesture.index));
 });
 navEl.addEventListener("pointerup",e=>{if(!gesture||e.pointerId!==gesture.id)return;const g=gesture;gesture=null;if(!g.moved)return;state.navDragging=false;suppressClick=true;e.preventDefault();if(navEl.hasPointerCapture(e.pointerId))navEl.releasePointerCapture(e.pointerId);selectTab(navTabs[g.index][0]);});
 navEl.addEventListener("pointercancel",()=>{gesture=null;reset();});
 navEl.addEventListener("click",e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false;}},true);
}

function sheet(title,body,kind){state.modal=kind||"sheet";syncNativeBack();overlay.innerHTML='<div class="overlay-bg"><section class="sheet" role="dialog" aria-label="'+esc(title)+'"><div class="sheet-handle"></div><div class="row"><h2 class="grow">'+esc(title)+'</h2>'+btn("close-modal","Close","x","flat")+'</div><div class="error" role="alert"></div>'+body+'</section></div>';}
function hideSheet(){overlay.innerHTML="";state.modal="";syncNativeBack();}
const mediaTag=(path,kind,cls="")=>path?'<div class="media-slot '+cls+'" data-media="'+esc(path)+'" data-kind="'+esc(kind)+'"><div class="media-placeholder">Loading attachment…</div></div>':"";
async function hydrate(root=app){const nodes=[...root.querySelectorAll("[data-media]")];await Promise.allSettled(nodes.map(async node=>{if(node.dataset.loading)return;node.dataset.loading="1";try{const url=await api.mediaUrl(node.dataset.media);if(!node.isConnected)return;const kind=node.dataset.kind;const media=document.createElement(kind==="image"?"img":kind==="audio"?"audio":"video");media.src=url;media.className=node.classList.contains("post-slot")?"post-media":"";if(kind!=="image"){media.controls=true;media.preload="metadata";media.playsInline=true;}else{media.alt="Shared photo";media.loading="lazy";}node.replaceChildren(media);}catch{if(node.isConnected)node.textContent="Attachment unavailable";}}));}
function claimScreen(){const u=api.session?.user||{},m=u.user_metadata||{},suggest=String(m.full_name||m.name||"").trim().slice(0,40),base=String(u.email||"").split("@")[0].toLowerCase().replace(/[^a-z0-9_]/g,"").slice(0,24);
 app.innerHTML='<div class="auth2 form"><div class="aurora"></div><div class="auth-panel"><div class="brand2">'+relayMark()+'<b>relay</b></div><h1>Almost there</h1><p>You’re signed in with Google'+(u.email?' as <b>'+esc(u.email)+'</b>':"")+'. Pick how friends find you.</p><form id="claim-form"><div class="error" role="alert"></div><label class="field">'+icon("user",true)+'<input name="display_name" maxlength="40" required placeholder="Display name" value="'+esc(suggest)+'"></label><label class="field">'+icon("user",true)+'<input name="username" maxlength="24" required placeholder="Username" autocapitalize="none" value="'+esc(base.length>=3?base:"")+'"></label><label class="checkboxrow"><input type="checkbox" name="age" required> I’m 13 or older and will follow the community rules.</label><button class="btn big grad" type="submit">Finish</button><button class="linkbtn dim" type="button" data-action="claim-cancel">Use a different account</button></form></div></div>';}
function needsClaim(){const u=api.session?.user;const p=u?.app_metadata?.provider;return !!u&&!state.me&&!u.app_metadata?.relay_username&&!!p&&p!=="email";}
async function startGoogle(){hap("tick");try{const settings=await api.http("/auth/v1/settings",{auth:false});if(settings?.external?.google===false)throw new Error("Google sign-in is not enabled yet. Use your Relay username for now.");const native=!!window.RelayNative?.openAuth,redirect=native?"relaysocial://auth":location.origin+location.pathname;const url=await api.oauthUrl("google",redirect);if(native){if(!window.RelayNative.openAuth(url))throw new Error("Couldn't open Google sign-in.");}else location.href=url;}catch(e){toast(e.message);}}
async function afterSignIn(){try{await loadHome(true);}catch(e){if(!needsClaim())throw e;}if(!state.me){if(needsClaim()){bootLoading=false;state.authStage="claim";claimScreen();return;}throw new Error("This login is not a registered Relay account.");}state.authStage="welcome";if(!state.view)render();poll();maybeAskIOSNotifications();void handleNativeCall();void handleNativeChat();}
async function finishOAuth(code){if(!code)return;if(code.startsWith("error:")){toast(code.slice(6)||"Google sign-in was cancelled.");if(!state.me)authScreen();return;}try{await api.exchangeCode(code);await afterSignIn();}catch(e){toast(e.message);if(!state.me&&!needsClaim())authScreen();}}
window.RelayOAuth=()=>{const c=window.RelayNative?.takeOAuth?.();if(c)void finishOAuth(c);};
function oauthBoot(){let code="";try{const q=new URLSearchParams(location.search);if(q.get("code")){code=q.get("code");}else if(q.get("error")){code="error:"+(q.get("error_description")||"");}if(q.has("code")||q.has("error"))history.replaceState(null,"",location.pathname);}catch{}if(!code)code=window.RelayNative?.takeOAuth?.()||"";if(!code)return false;void finishOAuth(code);return true;}
function accountSheet(kind){if(kind==="username")sheet("Change username",'<form id="username-form"><div class="error" role="alert"></div><p class="muted" style="margin-top:0">Friends find you by this. '+(String(api.session?.user?.email||"").endsWith("@relay-social.invalid")?"You’ll log in with the new one too.":"")+'</p><label class="field">@<input name="username" maxlength="24" required autocapitalize="none" value="'+esc(state.me.username)+'"></label><button class="btn big grad" type="submit">Save username</button></form>',"username");
 else sheet("Delete account",'<form id="delete-account-form"><div class="error" role="alert"></div><p style="margin-top:0">This permanently deletes your Relay account: your profile, avatar, friends, Stories, photos and messages you sent. <b>Chats you started are removed for everyone in them.</b> It can’t be undone.</p><label class="field"><input name="confirm" required autocapitalize="none" placeholder="Type '+esc(state.me.username)+' to confirm"></label><button class="btn big danger" type="submit">Delete my account forever</button></form>',"delete-account");}
function authScreen(){syncNativeBack();if(state.authStage==="claim"&&needsClaim()){claimScreen();return;}const reg=state.authMode==="register",form=state.authStage==="form";
 const floaters=[[{skin:"#e9b48f",hair:"#3a2418",shirt:"#ffb547",background:"#ff8a65",hairStyle:"bun"},"8%","13%",-8,"l"],[{skin:"#8d5a3b",hair:"#17120f",shirt:"#5ad1a4",background:"#2f6f62",hairStyle:"crop"},"64%","10%",10,""],[{skin:"#f3c7a6",hair:"#c2672f",shirt:"#ff9ec4",background:"#7c3f6e",hairStyle:"wave"},"70%","27%",-6,"l"],[{skin:"#6b4128",hair:"#0f0d0c",shirt:"#8fb7ff",background:"#2d3d6b",hairStyle:"curls"},"10%","33%",12,""],[{skin:"#c98d68",hair:"#5b2a8a",shirt:"#f4eee6",background:"#a5573a",hairStyle:"side"},"42%","23%",-12,""]];
 app.innerHTML='<div class="auth2'+(form?" form":"")+'"><div class="aurora"></div>'+(form?"":floaters.map(([a,x,y,r,sz])=>'<span class="floater" style="left:'+x+';top:'+y+';--r:'+r+'deg">'+avatar(a,sz)+'</span>').join("")+'<span class="sticker s1">⚡ 87 days!</span><span class="sticker s2">New Flick 📸</span>')+'<div class="auth-panel">'+'<div class="brand2">'+relayMark()+'<b>relay</b></div>'+(form?'<h1>'+(reg?"Make your account":"Welcome back")+'</h1><form id="auth-form"><div class="error" role="alert"></div>'+(reg?'<label class="field">'+icon("user",true)+'<input name="display_name" maxlength="40" required placeholder="Display name" autocomplete="nickname"></label>':"")+'<label class="field">'+icon("user",true)+'<input name="username" maxlength="24" required placeholder="Username" autocapitalize="none" autocomplete="username"></label><label class="field">'+icon("lock",true)+'<input type="password" name="password" required '+(reg?'minlength="12" autocomplete="new-password"':'autocomplete="current-password"')+' placeholder="'+(reg?"Password (12+ characters)":"Password")+'"></label>'+(reg?'<label class="checkboxrow"><input type="checkbox" name="age" required> I’m 13 or older and will follow the community rules.</label>':"")+'<button class="btn big '+(reg?"grad":"white")+'" type="submit">'+(reg?"Create account":"Log in")+'</button><div class="or-line"><span>or</span></div>'+'<button class="btn big gbtn-google" type="button" data-action="google-auth"><svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continue with Google</button>'+'<button class="linkbtn" type="button" data-action="auth-mode">'+(reg?"Already have an account? Log in":"New here? Create an account")+'</button><button class="linkbtn dim" type="button" data-action="auth-back">Back</button></form>':'<h1>Your friends.<br>Right now.</h1><p>Send Flicks, keep Sparks alive, call anytime.</p><button class="btn big white" data-action="auth-go" data-id="login">Log in</button><button class="btn big grad" data-action="auth-go" data-id="register">Create account</button>'+'<button class="btn big gbtn-google" type="button" data-action="google-auth"><svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continue with Google</button>'+'<small>13+ · Only friends you accept can reach you</small>')+'</div></div>';}
// Text encryption is device-based. No plaintext send fallback and no manually entered keys.
let textDevice=null,textDeviceJob=null,textDeviceUser=null,textPolicy=null,legacyHistory=false;
let pendingTrust=null,securityError="",replyDraft=null,messageReactions=[],pinnedMessage=null;
const textMarker="Encrypted message";
const textDirectoryCache=new Map(),textDirectoryInflight=new Map(),pendingTextRows=new Map();
let chatPoll=null,homeJob=null,chatLoadJob=null,chatLoadCid=null,bootLoading=false,homeReady=false,homeIssue="",homeAt=0;
const cachedTextDirectory=(cid)=>{const x=textDirectoryCache.get(cid);return x?.owner===uid()&&Date.now()-x.at<8000&&x.directory.roster===chatRoster(state.members,cid)?x.directory:null;};

async function ensureTextDevice(){
 const owner=uid();if(!owner)throw Error("Sign in to Relay");
 if(textDevice&&textDeviceUser===owner)return textDevice;
 if(textDeviceJob&&textDeviceUser===owner)return textDeviceJob;
 textDeviceUser=owner;
 const job=(async()=>{const d=await RelayTextCrypto.localDevice(owner);if(uid()!==owner)throw Error("Session changed");
  await api.rpc("register_text_device",{p_id:d.id,p_public_key:d.public_key,p_label:window.RelayNative?"Android":"Web"});
  if(uid()!==owner)throw Error("Session changed");textDevice=d;return d;})();
 textDeviceJob=job;try{return await job;}finally{if(textDeviceJob===job)textDeviceJob=null;}
}
async function refreshTextSetup(){
 const owner=uid();if(!owner)return;
 try{const rows=await api.get("relay_text_policy",{select:"required,cutover_at",limit:"1"});if(uid()!==owner)return;textPolicy=rows?.[0]||null;if(textPolicy)await ensureTextDevice();}catch(e){securityError=e.message;}
}
async function textDirectory(cid,{approve=false,force=false}={}){
 const owner=uid(),key=owner+":"+cid;
 if(!approve&&!force){const cached=cachedTextDirectory(cid);if(cached)return cached;const job=textDirectoryInflight.get(key);if(job)return job;}
 const job=fetchTextDirectory(cid,{approve}).then(directory=>{if(uid()===owner)textDirectoryCache.set(cid,{owner,at:Date.now(),directory});return directory;});
 if(!approve)textDirectoryInflight.set(key,job);
 try{return await job;}finally{if(textDirectoryInflight.get(key)===job)textDirectoryInflight.delete(key);}
}
async function fetchTextDirectory(cid,{approve=false}={}){
 const owner=uid(),d=await ensureTextDevice();
 // Re-read membership to avoid choosing recipients from an outdated cached group roster.
 const memberships=await api.get("conversation_members",{select:"user_id,status",conversation_id:"eq."+cid,status:"eq.accepted",limit:"9"});
 const ids=[...new Set((memberships||[]).filter(x=>x.status==="accepted").map(x=>x.user_id))];
 if(!ids.includes(owner)||ids.length>8||!ids.every(C.validUUID))throw Error("Conversation unavailable");
 const all=await api.get("relay_text_devices",{select:"id,user_id,public_key,label,revoked_at",user_id:"in.("+ids.join(",")+")",limit:"250"});
 if(uid()!==owner)throw Error("Session changed");
 const active=all.filter(x=>!x.revoked_at),known=new Map();let changed=[];
 const fingerprint=JSON.stringify(active.map(x=>[x.user_id,x.id,x.public_key]).sort((a,b)=>a[1].localeCompare(b[1])));
 if(approve&&approve!==fingerprint)throw Error("Device list changed again. Try sending another message.");
 if(!active.some(x=>x.id===d.id&&x.public_key===d.public_key&&x.user_id===owner))throw Error("This encryption device has been removed");
 const prior=await Promise.all(ids.map(user=>RelayTextCrypto.getLocal("pins:"+owner+":"+user)));
 for(const [i,user] of ids.entries()){
  const rows=active.filter(x=>x.user_id===user),key="pins:"+owner+":"+user,previous=prior[i];
  const result=RelayTextCrypto.assessDirectory(previous,rows);
  if(result.replaced)throw Error("A known encryption key changed unexpectedly. Sending is blocked.");
  if(result.changed&&!approve){changed.push(display(profile(user)));Object.entries(previous||{}).forEach(([id,pub])=>known.set(id,pub));}
  else{const pins=result.pins;if(JSON.stringify(previous)!==JSON.stringify(pins))await RelayTextCrypto.setLocal(key,pins);Object.entries(pins).forEach(([id,pub])=>known.set(id,pub));}
 }
 const missing=ids.filter(id=>!active.some(x=>x.user_id===id));
 // Remember revoked public keys locally so older messages can still be authenticated.
 const senders=new Map(all.filter(x=>known.get(x.id)===x.public_key).map(x=>[x.id,x]));
 return {device:d,active,senders,changed,missing,fingerprint,roster:ids.sort().join("|")};
}
async function decodeTextRows(cid,rows,{quiet=false}={}){
 if(!rows.some(r=>r.e2ee))return rows;
 const owner=uid(),current=()=>!quiet&&uid()===owner&&state.chat?.id===cid&&state.view==="chat";
 let directory;
 try{directory=await textDirectory(cid);if(rows.some(m=>m.e2ee?.boxes?.some(b=>b.d===directory.device.id)&&!directory.senders.has(m.e2ee_sender)))directory=await textDirectory(cid,{force:true});}catch(e){
  if(current()){securityError=e.message;pendingTrust=null;}
  return rows.map(m=>m.e2ee?{...m,body:"Could not access encryption keys.",textLocked:true,lockAction:"retry-text"}:m);
 }
 if(current()){securityError="";if(pendingTrust?.cid===cid&&!pendingTrust.messageId)pendingTrust=null;}
 let needsTrust=false,failed=false;
 const decoded=await Promise.all(rows.map(async m=>{
  if(!m.e2ee)return m;
  const ownBox=m.e2ee.boxes?.some(b=>b.d===directory.device.id);
  if(!ownBox)return {...m,body:"Not encrypted for this device or account.",textLocked:true,lockReason:"previous-device"};
  let sender=directory.senders.get(m.e2ee_sender);
  if(!sender&&C.validUUID(m.sender_id)&&C.validUUID(m.e2ee_sender)){
   // Authenticate departed group members with a previously verified local pin.
   const pins=await RelayTextCrypto.getLocal("pins:"+owner+":"+m.sender_id).catch(()=>null),pub=pins?.[m.e2ee_sender];
   if(typeof pub==="string"&&/^04[0-9a-f]{128}$/.test(pub))sender={id:m.e2ee_sender,user_id:m.sender_id,public_key:pub};
  }
  if(!sender&&directory.changed.length){needsTrust=true;return {...m,body:"New encryption device.",textLocked:true,lockAction:"review-text-device"};}
  try{if(!sender)throw Error("Unknown sender device");const body=await RelayTextCrypto.openText(m,m.e2ee,directory.device,sender);return {...m,body};}
  catch{failed=true;return {...m,body:"Couldn't decrypt this text.",textLocked:true,lockAction:"retry-text"};}
 }));
 if(current()){
  if(needsTrust)pendingTrust={cid,owner,fingerprint:directory.fingerprint,names:directory.changed,messageId:pendingTrust?.cid===cid?pendingTrust.messageId:undefined};
  if(failed)securityError="Message could not be authenticated";
 }
 return decoded;
}
function lockedTextAction(m){return m.lockAction?'<button class="locked-text-action" data-action="'+esc(m.lockAction)+'">'+(m.lockAction==="review-text-device"?"Review device":"Retry")+'</button>':"";}
function isLegacy(m){return !m.e2ee&&(m.kind==="text"||textPolicy?.cutover_at&&new Date(m.created_at)<new Date(textPolicy.cutover_at));}
function hiddenKey(){return "relay-hidden-"+(uid()||"");}
let hiddenCache=null,hiddenOwner=null;
function hiddenIds(){if(hiddenOwner!==uid()){hiddenOwner=uid();try{hiddenCache=new Set(JSON.parse(localStorage.getItem(hiddenKey())||"[]"));}catch{hiddenCache=new Set();}}return hiddenCache;}
function hideForMe(id){const h=hiddenIds();h.add(id);try{localStorage.setItem(hiddenKey(),JSON.stringify([...h].slice(-5000)));}catch{}}
function visibleChatMessages(){
 const hid=hiddenIds();const rows=(textPolicy?state.messages.filter(m=>legacyHistory?isLegacy(m):!isLegacy(m)):state.messages).filter(m=>!hid.has(m.id));
 if(legacyHistory||!state.chat)return rows;
 const ids=new Set(rows.map(m=>m.id));
 return [...rows,...[...pendingTextRows.values()].filter(m=>m.conversation_id===state.chat.id&&m.sender_id===uid()&&!ids.has(m.id))].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
}
function sigOf(str){let h=0;for(let i=0;i<str.length;i++)h=(h*31+str.charCodeAt(i))|0;return String(h);}
function signMessages(list){list?.querySelectorAll(":scope>[id]").forEach(n=>{n.dataset.sig=sigOf(n.outerHTML);});}
// Keep unchanged message nodes (and their loaded photos/videos) instead of rebuilding the whole list on every new message.
function patchMessageList(list,html){const tpl=document.createElement("template");tpl.innerHTML=html;const old=new Map();list.querySelectorAll(":scope>[id]").forEach(n=>old.set(n.id,n));
 for(const n of [...tpl.content.children]){if(!n.id)continue;const sig=sigOf(n.outerHTML);n.dataset.sig=sig;const o=old.get(n.id);if(o&&o.dataset.sig===sig)tpl.content.replaceChild(o,n);}
 list.replaceChildren(tpl.content);}
function refreshChatMessages(scroll=false){const list=$("message-list");if(!list||state.view!=="chat")return;const near=chatNearBottom(list);patchMessageList(list,messageHtml());if(scroll||near)scrollChatBottom();void hydrate(list).then(()=>{if(list.isConnected&&(scroll||near))scrollChatBottom();});}

async function securitySheet(){
 const owner=uid(),d=await ensureTextDevice(),rows=await api.get("relay_text_devices",{select:"id,label,created_at,revoked_at",user_id:"eq."+owner,order:"created_at.desc"});
 if(uid()!==owner)return;
 sheet("Text security",'<p class="muted">Text keys are generated automatically on each device. New text is encrypted for active devices; old history and attachments are not end-to-end encrypted. New devices cannot decrypt previously sent texts. First contact is not independently verified.</p><div class="lbl">Your encryption devices</div>'+rows.filter(r=>!r.revoked_at).map(r=>'<div class="row security-device"><div class="grow"><b>'+esc(r.label)+'</b><small>'+esc(r.id===d.id?"This device":"Active device")+'</small></div>'+(r.id!==d.id?'<button class="btn inline" data-action="revoke-text-device" data-id="'+esc(r.id)+'">Remove</button>':'')+'</div>').join(""),"text-security");
}
async function getMessages(params,cols){
 if(state.v2){try{return await api.get("messages",{select:cols==="*"?"*":cols+",flick",...params});}catch(e){if(!/flick/i.test(String(e.message)))throw e;state.v2=false;}}
 return api.get("messages",{select:cols,...params});
}
const openedBy=(mid,user)=>state.opens.some(o=>o.message_id===mid&&o.user_id===user);
const openedByOther=mid=>state.opens.some(o=>o.message_id===mid&&o.user_id!==uid());
function viewedPost(id){return state.views.some(v=>v.post_id===id&&v.viewer===uid())||localSeen().includes(id);}
function localSeen(){try{return JSON.parse(localStorage.getItem("relay-seen-"+uid())||"[]");}catch{return [];}}
function markLocalSeen(id){try{const a=localSeen();if(!a.includes(id)){a.push(id);localStorage.setItem("relay-seen-"+uid(),JSON.stringify(a.slice(-400)));}}catch{}}
const momentsList=()=>state.posts.filter(p=>p.kind==="moment"&&p.author_id!==uid()&&new Date(p.expires_at||new Date(p.created_at).getTime()+864e5)>new Date());
const newMomentList=()=>momentsList().filter(p=>!viewedPost(p.id));
function sparkTag(c){const sp=state.sparks.get(c?.id);return sp?'<span class="spark'+(sp.ends_soon?" soon":"")+'">⚡'+sp.days+(sp.ends_soon?' <i>⏳</i>':"")+'</span>':"";}
async function loadHome(force=false){
 if(homeJob)return homeJob;
 const owner=uid(),epoch=api.sessionEpoch;
 const job=fetchHome(force);homeJob=job;try{const r=await job;if(uid()===owner&&api.sessionEpoch===epoch){homeAt=Date.now();homeIssue="";syncHomeConnection();void autoJoinGroups();void loadMods();}return r;}catch(e){if(uid()===owner&&api.sessionEpoch===epoch){homeIssue="Could not refresh chats. Your saved conversations haven’t been removed.";syncHomeConnection();}throw e;}finally{if(homeJob===job)homeJob=null;}
}
// Groups have no invite step: if a friend put you in a group, the app joins it for you.
let modsAt=0;
async function loadMods(force=false){if(!uid()||(!force&&Date.now()-modsAt<30000))return;modsAt=Date.now();const before=[...(state.mods||[])].join()+state.isMod+state.isOwner;
 try{const [ids,me,owner,ownerId]=await Promise.all([api.rpc("relay_moderators",{}),api.rpc("relay_is_moderator",{}),api.rpc("relay_is_owner",{}).catch(()=>false),api.rpc("relay_owner_id",{}).catch(()=>null)]);state.isOwner=owner===true;state.ownerId=C.validUUID(ownerId)?ownerId:null;window.__relayOwner=state.isOwner;applyPrefs();state.mods=new Set((ids||[]).map(x=>typeof x==="string"?x:x.relay_moderators||x.user_id||x));state.isMod=me===true;}catch{state.mods=state.mods||new Set();state.isMod=false;state.isOwner=false;}
 if(before!==[...state.mods].join()+state.isMod+state.isOwner&&!state.modal){if(state.view==="chat"){const c=state.chat,other=c?.kind==="direct"?state.members.find(m=>m.conversation_id===c.id&&m.user_id!==uid())?.user_id:null;const screen=app.querySelector(".chat-screen");if(screen&&screen.classList.contains("mod-duo")!==modPair(c,uid(),other)){const input=$("message-input"),draft=input?.value||"";render();if($("message-input"))$("message-input").value=draft;}}else render();}}
// The owner always shows as a mod, even before the moderation database update is run (badge only; banning still needs the server).
const isOwnerUser=id=>!!id&&(id===state.ownerId||(id===uid()&&state.isOwner));
const ownerBadge=id=>isOwnerUser(id)?'<span class="owner-badge" title="Relay owner">👑 OWNER</span>':"";
function ownerOrbit(){return '<span class="own-orbit" aria-hidden="true"><i>⚡</i><i>💬</i><i>📸</i><i>💛</i></span><span class="own-crown" aria-hidden="true">👑</span><span class="own-pulse" aria-hidden="true"></span><span class="own-pulse p2" aria-hidden="true"></span>';}
function moderatorOrbit(){return '<span class="mod-orbit" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i></span><span class="mod-shield-fx" aria-hidden="true">'+icon("shield",true)+'</span>';}
function ownerFx(){return '<div class="own-aurora" aria-hidden="true"></div><div class="own-stars" aria-hidden="true">'+Array.from({length:5},(_,i)=>'<i style="--t:'+(i*1.7).toFixed(1)+'s;--y:'+(8+i*13)+'%"></i>').join("")+'</div>';}
let ownerBurstKey="";
function ownerBurst(){if(reduceMotion())return;const host=document.querySelector(".is-owner .hero-av,.is-owner .pf-art");if(!host){ownerBurstKey="";return;}const key=state.view+"|"+state.tab+"|"+(state.person?.id||"");if(key===ownerBurstKey)return;ownerBurstKey=key;
 const r=host.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,cols=["#ffd76a","#ff6a3d","#ff3d8b","#9b7bff","#3ee0a0","#fff"];
 for(let i=0;i<26;i++){const el=document.createElement("i");el.className="own-confetti";el.style.cssText="left:"+cx+"px;top:"+cy+"px;background:"+cols[i%cols.length]+";width:"+(5+i%4*2)+"px;height:"+(8+i%3*3)+"px";document.body.appendChild(el);
  const a=Math.random()*Math.PI*2,d=120+Math.random()*180;el.animate([{transform:"translate(-50%,-50%) rotate(0deg)",opacity:1},{transform:"translate("+(Math.cos(a)*d)+"px,"+(Math.sin(a)*d+140)+"px) rotate("+(360+Math.random()*540)+"deg)",opacity:0}],{duration:1300+Math.random()*700,easing:"cubic-bezier(.16,1,.3,1)"}).onfinish=()=>el.remove();}}
const isModUser=id=>!!id&&(!!state.mods?.has(id)||isOwnerUser(id));
const modBadge=id=>(isOwnerUser(id)?'<span class="owner-mini" title="Relay owner">👑</span>':"")+(isModUser(id)?'<span class="mod-badge" title="Relay moderator">'+icon("shield",true)+'MOD</span>':"");
const staffBadges=id=>ownerBadge(id)+modBadge(id);
const autoJoinTried=new Set();
async function autoJoinGroups(){const me=uid();if(!me)return;const pend=state.conversations.filter(c=>c.kind==="group"&&myMembership(c)?.status==="pending"&&!autoJoinTried.has(c.id));if(!pend.length)return;
 let joined=0;for(const c of pend){autoJoinTried.add(c.id);try{await api.rpc("respond_group",{p_conversation:c.id,p_accept:true});joined++;}catch{}}
 if(joined&&uid()===me){await refreshAndRender().catch(()=>{});}}
// Opening the inbox is a local acknowledgement, not proof that locked text was decrypted.
const inboxOpenedCache=new Map();
function inboxOpenedKey(cid){return "relay-inbox-opened:"+uid()+":"+cid;}
function inboxOpenedAt(cid){const key=inboxOpenedKey(cid);let stored=0;try{stored=Number(localStorage.getItem(key))||0;}catch{}return Math.max(stored,inboxOpenedCache.get(key)||0);}
function noteInboxOpened(cid,rows){if(document.hidden||!uid())return;const max=rows.reduce((at,m)=>{const t=Date.parse(m.created_at);return m.sender_id!==uid()&&Number.isFinite(t)?Math.max(at,t):at;},inboxOpenedAt(cid));if(max){const key=inboxOpenedKey(cid);inboxOpenedCache.set(key,max);try{localStorage.setItem(key,String(max));}catch{}}state.unread.delete(cid);mentionInbox.delete(cid);}
function syncHomeConnection(){const el=$("home-connection");if(el){el.hidden=!homeIssue;el.querySelector("span").textContent=homeIssue;}}
async function fetchHome(force=false){
 const owner=uid(),epoch=api.sessionEpoch;if(!owner)throw new Error("Sign in again.");
 const current=()=>uid()===owner&&api.sessionEpoch===epoch;
 const initial=!state.me;
 // Start secondary requests independently. The initial chat screen does not need posts, sparks or calls.
 const core=Promise.all([
 api.get("profiles",{select:"*",id:"eq."+owner,limit:"1"}),api.get("profiles",{select:"id,username,display_name,avatar",limit:"400"}),api.get("friendships",{select:"*",order:"created_at.desc",limit:"300"}),api.get("blocks",{select:"*"}),
 api.get("conversations",{select:"*",order:"created_at.desc",limit:"200"}),api.get("conversation_members",{select:"*",limit:"1000"}),api.get("conversation_members",{select:"*",user_id:"eq."+owner,limit:"1000"})
 ]);
 const extra=Promise.all([
 api.get("posts",{select:"*",kind:"neq.clip",order:"created_at.desc",limit:"80"}).catch(()=>state.posts.filter(p=>p.kind!=="clip")),api.get("posts",{select:"*",kind:"eq.clip",order:"created_at.desc",limit:"40"}).catch(()=>state.posts.filter(p=>p.kind==="clip")),api.get("reactions",{select:"post_id,user_id",limit:"1500"}).catch(()=>state.reactions),api.get("calls",{select:"*",ended_at:"is.null",order:"created_at.desc",limit:"30"}).catch(()=>state.calls),api.get("call_members",{select:"*",user_id:"eq."+owner,limit:"100"}).catch(()=>state.callMembers),
 api.rpc("my_sparks").catch(()=>[...state.sparks.values()]),api.get("post_views",{select:"post_id,viewer",limit:"2000"}).catch(()=>state.views)
 ]);
 const [me,profiles,friendships,blocks,chats,roster,own]=await core;
 if(!current())return;
 if(![me,profiles,friendships,blocks,chats,roster,own].every(Array.isArray))throw new Error("Relay returned an incomplete chat list. Retry.");
 if(!me[0]||me[0].id!==owner)throw new Error("Could not verify your Relay profile. Retry.");
 // Explicit own-membership query avoids the global roster limit hiding a user's chats.
 // The separate roster may race a membership update; use its own rows only for other members.
 const members=[...roster.filter(m=>m.user_id!==owner),...own.filter(m=>m.user_id===owner)];
 homeReady=true;homeIssue="";
 state.me=me[0];if(!textDevice&&!textDeviceJob)void refreshTextSetup();state.profiles=new Map((profiles||[]).map(p=>[p.id,p]));state.profiles.set(owner,state.me);
 state.friendships=friendships||[];state.blocks=blocks||[];state.conversations=chats||[];pruneChatSnapshots(state.members,members||[],state.conversations);state.members=members||[];
 if(state.view==="chat"&&state.chat?.kind==="group"&&!state.members.some(m=>m.conversation_id===state.chat.id&&m.user_id===owner&&m.status==="accepted")){state.chat=null;state.messages=[];state.view="";hideSheet();closeViewer();render();toast("You’re no longer in this group.");}
 if(initial){bootLoading=false;render();}
 const ids=allowedChats().map(c=>c.id);
 const recent=ids.length?await getMessages({conversation_id:"in.("+ids.join(",")+")",order:"created_at.desc",limit:"200"},"id,conversation_id,sender_id,body,kind,created_at,mention_ids"):[];
 if(!current())return;
 queueChatPreloads(recent);
 const flickIds=(recent||[]).filter(m=>m.flick).map(m=>m.id);
 const [secondary,opens]=await Promise.all([extra,flickIds.length?api.get("flick_opens",{select:"message_id,user_id,opened_at",message_id:"in.("+flickIds.join(",")+")"}).catch(()=>state.opens):[]]);
 if(!current())return;
 const [posts,clips,reactions,calls,callMembers,sparks,views]=secondary;
 state.posts=[...(posts||[]).filter(p=>p.kind!=="clip"),...(clips||[]).filter(p=>p.kind==="clip")];state.reactions=reactions||[];state.calls=calls||[];state.callMembers=callMembers||[];state.opens=opens||[];state.sparks=new Map((sparks||[]).map(x=>[x.conversation_id,x]));state.views=views||[];
 noticeIncoming(recent||[]);
 state.unopened=new Set((recent||[]).filter(m=>m.flick&&m.sender_id!==owner&&!openedBy(m.id,owner)).map(m=>m.id?m.conversation_id:""));
 state.latest=new Map();state.unread=new Map();mentionInbox.clear();
 for(const m of recent||[]){if(!state.latest.has(m.conversation_id))state.latest.set(m.conversation_id,m);const c=state.conversations.find(x=>x.id===m.conversation_id);if(m.sender_id!==owner&&c&&Date.parse(m.created_at)>Math.max(new Date(myMembership(c)?.last_read_at||0).getTime()||0,inboxOpenedAt(c.id)))state.unread.set(c.id,(state.unread.get(c.id)||0)+1);}
 for(const m of recent||[]){const c=state.conversations.find(x=>x.id===m.conversation_id);if(c&&m.sender_id!==owner&&m.mention_ids?.includes(owner)&&Date.parse(m.created_at)>Math.max(new Date(myMembership(c)?.last_read_at||0).getTime()||0,inboxOpenedAt(c.id)))mentionInbox.add(c.id);}
 const snapshot=JSON.stringify([[...state.sparks],state.opens.length,state.views.length,[...state.unopened],state.me,state.friendships,state.conversations,state.members.map(m=>m.conversation_id+m.user_id+m.status),state.posts,state.reactions,state.calls,state.callMembers,[...state.latest],[...state.unread]]);
 const changed=snapshot!==state.lastHomeKey;state.lastHomeKey=snapshot;
 if(force||changed){if(!state.navDragging&&!state.modal&&!state.view&&state.tab!=="camera"&&!state.attachment&&!state.mediaStream&&!document.activeElement?.matches("input,textarea,select"))render();}
}
// Keep the chat inside the visual viewport, not the iOS layout viewport.
// WebKit may pan the visual viewport independently when focusing a textarea.
function installIOSChatViewport(){
 if(window.RelayNative||window.RelayIOSChatViewportV2||!(/iPad|iPhone|iPod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)))return;
 const root=document.documentElement,main=document.getElementById("app"),vv=window.visualViewport;
 if(!main||!vv)return;
 window.RelayIOSChatViewportV2=true;
 let height=0,top=0,width=0,fullHeight=0,frame=0,active=false,pin=false;
 const set=(name,value)=>{if(root.style.getPropertyValue(name)!==value)root.style.setProperty(name,value);};
 function sync(){
  frame=0;
  const screen=main.firstElementChild;
  if(!screen?.classList.contains("chat-screen")){
   if(active){root.classList.remove("relay-ios-chat","relay-ios-keyboard");root.style.removeProperty("--relay-chat-top");root.style.removeProperty("--chat-viewport-height");}
   active=false;height=top=width=fullHeight=0;pin=false;return;
  }
  if(!Number.isFinite(vv.height)||vv.height<=0||Math.abs(vv.scale-1)>.02)return;
  const h=Math.round(vv.height),y=Math.max(0,Math.round(vv.offsetTop||0)),w=Math.round(vv.width);
  if(!active||Math.abs(w-width)>2)fullHeight=0;
  fullHeight=Math.max(fullHeight,h,window.innerHeight||0,root.clientHeight||0);
  const changing=!active||h!==height||y!==top,focused=screen.contains(document.activeElement)&&document.activeElement?.matches("textarea,input");
  root.classList.add("relay-ios-chat");root.classList.toggle("relay-ios-keyboard",fullHeight-h>95);
  set("--chat-viewport-height",h+"px");set("--relay-chat-top",y+"px");
  active=true;height=h;top=y;width=w;
  if(focused&&(pin||changing)){const list=screen.querySelector(".message-list");if(list)list.scrollTop=list.scrollHeight;}
  pin=false;
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(sync);}
 new MutationObserver(schedule).observe(main,{childList:true});
 vv.addEventListener("resize",schedule,{passive:true});vv.addEventListener("scroll",schedule,{passive:true});
 window.addEventListener("resize",schedule,{passive:true});window.addEventListener("scroll",schedule,{passive:true});window.addEventListener("pageshow",schedule);
 document.addEventListener("focusin",e=>{if(main.contains(e.target)&&e.target.matches("textarea,input")){pin=true;sync();schedule();}});
 document.addEventListener("focusout",schedule);
 sync();
}

installIOSChatViewport();
let keyboardPinUntil=0,keyboardPinTimers=[],nativeKeyboardOpen=false,lastChatViewport=0;
function chatNearBottom(list=$( "message-list")){return !!list&&list.scrollHeight-list.scrollTop-list.clientHeight<150;}
function scrollChatBottom(){const list=$("message-list");if(state.view==="chat"&&list)list.scrollTop=list.scrollHeight;}
function pinChatBottom(){
 if(state.view!=="chat")return;keyboardPinUntil=Date.now()+550;
 keyboardPinTimers.forEach(clearTimeout);keyboardPinTimers=[];
 scrollChatBottom();requestAnimationFrame(scrollChatBottom);
 for(const ms of [80,180,350,520])keyboardPinTimers.push(setTimeout(scrollChatBottom,ms));
}
function syncChatViewport(){
 if(state.view!=="chat")return;
 const h=window.visualViewport?.height||window.innerHeight;
 if(!window.RelayNative&&h>0&&(!window.visualViewport||Math.abs(window.visualViewport.scale-1)<.02))document.documentElement.style.setProperty("--chat-viewport-height",Math.round(h)+"px");
 const resized=Math.abs(h-lastChatViewport)>1;lastChatViewport=h;
 if(resized&&(document.activeElement?.id==="message-input"||nativeKeyboardOpen||Date.now()<keyboardPinUntil))pinChatBottom();
}
window.RelayKeyboardChanged=open=>{const changed=Boolean(open)!==nativeKeyboardOpen;nativeKeyboardOpen=Boolean(open);if(changed&&nativeKeyboardOpen&&state.view==="chat")pinChatBottom();syncChatViewport();};
document.addEventListener("focusin",e=>{if(e.target.id==="message-input"){syncChatViewport();pinChatBottom();}});
window.addEventListener("resize",syncChatViewport,{passive:true});
window.visualViewport?.addEventListener("resize",syncChatViewport,{passive:true});
let chatRawSignature="",chatAuxAt=0;
const chatSnapshots=new Map(),chatRawRequests=new Map();
let preloadOwner=null,preloadRunning=false,preloadRequested=[],preloadEpoch=0;
function chatRoster(members,cid){return members.filter(m=>m.conversation_id===cid&&m.status==="accepted").map(m=>m.user_id).sort().join("|");}
function forgetChatSnapshot(cid){chatSnapshots.delete(cid);textDirectoryCache.delete(cid);}
function pruneChatSnapshots(previous,next,conversations){
 const permitted=new Set(conversations.map(c=>c.id));
 for(const cid of new Set([...chatSnapshots.keys(),...textDirectoryCache.keys()])){
  if(!permitted.has(cid)||chatRoster(previous,cid)!==chatRoster(next,cid))forgetChatSnapshot(cid);
 }
}
function readChatSnapshot(cid){
 const snap=chatSnapshots.get(cid);if(!snap||snap.owner!==uid()||Date.now()-snap.at>90000||snap.roster!==chatRoster(state.members,cid))return null;
 return snap;
}
function rememberChatSnapshot(cid,owner,raw,ordered,roster=chatRoster(state.members,cid)){
 if(uid()!==owner||roster!==chatRoster(state.members,cid)||!state.conversations.some(c=>c.id===cid&&myMembership(c)?.status==="accepted"))return;
 chatSnapshots.delete(cid);chatSnapshots.set(cid,{owner,at:Date.now(),signature:JSON.stringify(raw||[]),rows:ordered,roster});
 while(chatSnapshots.size>6)chatSnapshots.delete(chatSnapshots.keys().next().value);
}
function fetchChatRaw(cid){
 const owner=uid(),key=owner+":"+cid;let job=chatRawRequests.get(key);if(job)return job;
 job=getMessages({conversation_id:"eq."+cid,order:"created_at.desc",limit:"150"},"*").finally(()=>{if(chatRawRequests.get(key)===job)chatRawRequests.delete(key);});
 chatRawRequests.set(key,job);return job;
}
function queueChatPreloads(recent){
 if(!state.me||document.hidden||callsController.active)return;
 const owner=uid(),allowed=new Set(allowedChats().map(c=>c.id));
 if(preloadOwner!==owner){preloadOwner=owner;preloadRequested=[];}
 const first=[...new Set((recent||[]).map(m=>m.conversation_id))].filter(id=>allowed.has(id)&&id!==state.chat?.id).slice(0,4);
 preloadRequested=first.filter(id=>{
  const snap=readChatSnapshot(id);
  if(!snap)return true;
  const latest=recent.find(m=>m.conversation_id===id);
  return !!latest&&snap.rows.at(-1)?.id!==latest.id;
 });
 if(preloadRunning||!preloadRequested.length)return;
 const epoch=preloadEpoch;preloadRunning=true;
 setTimeout(async()=>{
  try{
   while(uid()===owner&&epoch===preloadEpoch&&preloadRequested.length&&!document.hidden&&!callsController.active){
    const cid=preloadRequested.shift();if(!allowedChats().some(c=>c.id===cid)||state.chat?.id===cid)continue;
    const roster=chatRoster(state.members,cid);
    try{const raw=await fetchChatRaw(cid);if(uid()!==owner||epoch!==preloadEpoch)return;const rows=await decodeTextRows(cid,raw||[],{quiet:true});if(epoch!==preloadEpoch||state.chat?.id===cid)continue;rememberChatSnapshot(cid,owner,raw,[...rows].reverse(),roster);}catch{}
   }
  }finally{if(epoch===preloadEpoch)preloadRunning=false;}
 },120);
}

async function loadChat(force=false){
 if(!state.chat||state.view!=="chat")return;
 const cid=state.chat.id;if(chatLoadJob&&chatLoadCid===cid){if(!force)return chatLoadJob;const old=chatLoadJob;await old.catch(()=>{});if(state.chat?.id!==cid||state.view!=="chat")return;if(chatLoadJob===old){chatLoadJob=null;chatLoadCid=null;}if(chatLoadJob)return chatLoadJob;}
 const job=fetchChat(force);chatLoadJob=job;chatLoadCid=cid;
 try{return await job;}finally{if(chatLoadJob===job){chatLoadJob=null;chatLoadCid=null;}}
}
async function fetchChat(force=false){
 const current=state.chat.id,owner=uid(),still=()=>uid()===owner&&state.chat?.id===current&&state.view==="chat";
 const roster=chatRoster(state.members,current),raw=await fetchChatRaw(current);
 if(!still())return;
 const signature=JSON.stringify(raw||[]),changed=signature!==chatRawSignature;
 let ordered=state.messages;
 if(force||changed||ordered.some(m=>m.textLocked&&m.lockAction)){
  const rows=await decodeTextRows(current,raw||[]);if(!still())return;
  ordered=[...rows].reverse();state.messages=ordered;chatRawSignature=signature;
  for(const m of ordered)pendingTextRows.delete(m.id);
  const key=JSON.stringify(ordered.map(x=>[x.id,x.textLocked||false,x.body]));
  if(force||key!==state.lastChatKey){state.lastChatKey=key;refreshChatMessages(force);refreshPinned();}
  
 }
 rememberChatSnapshot(current,owner,raw,ordered,roster);
 if(force||changed||Date.now()-chatAuxAt>6000){
  chatAuxAt=Date.now();void loadSharedWall(current);
  const ids=ordered.map(m=>m.id),fids=ordered.filter(m=>m.flick).map(m=>m.id);
  const [rx,pins,opens]=await Promise.all([ids.length?api.get("message_reactions",{message_id:"in.("+ids.join(",")+")",limit:"1000"}).catch(()=>[]):[],api.get("chat_pins",{conversation_id:"eq."+current,limit:"1"}).catch(()=>[]),state.v2&&fids.length?api.get("flick_opens",{select:"message_id,user_id,opened_at",message_id:"in.("+fids.join(",")+")"}).catch(()=>[]):[]]);
  if(!still())return;
  const before=JSON.stringify([messageReactions,pinnedMessage,state.opens.length]);
  messageReactions=rx||[];pinnedMessage=pins?.[0]||null;const known=new Set(state.opens.map(x=>x.message_id+x.user_id));for(const x of opens||[])if(!known.has(x.message_id+x.user_id))state.opens.push(x);
  if(before!==JSON.stringify([messageReactions,pinnedMessage,state.opens.length])){refreshPinned();refreshChatMessages();}
 }
 if(still()&&!document.hidden)noteInboxOpened(current,ordered);
 const mine=state.members.find(x=>x.conversation_id===current&&x.user_id===owner);
 if(!document.hidden&&!ordered.some(m=>m.textLocked&&m.sender_id!==owner&&new Date(m.created_at)>new Date(mine?.last_read_at||0))&&ordered.some(m=>m.sender_id!==owner&&new Date(m.created_at)>new Date(mine?.last_read_at||0))){
  const previous=mine?.last_read_at,at=new Date().toISOString();if(mine)mine.last_read_at=at;void api.rpc("mark_read",{p_conversation:current}).catch(()=>{if(mine&&mine.last_read_at===at)mine.last_read_at=previous;});
 }
}
// Presence avatars: update in place so they don't re-animate every poll; leaving fades out.
function renderPresence(el,here,typingIds,names){
 el.classList.add("presence-row");
 let label=el.querySelector(".sr-only");if(!label){label=document.createElement("span");label.className="sr-only";el.appendChild(label);}
 label.textContent=names.length?(names.length===1?names[0]+" is typing":names.join(", ")+" are typing"):here.length?here.map(id=>display(profile(id))).join(", ")+" in chat":"";
 const want=new Set(here.slice(0,6));
 for(const node of [...el.querySelectorAll(".pres[data-uid]")]){if(!want.has(node.dataset.uid)&&!node.classList.contains("leaving")){node.classList.add("leaving");setTimeout(()=>{if(node.classList.contains("leaving"))node.remove();if(!el.querySelector(".pres:not(.leaving)"))el.hidden=true;},260);}}
 for(const id of want){let node=el.querySelector('.pres[data-uid="'+CSS.escape(id)+'"]');
  if(!node){node=document.createElement("span");node.className="pres";node.dataset.uid=id;node.innerHTML='<span class="pres-av">'+avatar(profile(id),"s")+'</span><span class="pres-bubble"><span class="typing-dots"><i></i><i></i><i></i></span></span>';el.insertBefore(node,label);}
  node.classList.remove("leaving");node.classList.toggle("typing",typingIds.includes(id));node.title=display(profile(id))+(typingIds.includes(id)?" is typing":" is here");}
 if(want.size)el.hidden=false;
}
// Hold a message to react.
let rxTimer=null,rxStart=null,rxFired=false;
function closeReactPop(){document.querySelector(".react-pop")?.remove();document.querySelector(".rx-held")?.classList.remove("rx-held");}
function openReactPop(msgEl){closeReactPop();const id=msgEl.id.slice(4);const m=state.messages.find(x=>x.id===id);if(!m||legacyHistory)return;
 hap("long");msgEl.classList.add("rx-held");const mine=messageReactions.find(r=>r.message_id===id&&r.user_id===uid())?.emoji;
 const pop=document.createElement("div");pop.className="react-pop";pop.innerHTML=MESSAGE_EMOJIS.map(e=>'<button class="'+(mine===e?"on":"")+'" data-action="react-message" data-id="'+esc(id+"|"+e)+'">'+e+'</button>').join("")+'<button class="rx-more" data-action="message-options" data-id="'+esc(id)+'" aria-label="More">'+icon("more",true)+'</button>';
 document.body.appendChild(pop);const r=(msgEl.querySelector(".tl-body,.bubble")||msgEl).getBoundingClientRect(),w=pop.offsetWidth,h=pop.offsetHeight;
 let top=r.top-h-8;if(top<60)top=r.bottom+8;pop.style.top=Math.round(top)+"px";pop.style.left=Math.round(Math.max(8,Math.min(innerWidth-w-8,r.left)))+"px";}
document.addEventListener("pointerdown",e=>{if(!e.target.closest?.(".react-pop"))closeReactPop();const el=e.target.closest?.("#message-list [id^=msg-]");if(!el||e.target.closest("button,a,video,audio,.flick-tile"))return;rxFired=false;rxStart={x:e.clientX,y:e.clientY};clearTimeout(rxTimer);rxTimer=setTimeout(()=>{rxFired=true;openReactPop(el);},420);},true);
document.addEventListener("pointermove",e=>{if(rxStart&&Math.hypot(e.clientX-rxStart.x,e.clientY-rxStart.y)>10){clearTimeout(rxTimer);rxStart=null;}},true);
["pointerup","pointercancel"].forEach(n=>document.addEventListener(n,()=>{clearTimeout(rxTimer);rxStart=null;},true));
document.addEventListener("click",e=>{if(rxFired&&e.target.closest?.("#message-list")){rxFired=false;e.preventDefault();e.stopPropagation();return;}if(e.target.closest?.(".react-pop button"))setTimeout(closeReactPop,0);},true);
document.addEventListener("contextmenu",e=>{if(e.target.closest?.("#message-list [id^=msg-]"))e.preventDefault();});
document.addEventListener("scroll",()=>closeReactPop(),true);
let heartbeatAt=0,presenceAt=0,presenceCid=null,presenceSeen=new Map(),presenceVals=new Map();
function hasLockedUnread(cid){const mine=state.members.find(x=>x.conversation_id===cid&&x.user_id===uid());return state.messages.some(m=>m.conversation_id===cid&&m.textLocked&&m.sender_id!==uid()&&new Date(m.created_at)>new Date(mine?.last_read_at||0));}
let typingInterval=null,typingTimeout=null,typingChat=null,typingSent=0,typingReceiveBusy=false;
const noticeIds=new Map(),mentionNoticeIds=new Map(),mentionInbox=new Set();let noticeReady=false;
function webNotificationsEnabled(){try{return localStorage.getItem("relay_web_notifications")==="on"&&globalThis.Notification?.permission==="granted";}catch{return false;}}
const WEB_PUSH_PUBLIC="BNCfWxjrVzMmfyCF2XUZWdga9P4zmP2o7CggMZBKS6ecR8jvXFnJsvKqlVAY7miy0UQpgakwlMoBZm9v27TxIyk";
let webPushRegistered=false;
function pushKey(){const x=WEB_PUSH_PUBLIC.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(x+"=".repeat((4-x.length%4)%4)),c=>c.charCodeAt(0));}
async function registerWebPush(allowNew=true){
 if(window.RelayNative||!webNotificationsEnabled()||!navigator.serviceWorker||!window.PushManager)return false;
 const owner=uid();if(!owner)return false;
 const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error("Relay notification service is still starting")),5000))]);
 let sub=await reg.pushManager.getSubscription();
 if(!sub&&allowNew)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKey()});
 if(!sub||uid()!==owner)return false;
 const obj=sub.toJSON();await api.rpc("register_relay_push",{p_endpoint:obj.endpoint,p_p256dh:obj.keys.p256dh,p_auth:obj.keys.auth,p_typing:!!prefs.typingNotifications});
 if(uid()!==owner)return false;webPushRegistered=true;pushEndpoint=obj.endpoint;void setPushForeground(!document.hidden);return true;
}
let pushEndpoint="",pushHeartbeat=null;
function setPushForeground(visible){
 if(!pushEndpoint||window.RelayNative||!api.session?.access_token)return Promise.resolve();
 // keepalive lets backgrounding release the suppression before iOS suspends JS.
 return fetch(api.url+"/rest/v1/rpc/set_relay_push_foreground",{method:"POST",headers:{apikey:api.key,Authorization:"Bearer "+api.session.access_token,"Content-Type":"application/json"},body:JSON.stringify({p_endpoint:pushEndpoint,p_foreground:visible}),keepalive:true}).catch(()=>{});
}
function clearWebAlerts(){if(window.RelayNative)return;void navigator.serviceWorker?.getRegistration?.().then(reg=>reg?.getNotifications?.()).then(rows=>(rows||[]).forEach(n=>{if(/^relay-(message|chat|typing|mention)-/.test(n.tag||""))n.close();})).catch(()=>{});}
document.addEventListener("visibilitychange",()=>{void setPushForeground(!document.hidden);if(!document.hidden)clearWebAlerts();});
window.addEventListener("pagehide",()=>void setPushForeground(false));
pushHeartbeat=setInterval(()=>{if(!document.hidden)void setPushForeground(true);},12000);
async function removeWebPush(){
 webPushRegistered=false;pushEndpoint="";
 if(window.RelayNative||!navigator.serviceWorker)return;
 try{const reg=await navigator.serviceWorker.getRegistration(),sub=await reg?.pushManager?.getSubscription();
 if(sub){try{if(uid())await api.rpc("unregister_relay_push",{p_endpoint:sub.endpoint});}finally{await sub.unsubscribe();}}}catch{}
}
async function toggleChatNotifications(){
 if(window.RelayNative?.chatNotificationsEnabled){const on=!window.RelayNative.chatNotificationsEnabled();window.RelayNative.setChatNotifications(on);toast(on?"Chat notifications enabled":"Chat notifications disabled");render();return;}
 if(!globalThis.Notification){toast("Install Relay to the Home Screen to use notifications on supported iPhones.");return;}
 if(webNotificationsEnabled()){localStorage.removeItem("relay_web_notifications");await removeWebPush();toast("Chat notifications disabled");render();return;}
 try{const permission=await Notification.requestPermission();if(permission==="granted"){
  localStorage.setItem("relay_web_notifications","on");try{const live=await registerWebPush(true);toast(live?"Background chat notifications enabled":"Chat notifications enabled while Relay is running");}catch{toast("Permission granted, but background push registration failed. Try toggling again.");}
 }else toast("Allow notifications in your browser or device settings.");render();}catch(e){err(e);}
}

function iosInstalled(){return !window.RelayNative&&(/iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)&&(navigator.standalone===true||matchMedia("(display-mode: standalone)").matches);}
function notificationPromptKey(){return "relay-ios-notification-choice:"+uid();}
function maybeAskIOSNotifications(){
 if(!uid()||!iosInstalled()||!globalThis.Notification||webNotificationsEnabled()||state.modal||Notification.permission==="denied")return;
 try{if(localStorage.getItem(notificationPromptKey()))return;}catch{}
 sheet("Turn on notifications",'<div class="notify-onboarding"><div class="notify-symbol">'+icon("bell")+'</div><h3>Don’t miss your friends</h3><p>Allow Relay to notify you about messages and @mentions, even when the app is closed. You can change this anytime in Settings.</p><button class="btn full grad" data-action="ios-notify-opt-in">Enable notifications</button><button class="text-action" data-action="ios-notify-skip">Not now</button></div>',"ios-notify");
}
function finishIOSNotificationPrompt(enable){try{localStorage.setItem(notificationPromptKey(),enable?"enable":"skip");}catch{}hideSheet();if(enable)void toggleChatNotifications();}
function noticeIncoming(rows){
 if(!uid())return;
 const last=new Map(),mentions=new Map();
 for(const m of rows){if(m.sender_id!==uid()){if(!last.has(m.conversation_id))last.set(m.conversation_id,m);if(m.mention_ids?.includes(uid())&&!mentions.has(m.conversation_id))mentions.set(m.conversation_id,m);}}
 if(noticeReady){
  for(const [cid,m]of last){
   const hit=mentions.get(cid),mentioned=!!(hit&&mentionNoticeIds.get(cid)!==hit.id&&Date.parse(hit.created_at)>Date.now()-30000&&Date.parse(hit.created_at)>inboxOpenedAt(cid)),previous=noticeIds.get(cid),c=state.conversations.find(x=>x.id===cid);
   if(!c||(!mentioned&&previous===m.id)||new Date(m.created_at)<Date.now()-30000||new Date(m.created_at)<=new Date(myMembership(c)?.last_read_at||0))continue;
   if(state.view==="chat"&&state.chat?.id===cid&&!document.hidden)continue;
   const who=titleFor(c);
   // Visible chats update their unread indicators; no notification banner while in Relay.
   if(document.hidden&&!window.RelayNative&&webNotificationsEnabled()&&!webPushRegistered){
    const options={body:mentioned?"You were @mentioned":"Open Relay to read it.",tag:"relay-"+(mentioned?"mention":"chat")+"-"+cid,icon:"icon-192.png"};
    try{if(navigator.serviceWorker?.getRegistration)navigator.serviceWorker.getRegistration().then(reg=>{if(reg)return reg.showNotification("New chat from "+who,options);new Notification("New chat from "+who,options);}).catch(()=>{});else new Notification("New chat from "+who,options);}catch{}
   }
  }
 }
 for(const [cid,m]of last)noticeIds.set(cid,m.id);for(const [cid,m]of mentions)mentionNoticeIds.set(cid,m.id);noticeReady=true;
}
let typingNoticeBusy=false,typingNoticeAt=0;const typingNoticeSeen=new Map();
async function checkTypingNotices(){
 const owner=uid();if(!owner||typingNoticeBusy||Date.now()-typingNoticeAt<3500||!prefs.typingNotifications)return;
 typingNoticeAt=Date.now();typingNoticeBusy=true;
 try{const rows=await api.get("chat_typing_alerts",{select:"conversation_id,user_id,started_at",user_id:"neq."+owner,limit:"50"});
  if(uid()!==owner)return;
  for(const r of rows||[]){if(!C.validUUID(r.conversation_id)||!C.validUUID(r.user_id)||Date.now()-new Date(r.started_at)>15000)continue;
   const key=r.conversation_id+":"+r.user_id;if(typingNoticeSeen.get(key)===r.started_at)continue;typingNoticeSeen.set(key,r.started_at);
   if(state.view==="chat"&&state.chat?.id===r.conversation_id&&!document.hidden)continue;
   if(window.RelayNative)continue;
   // The live chat / chat list already shows typing status.
   if(webNotificationsEnabled()&&!webPushRegistered&&document.hidden){const options={body:"A friend is typing…",tag:"relay-typing-"+r.conversation_id,icon:"icon-192.png"};
    const reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.showNotification("Relay Social",options);else new Notification("Relay Social",options);}
  }
  if(typingNoticeSeen.size>500)typingNoticeSeen.clear();
 }catch{}finally{typingNoticeBusy=false;}
}
function stopTyping(){
 clearTimeout(typingTimeout);typingTimeout=null;const cid=typingChat;typingChat=null;typingSent=0;
 if(cid&&uid())void api.rpc("set_chat_typing",{p_conversation:cid,p_typing:false}).catch(()=>{});
}
function sendTyping(){
 const cid=state.chat?.id;const input=$("message-input");
 if(!uid()||legacyHistory||state.view!=="chat"||document.hidden||!cid||!input?.value.trim()){stopTyping();return;}
 if(typingChat&&typingChat!==cid)stopTyping();
 typingChat=cid;const now=Date.now();
 if(now-typingSent>=1800){typingSent=now;void api.rpc("set_chat_typing",{p_conversation:cid,p_typing:true}).catch(()=>{});}
 clearTimeout(typingTimeout);typingTimeout=setTimeout(stopTyping,3000);
}
async function pollTyping(){
 if(typingReceiveBusy||!uid()||document.hidden)return;
 if(state.view!=="chat"){if(!state.view&&state.tab==="chats"&&prefs.typingList)void pollTypingList();return;}
 const cid=state.chat?.id;if(!cid)return;typingReceiveBusy=true;
 const now=Date.now();
 if(now-heartbeatAt>6000&&!hasLockedUnread(cid)){heartbeatAt=now;void api.rpc("mark_read",{p_conversation:cid}).catch(()=>{});}
 if(presenceCid!==cid){presenceCid=cid;presenceSeen=new Map();presenceVals=new Map();presenceAt=0;}
 try{const [rows]=await Promise.all([api.get("chat_typing",{select:"user_id",conversation_id:"eq."+cid,user_id:"neq."+uid()}),now-presenceAt>3000?api.get("conversation_members",{select:"user_id,last_read_at",conversation_id:"eq."+cid,status:"eq.accepted",user_id:"neq."+uid()}).then(r=>{presenceAt=Date.now();for(const x of r||[]){if(x.user_id===uid())continue;const prev=presenceVals.get(x.user_id),v=x.last_read_at||"";if(prev===undefined){if(v&&Math.abs(Date.now()-new Date(v))<15000)presenceSeen.set(x.user_id,Date.now());}else if(v&&v!==prev)presenceSeen.set(x.user_id,Date.now());presenceVals.set(x.user_id,v);}}).catch(()=>{}):null]);
  if(state.chat?.id!==cid||state.view!=="chat")return;
  const el=$("typing-status");if(!el)return;const near=chatNearBottom();const names=(rows||[]).map(x=>display(profile(x.user_id)));
  const typingIds=(rows||[]).map(x=>x.user_id),here=[...new Set([...[...presenceSeen].filter(([,t])=>Date.now()-t<16000).map(([id])=>id),...typingIds])];
  document.querySelector(".chat-head3")?.classList.toggle("is-typing",names.length>0);
  renderPresence(el,here,typingIds,names);if(here.length&&(near||Date.now()<keyboardPinUntil))requestAnimationFrame(scrollChatBottom);
 }catch{}finally{typingReceiveBusy=false;}
}
document.addEventListener("input",e=>{if(e.target.id==="message-input"){sendTyping();refreshMentionPicker();}});
function poll(){
 if(!window.RelayNative&&webNotificationsEnabled())void registerWebPush(false).catch(()=>{});
 clearInterval(typingInterval);typingInterval=setInterval(()=>{void checkMentions();void pollTyping();void checkTypingNotices();},1600);
 clearInterval(chatPoll);chatPoll=setInterval(()=>{if(uid()&&!document.hidden&&state.view==="chat")void loadChat().catch(()=>{});},2400);
 clearInterval(state.poll);state.poll=setInterval(async()=>{if(!uid()||state.loading||document.hidden||(callsController.active&&Date.now()-homeAt<24000))return;state.loading=true;try{await loadHome();updateIncoming();if(state.view==="chat"){updateCallBanner();const visible=visibleChatMessages(),last=visible.find(m=>m.id===C.latestReceiptMessageId(visible,uid()));if(last&&!last.localStatus){const host=$("msg-"+last.id)?.nextElementSibling;const receipt=host?.querySelector(".read-receipt"),next=readReceipt(last,last.id);if(receipt&&next)receipt.outerHTML=next;else if(host&&next)host.insertAdjacentHTML("beforeend",next);}}else if(!state.modal&&!state.view&&state.tab==="chats"&&!callsController.active&&incomingCall())updateIncoming();}catch(e){if(!api.session){stopSession();authScreen();}}finally{state.loading=false;}},8000);
}
function refreshHomeOnReturn(){if(uid()&&state.me&&!document.hidden&&!callsController.active&&(homeIssue||Date.now()-homeAt>8000))void loadHome(true).catch(()=>{});}
window.addEventListener("online",refreshHomeOnReturn);
document.addEventListener("visibilitychange",refreshHomeOnReturn);
function incomingCall(){return state.calls.find(c=>c.creator!==uid()&&Date.now()-new Date(c.created_at).getTime()<120000&&!state.callMembers.find(m=>m.call_id===c.id&&["declined","left"].includes(m.state)));}
function incomingHtml(){const c=incomingCall();if(!c||callsController.active)return"";const conv=state.conversations.find(x=>x.id===c.conversation_id);return '<div class="pending-banner"><div class="row">'+avatar(profile(c.creator))+'<div class="grow"><b>'+esc(titleFor(conv))+'</b><div class="muted">Incoming '+esc(c.mode)+' call</div></div>'+btn("decline-call","Decline","end","danger",c.id)+btn("join-call","Accept","phone","primary",c.id)+'</div></div>';}
function updateIncoming(){const el=$("incoming-banner");if(el)el.innerHTML=incomingHtml();const c=incomingCall();if(!c){if(state.modal==="ring")hideSheet();incomingShown=null;return;}if(!state.modal&&!callsController.active&&incomingShown!==c.id)incomingCallSheet(c);}
function momentStrip(){const moments=state.posts.filter(p=>p.kind==="moment"),seen=new Set();const available=moments.filter(p=>!seen.has(p.author_id)&&seen.add(p.author_id));return '<div class="moments-strip"><button class="moment-item" data-action="create-moment"><span class="moment-add">'+icon("plus")+'</span>My moment</button>'+available.map(p=>'<button class="moment-item" data-action="open-post" data-id="'+esc(p.id)+'"><span class="moment-ring">'+avatar(profile(p.author_id))+'</span>'+esc(display(profile(p.author_id)))+'</button>').join("")+'</div>';}
function pinKey(){return "relay-pinned-group:"+uid();}
function pinnedGroup(){try{return localStorage.getItem(pinKey());}catch{return null;}}
function toggleGroupPin(c){try{if(pinnedGroup()===c.id)localStorage.removeItem(pinKey());else localStorage.setItem(pinKey(),c.id);}catch{toast("Pinning is unavailable on this device.");}}
function previewText(c){const m=state.latest.get(c.id);if(!m)return "Say hello";const text=m.kind==="text"?m.body:m.kind==="image"?"Photo":m.kind==="video"?"Video":"Voice note";return (m.sender_id===uid()?"You: ":c.kind==="group"?display(profile(m.sender_id))+": ":"")+text;}
function groupHighlight(c){const unread=state.unread.get(c.id)||0,people=state.members.filter(m=>m.conversation_id===c.id&&m.status==="accepted"&&m.user_id!==uid()).slice(0,3);return '<button class="pin-card" data-action="open-chat" data-id="'+esc(c.id)+'" aria-label="Open '+esc(titleFor(c))+'"><div class="pin-top"><span class="pin-label">'+icon("pin",true)+(pinnedGroup()===c.id?"Pinned group":"Recent group")+'</span><span class="pin-latest">'+(unread?unread+" new · ":"")+esc(time(state.latest.get(c.id)?.created_at||c.created_at))+'</span></div><div class="pin-body"><div class="pin-copy"><strong>'+esc(titleFor(c))+'</strong><small>'+esc(previewText(c))+'</small></div><span class="pin-avatars">'+(people.length?people.map(m=>avatar(profile(m.user_id),"s")).join(""):groupAvatar())+'</span></div></button>';}
function inboxStatus(c){
 const last=state.latest.get(c.id),n=state.unread.get(c.id)||0,call=state.calls.find(x=>x.conversation_id===c.id);
 const who=id=>id===uid()?"You":display(profile(id));
 if(call)return ["call",who(call.creator)+" started a "+call.mode+" call"];
 if(state.unopened.has(c.id))return ["flick","New Flick"];
 if(!last)return ["","Say hello"];
 if(last.flick){if(last.sender_id===uid())return ["",openedByOther(last.id)?(c.kind==="group"?"Your Flick was opened":who(state.members.find(m=>m.conversation_id===c.id&&m.user_id!==uid())?.user_id)+" opened your Flick"):"You sent a Flick · not opened yet"];return ["","You opened their Flick"];}
 if(n&&mentionInbox.has(c.id))return ["mention","@mentioned you"];
 if(n)return ["text",n===1?(last.kind==="text"?"New message":"New "+(last.kind==="image"?"photo":last.kind==="video"?"video":"voice note")):n+" new messages"];
 return ["",previewText(c)];
}
function statusBadge(cls){return cls==="flick"?'<span class="sbadge flick">'+icon("bolt")+'</span>':cls==="text"?'<span class="sbadge text">'+icon("chat")+'</span>':cls==="call"?'<span class="sbadge call">'+icon("phone")+'</span>':"";}
const typingLine='<span class="tline"><span class="typing-dots"><i></i><i></i><i></i></span>typing…</span>';
function needsYou(c){return state.unopened.has(c.id)||(state.unread.get(c.id)||0)>0||state.calls.some(x=>x.conversation_id===c.id);}
function chatRow(c){const [cls,line]=inboxStatus(c),last=state.latest.get(c.id),sp=state.sparks.get(c.id),pin=chatPref(c.id).pinned,isNew=needsYou(c);
 return '<div class="crow c2row'+(state.typingIn?.has(c.id)?" is-typing":"")+(isNew?" new":"")+'" data-cid="'+c.id+'"><button class="crow-main" data-action="open-chat" data-id="'+c.id+'"><span class="avb">'+avatarFor(c)+'</span><span class="grow"><b>'+esc(titleFor(c))+friendEmoji(c)+(c.kind==="direct"?modBadge(otherIn(c)):"")+(pin?' <span class="pinmark">'+icon("pin",true)+'</span>':"")+'</b><span class="srow"><span class="stag2 '+(cls||"plain")+'">'+(cls?'<i></i>':"")+esc(line)+'</span>'+typingLine+'</span></span><span class="c2meta"><small>'+esc(time(last?.created_at||c.created_at))+'</small>'+(cls==="flick"?'<span class="open-pill">Open</span>':sp?'<span class="spk2'+(sp.ends_soon?" soon":"")+'">⚡'+sp.days+(sp.ends_soon?" ⏳":"")+'</span>':"")+'</span></button></div>';}
function hotCard(c){const [cls,line]=inboxStatus(c),sp=state.sparks.get(c.id),last=state.latest.get(c.id);return '<button class="hot2 '+cls+'" data-action="open-chat" data-id="'+c.id+'"><span class="avb big">'+avatarFor(c)+statusBadge(cls)+'</span><span class="grow"><b>'+esc(titleFor(c))+friendEmoji(c)+'</b><span class="hot-line '+cls+'">'+esc(line)+' · '+esc(time(last?.created_at||c.created_at))+'</span></span>'+(sp?'<span class="spk'+(sp.ends_soon?" soon":"")+'">⚡'+sp.days+'</span>':"")+'</button>';}
function momentRings(){const seen=new Set(),list=[];for(const p of [...newMomentList(),...momentsList()]){if(!seen.has(p.author_id)){seen.add(p.author_id);list.push(p);}}return '<div class="rings"><button class="ring-item own-moment" data-action="tab" data-id="camera"><span class="ring-add">'+icon("plus")+'</span><span>Your Story</span></button>'+list.map(p=>{const fresh=!viewedPost(p.id);return '<button class="ring-item'+(fresh?"":" seen")+'" data-action="view-moment" data-id="'+esc(p.id)+'"><span class="ring"><span>'+avatar(profile(p.author_id))+'</span></span><span>'+esc(display(profile(p.author_id)))+'</span></button>';}).join("")+'</div>';}
// Gemma is a distinct on-device AI tool, not a human account or a member of any user chat.
const gemmaMark=()=>'<span class="gemma-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 2.5 19.8 12.2 29.5 16 19.8 19.8 16 29.5 12.2 19.8 2.5 16 12.2 12.2Z" fill="currentColor"/><circle cx="24.5" cy="7.5" r="2" fill="currentColor"/></svg></span>';
let gemmaState={phase:"missing"},gemmaRows=[],gemmaRequest=null,gemmaRecent=false,gemmaTimer=null,gemmaSnapshot="";
function getGemmaStatus(){
 if(!window.RelayNative?.gemmaStatus)return {phase:"web"};
 try{return JSON.parse(window.RelayNative.gemmaStatus());}catch{return {phase:"unsupported"};}
}
function syncGemma(){
 if(!uid())return;
 const next=getGemmaStatus(),done=gemmaRequest&&next.requestId===gemmaRequest&&!next.busy;
 if(done){if(next.result)gemmaRows.push({mine:false,text:String(next.result).slice(0,6000)});else gemmaRows.push({mine:false,text:next.detail||"No response. Try again.",error:true});gemmaRequest=null;window.RelayNative?.clearGemmaResult?.();}
 gemmaState=next;const fingerprint=JSON.stringify([next.phase,next.detail,Math.floor((next.downloaded||0)/1000000),next.busy,gemmaRows.length,gemmaRequest]);
 if(fingerprint!==gemmaSnapshot){gemmaSnapshot=fingerprint;if(state.view==="gemma"){const input=$("gemma-input"),draft=input?.value||"";render();if($("gemma-input"))$("gemma-input").value=draft;}}
}
function openGemma(){hideSheet();stopTyping();stopCamera();state.view="gemma";gemmaState=getGemmaStatus();render();clearInterval(gemmaTimer);gemmaTimer=setInterval(syncGemma,600);}
function gemmaScreen(){
 const g=gemmaState,active=g.phase==="ready"||g.phase==="thinking",busy=Boolean(g.busy),down=g.phase==="downloading"||g.phase==="verifying";
 const top='<header class="chat-head2">'+btn("back","Back","back","flat")+gemmaMark()+'<span class="grow gemma-title"><b>Gemma</b><small>@gemma_ai · AI</small></span>'+btn("gemma-options","Gemma options","more","gbtn")+'</header>';
 const rows=gemmaRows.map(m=>'<div class="message-wrap '+(m.mine?"mine":"")+'">'+(!m.mine?gemmaMark():"")+'<div class="bubble '+(m.mine?"mine":"")+'">'+esc(m.text)+'</div></div>').join("");
 let content;
 if(g.phase==="web")content='<div class="gemma-setup">'+gemmaMark()+'<h2>Gemma on Android</h2><p>The 555 MB model runs directly on compatible Android phones. iOS and desktop inference aren’t available yet.</p></div>';
 else if(g.phase==="unsupported")content='<div class="gemma-setup">'+gemmaMark()+'<h2>Device not supported</h2><p>Gemma needs a compatible arm64 Android 11 or newer device.</p></div>';
 else if(down)content='<div class="gemma-setup">'+gemmaMark()+'<h2>'+(g.phase==="verifying"?"Checking model":"Downloading Gemma")+'</h2><progress max="555" value="'+Math.min(555,Math.floor((g.downloaded||0)/1000000))+'"></progress><p>'+esc(g.detail||"Downloading model on this device")+' · '+Math.floor((g.downloaded||0)/1000000)+' MB</p></div>';
 else if(active)content='<div class="message-list gemma-messages" id="gemma-list"><div class="gemma-disclaimer">On-device Gemma 3 1B · AI can make mistakes. Only messages you type here are used.</div>'+rows+(gemmaRequest?'<div class="row gemma-thinking">'+gemmaMark()+'<span class="muted">Generating response…</span></div>':"")+'</div><form id="gemma-form" class="composer2"><label class="field glassfield"><textarea name="question" id="gemma-input" rows="1" maxlength="1000" placeholder="Ask Gemma…" '+(busy?"disabled":"")+'></textarea></label><button class="iconbtn sendbtn" type="submit" aria-label="Send to Gemma" '+(busy?"disabled":"")+'>'+icon("send")+'</button></form>';
 else content='<div class="gemma-setup">'+gemmaMark()+'<h2>Gemma 3 1B</h2><p>Install the optional 555 MB offline AI model. Your normal Relay chats are never read by Gemma.</p>'+(g.detail?'<p class="muted">'+esc(g.detail)+'</p>':"")+'<div class="row gemma-terms"><button type="button" class="text-action" data-action="gemma-terms">Model terms</button><button type="button" class="text-action" data-action="gemma-policy">Use policy</button></div><label class="checkboxrow"><input id="gemma-confirm" type="checkbox"> I have reviewed the model terms and have permission to accept them.</label><button class="btn full grad-btn" data-action="gemma-install">Download 555 MB</button></div>';
 return '<div class="screen chat-screen chat2 gemma-screen">'+top+content+'</div>';
}
function gemmaChatRow(){return gemmaRecent?'<div class="crow"><button class="crow-main" data-action="gemma-open">'+gemmaMark()+'<span class="grow"><b>Gemma <small class="muted">AI</small></b><span class="srow">On-device assistant</span></span></button>'+btn("gemma-hide","Remove Gemma from recent chats","x","qcam")+'</div>':"";}
// Bob is optional fictional entertainment, not a real person's account.
const BOB_LINES=["The library ghost just returned a book from 1893. It was three days late.","The moon has submitted a support ticket. Nobody knows why.","A very small skeleton is practicing tap dance in a haunted shoebox.","The houseplant has called an emergency meeting about a mysterious spoon.","There is a tiny wizard in the elevator. He only accepts payment in crackers.","A pumpkin filed a complaint about the weather. The clouds apologized."];
let bobRows=[],bobEnabled=false,bobTimer=null,bobUnread=false,bobLast=-1;
function bobMark(){return '<span class="gemma-mark bob-mark" aria-hidden="true">👻</span>';}
function bobMessage(){let index=Math.floor(Math.random()*BOB_LINES.length);if(index===bobLast)index=(index+1)%BOB_LINES.length;bobLast=index;bobRows.push({mine:false,text:BOB_LINES[index]});if(bobRows.length>80)bobRows.splice(0,bobRows.length-80);}
function bobSchedule(){clearTimeout(bobTimer);if(!bobEnabled||!state.me)return;bobTimer=setTimeout(()=>{if(!bobEnabled||!state.me)return;if(!document.hidden){bobMessage();bobUnread=state.view!=="bob";if(state.view==="bob"&&!$("bob-input")?.value&&!document.activeElement?.matches("#bob-input"))render();else if(!state.view&&state.tab==="chats")render();}bobSchedule();},(5+Math.random()*5)*60000);}
function bobBlocked(){try{return localStorage.getItem("relay-bob-blocked-"+uid())==="1";}catch{return false;}}
function bobChatRow(){return "";return '<div class="crow"><button class="crow-main" data-action="bob-open">'+bobMark()+'<span class="grow"><b>Bob <small class="muted">Bot</small></b><span class="srow">'+(bobEnabled?(bobUnread?"New spooky message":"Fictional spooky chat"):"Optional spooky chat")+'</span></button>'+(bobEnabled?btn("bob-off","Block Bob","x","qcam"):"")+'</div>';}
function bobScreen(){const top='<header class="chat-head2">'+btn("back","Back","back","flat")+bobMark()+'<span class="grow gemma-title"><b>Bob</b><small>@bob · Fictional bot</small></span>'+(bobEnabled?btn("bob-off","Block Bob","x","gbtn"):"")+'</header>';return '<div class="screen chat-screen chat2 gemma-screen">'+top+(bobEnabled?'<div class="message-list gemma-messages" id="bob-list"><div class="gemma-disclaimer">Bob is a scripted, fictional bot. Messages are local to this app session.</div>'+bobRows.map(m=>'<div class="message-wrap '+(m.mine?"mine":"")+'">'+(!m.mine?bobMark():"")+'<div class="bubble '+(m.mine?"mine":"")+'">'+esc(m.text)+'</div></div>').join("")+'</div><form id="bob-form" class="composer2"><label class="field glassfield"><textarea id="bob-input" name="question" rows="1" maxlength="500" placeholder="Message Bob…"></textarea></label><button class="iconbtn sendbtn" type="submit" aria-label="Send to Bob">'+icon("send")+'</button></form>':'<div class="gemma-setup">'+bobMark()+'<h2>Meet Bob</h2><p>A silly, fictional ghost bot that sends occasional spooky messages while Relay is open. No real friend is impersonated. You can block Bob any time.</p><button class="btn full grad-btn" data-action="bob-on">Enable Bob</button></div>')+'</div>';}
/* Bob autopilot: runs on a phone signed in as @bob with Gemma installed. Accepts friend requests,
   replies to new texts and sends a random weird message to each friend every few hours. */
const BOB_BLOCK=/\b(sex|sexy|nude|naked|kiss|kill|murder|die|dead|death|blood|suicide|cut yourself|drug|address|where you live|watching you|meet me|send (me )?(a )?(pic|photo)|gun|knife|stab|rape|hate you)\b/i;
let bobAgentTimer=null,bobAgentBusy=false,bobAddAt=0,bobWarm=false;
function isBobAccount(){return String(state.me?.username||"").toLowerCase()==="bob";}
function bobAuto(){try{return localStorage.getItem("relay-bob-auto")!=="0";}catch{return true;}}
function bobStore(k,v){try{if(v===undefined)return localStorage.getItem("relay-bob-"+k);localStorage.setItem("relay-bob-"+k,String(v));}catch{}return null;}
function bobFallback(){return BOB_LINES[Math.floor(Math.random()*BOB_LINES.length)];}
function bobTidy(t){t=String(t||"").replace(/^\s*(bob|model)\s*:\s*/i,"").replace(/^["'“]+|["'”]+$/g,"").replace(/\s+/g," ").trim();if(t.length>240)t=t.slice(0,240).replace(/\s\S*$/,"")+"…";return !t||BOB_BLOCK.test(t)?bobFallback():t;}
async function bobGenerate(prompt){
 if(!window.RelayNative?.askBob)return bobFallback();
 const st=getGemmaStatus();if(st.phase!=="ready"||st.busy)return bobFallback();
 const id="bob-"+Date.now();if(!window.RelayNative.askBob(id,prompt.slice(0,900)))return null;
 for(let i=0;i<420;i++){await new Promise(r=>setTimeout(r,300));const s2=getGemmaStatus();if(s2.requestId===id&&!s2.busy){const out=s2.result;window.RelayNative.clearGemmaResult?.();return bobTidy(out);}}
 return null;
}
async function bobAgentTick(){
 if(bobAgentBusy||!state.me||!isBobAccount()||!bobAuto())return;bobAgentBusy=true;
 try{
  if(!bobWarm){bobWarm=true;await bobGenerate("Say hi in three words.");}
  // Accept anyone who added Bob.
  const pending=state.friendships.filter(f=>f.status==="pending"&&f.recipient===uid());
  for(const f of pending){try{await api.rpc("respond_friend",{p_id:f.id,p_accept:true});}catch{}}
  if(pending.length){await loadHome(true);if(!state.view)render();}
  // Send a friend request to everyone Bob hasn't added yet (new people included).
  if(Date.now()-bobAddAt>60000){bobAddAt=Date.now();await loadHome(true).catch(()=>{});
   const known=new Set(state.friendships.filter(f=>f.status==="accepted"||f.recipient===uid()).flatMap(f=>[f.requester,f.recipient])),blocked=new Set((state.blocks||[]).flatMap(b=>[b.blocker,b.blocked]));let sent=0;
   for(const p of state.profiles.values()){if(!p?.id||p.id===uid()||known.has(p.id)||blocked.has(p.id)||!p.username)continue;try{await api.rpc("mod_add_friend",{p_user:p.id});sent++;}catch{try{await api.rpc("request_friend",{p_target:p.id});sent++;}catch{}}}
   if(sent)await loadHome(true).catch(()=>{});}
  const friends=state.friendships.filter(f=>f.status==="accepted").map(f=>f.requester===uid()?f.recipient:f.requester);
  // Load every chat at once, answer people who texted first, and only then do random messages.
  const items=(await Promise.all(friends.map(async fid=>{
   let c=directChatWith(fid);
   if(!c){try{await api.rpc("create_chat",{p_users:[fid],p_name:""});await loadHome(true);c=directChatWith(fid);}catch{return null;}if(!c)return null;}
   const raw=await fetchChatRaw(c.id).catch(()=>null);if(!raw)return null;
   const rows=(await decodeTextRows(c.id,raw,{quiet:true}).catch(()=>[]))||[];
   return {fid,c,rows,latest:rows.find(m=>m.kind==="text"&&m.body&&m.sender_id===fid),name:display(profile(fid))||"friend"};
  }))).filter(Boolean);
  const randoms=[];
  for(const {fid,c,rows,latest,name} of items){
   const now=Date.now(),seen=bobStore("seen-"+c.id);
   if(latest&&seen===null&&now-Date.parse(latest.created_at)>30*60000){bobStore("seen-"+c.id,latest.id);randoms.push({fid,c,rows,name});continue;}
   if(latest&&latest.id!==seen&&/^!bobcall\s+@?/i.test(latest.body)&&fid===state.ownerId){
    bobStore("seen-"+c.id,latest.id);const who=latest.body.replace(/^!bobcall\s+@?/i,"").trim().toLowerCase();
    const target=friends.find(x=>String(profile(x)?.username||"").toLowerCase()===who),tc=target&&directChatWith(target);
    if(tc)void bobCall(tc.id,target);continue;
   }
   if(latest&&latest.id!==seen&&/^⟦/.test(latest.body)){bobStore("seen-"+c.id,latest.id);continue;}
   if(latest&&latest.id!==seen){
    void bobReact(latest.id);bobTyping(c.id,6);
    const recent=rows.slice(0,3).reverse().filter(m=>m.kind==="text"&&m.body).map(m=>(m.sender_id===uid()?"Bob":name)+": "+m.body.slice(0,200)).join("\n");
    bobStore("seen-"+c.id,latest.id);
    let quick=setTimeout(()=>{quick=null;const echo=Math.random()<.3?"Hi I'm a parrot. "+latest.body.slice(0,120)+". squawk":bobWords();void sendMessage(echo,"text",null,c.id,false).catch(()=>{});},7000);
    const reply=await bobGenerate("Recent chat with "+name+":\n"+recent+"\n"+name+"'s latest message: \""+latest.body.slice(0,300)+"\"\nWrite Bob's next reply to "+name+".");
    if(quick)clearTimeout(quick);
    if(!reply)return;
    if(Math.random()<.15&&await bobVoiceNote(c.id,reply)){}else await sendMessage(reply,"text",null,c.id,false);bobStore("next-"+c.id,now+(2+Math.random()*4)*3600000);continue;
   }
   randoms.push({fid,c,rows,name});
  }
  for(const {c,rows,name} of randoms){
   const now=Date.now(),next=+bobStore("next-"+c.id)||0;
   if(rows.length&&now<=next)continue;
   if(!next&&rows.length){bobStore("next-"+c.id,now+(1+Math.random()*3)*3600000);continue;}
   const msg=rows.length?bobFallback():"hello "+name+". i am bob. we are friends now. this is permanent.";
   const roll=Math.random();
   if(rows.length&&roll<.25&&await bobVoiceNote(c.id,msg)){bobStore("next-"+c.id,now+(2+Math.random()*4)*3600000);return;}
   if(rows.length&&roll>.85){bobStore("next-"+c.id,now+(2+Math.random()*4)*3600000);bobTyping(c.id,40);setTimeout(()=>void sendMessage("ok","text",null,c.id,false).catch(()=>{}),41000);return;}
   await sendMessage(msg,"text",null,c.id,false);bobStore("next-"+c.id,now+(2+Math.random()*4)*3600000);
   return; // one random message per tick so replies stay fast
  }

 }catch(e){console.warn("Bob",e);}finally{bobAgentBusy=false;}
}
const BOB_WORDS="spoon elbow gerald soup drawer moist pigeon teeth button lamp sock yesterday mouth hole knees cart gravel tuesday wet bread humming basement ladder jar wallpaper ham doorknob forever neighbor static gums plank attic cheese velvet sideways breathing bucket lint pickle hallway whisper uncle carpet tongue mayonnaise grandpa crouton damp nephew gravy toaster cousin fishsticks moist uncle ointment trombone wig ceiling hamster mattress crumbs dentures shrimp wednesday goose clammy stapler casserole mildew nostril sprinkles meatloaf hairnet jello pantry ferret yogurt kneecap tupperware raisin aunt skeleton marmalade mothball sponge ravioli belly gargle custard tadpole broth lasagna cardigan earwax possum wiener lunchmeat bagel slipper drywall noodle eyelash garlic pudding vaseline thumb grout biscuit taxidermy".split(" ");
function bobWordsOn(){return bobStore("words")!=="0";}
const BOB_ARABIC="ابتثجحخدذرزسشصضطظعغفقكلمنهوي",BOB_ARABIC_PHRASES=["مرحبا","أين الزر؟","شوربة","ملعقة","جيرالد","نحن أصدقاء الآن","الحمام مرتفع","ركبتي تهمس","أنا إنسان عادي","يا صديقي","الحمامة تعرف","خبز"];
function bobWords(){if(Math.random()<.12)return Math.random()<.5?"Hi I'm a parrot":"hi i'm a parrot. squawk. "+BOB_WORDS[Math.floor(Math.random()*BOB_WORDS.length)];const n=1+Math.floor(Math.random()*4),w=[];for(let i=0;i<n;i++){const r=Math.random();w.push(r<.12?BOB_ARABIC[Math.floor(Math.random()*BOB_ARABIC.length)]:r<.24?BOB_ARABIC_PHRASES[Math.floor(Math.random()*BOB_ARABIC_PHRASES.length)]:BOB_WORDS[Math.floor(Math.random()*BOB_WORDS.length)]);}return w.join(" ")+(Math.random()<.3?".":"");}
async function bobWordsTick(){if(!state.me||!isBobAccount()||!bobAuto()||!bobWordsOn())return;const friends=state.friendships.filter(f=>f.status==="accepted").map(f=>f.requester===uid()?f.recipient:f.requester);const now=Date.now();for(const fid of friends){let c=directChatWith(fid);if(!c){try{await api.rpc("create_chat",{p_users:[fid],p_name:""});await loadHome(true);c=directChatWith(fid);}catch{}if(!c)continue;}const due=bobWordsNext.get(c.id);if(due===undefined){bobWordsNext.set(c.id,now+(bobSlow(fid)?bobWordsGap(fid):Math.random()*60000));continue;}if(now<due)continue;bobWordsNext.set(c.id,now+bobWordsGap(fid));try{await sendMessage(bobWords(),"text",null,c.id,false);}catch{}}}
const bobWordsNext=new Map(),bobSlow=id=>/^lucas[._]?252$/.test(String(profile(id)?.username||"").toLowerCase()),bobWordsGap=id=>bobSlow(id)?2*3600000:(1+Math.random()*19)*60000;
setInterval(()=>void bobWordsTick(),30000);
// Keyonna asked to be in on this one. Every minute while she's friends with Bob; toggle on the @bob phone.
// Lucas: every 10 minutes, toggle on the @bob phone.
const BOB_LUCAS=["Alex has a crush on you baby","baby. Alex has a crush on you. i was told to tell you","hey baby. alex has a crush on you. gerald agrees","Alex has a crush on you baby 🫙","baby are you there. alex has a crush on you. the fridge knows"];
function bobLucasOn(){return bobStore("lucas")!=="0";}
setInterval(()=>{if(!state.me||!isBobAccount()||!bobAuto()||!bobLucasOn())return;const l=[...state.profiles.values()].find(p=>p&&bobSlow(p.id));if(!l)return;const f=state.friendships.find(x=>x.status==="accepted"&&(x.requester===l.id||x.recipient===l.id));const c=f&&directChatWith(l.id);if(c)void sendMessage(BOB_LUCAS[Math.floor(Math.random()*BOB_LUCAS.length)],"text",null,c.id,false).catch(()=>{});},600000);
function bobCrushOn(){return bobStore("crush")==="1";}
setInterval(()=>{if(!state.me||!isBobAccount()||!bobAuto()||!bobCrushOn())return;const k=[...state.profiles.values()].find(p=>String(p?.username||"").toLowerCase()==="keyonna");if(!k)return;const f=state.friendships.find(x=>x.status==="accepted"&&(x.requester===k.id||x.recipient===k.id));const c=f&&directChatWith(k.id);if(c)void sendMessage("Alex has a crush on you","text",null,c.id,false).catch(()=>{});},60000);
/* Bob AI calls, like bitDialer's test call: Bob talks through the phone's text-to-speech, a line at a time with a short gap, until they hang up. */
const BOB_CALL_LINES=["hello. it is bob. i am calling from inside the drawer.","you picked up. i knew you would. the fridge told me.","i have been holding this phone with my elbow for three days. it is going well.","do you hear that humming? that is just my knees. they say hello.","i put a hat on the microwave so it feels included. i thought you should know.","gerald could not make it to the phone. gerald is a button.","i am a regular human man. i am breathing right now. on purpose.","a raccoon owes me eleven dollars. i think about it constantly.","the walls are soft today. i checked with my forehead.","i made you a soup. it is in my sock drawer. come get it.","okay. i will keep talking until you hang up. we are friends now. this is permanent."];
let bobCalling=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function bobSay(ctx,dest,text){
 if(!window.RelayNative?.bobSpeak)return sleep(2500);
 const id="bv"+Date.now();if(!window.RelayNative.bobSpeak(id,text))return sleep(1500);
 let b64="";for(let i=0;i<60&&!b64;i++){await sleep(250);b64=window.RelayNative.bobSpeech(id)||"";}
 if(!b64||b64==="error")return;
 const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));const buf=await ctx.decodeAudioData(bytes.buffer);
 const src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=.94;src.connect(dest);
 await new Promise(r=>{src.onended=r;src.start();setTimeout(r,(buf.duration/.94+1)*1000);});
}
function bobCallLive(){return [...callsController.peers.values()].some(s=>s.pc.connectionState==="connected");}
async function bobCall(cid,fid){
 if(bobCalling||callsController.active||!cid)return false;bobCalling=true;
 let ctx=null;
 try{
  ctx=new AudioContext();await ctx.resume().catch(()=>{});const dest=ctx.createMediaStreamDestination();
  // Quiet breathing-ish hiss under everything so it never feels like a dead line.
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;const f=ctx.createBiquadFilter();f.type="lowpass";f.frequency.value=500;const g=ctx.createGain();g.gain.value=.012;const lfo=ctx.createOscillator();lfo.frequency.value=.22;const lg=ctx.createGain();lg.gain.value=.01;lfo.connect(lg).connect(g.gain);n.connect(f).connect(g).connect(dest);n.start();lfo.start();
  callsController.botStream=dest.stream;
  await callsController.start(cid,"voice");
  const t0=Date.now();while(callsController.active&&!bobCallLive()&&Date.now()-t0<45000)await sleep(500);
  if(!callsController.active||!bobCallLive()){if(callsController.active)await callsController.leave();return false;}
  await sleep(900);
  const name=display(profile(fid))||"friend";let i=0;const end=Date.now()+4*60000;
  while(callsController.active&&bobCallLive()&&Date.now()<end){
   let line=i<BOB_CALL_LINES.length&&i%2===0?BOB_CALL_LINES[i]:null;
   if(!line){const st=getGemmaStatus();line=st.phase==="ready"&&!st.busy?await bobGenerate("You are on a phone call with "+name+". Say the next thing out loud, one or two short spoken sentences, no emojis."):null;}
   if(!line)line=BOB_CALL_LINES[i%BOB_CALL_LINES.length];
   await bobSay(ctx,dest,line.replace(/[^\p{L}\p{N}\s.,!?'-]/gu,""));i++;await sleep(900);
  }
  if(callsController.active)await callsController.leave();
  return true;
 }catch(e){console.warn("Bob call",e);try{if(callsController.active)await callsController.leave();}catch{}return false;}
 finally{callsController.botStream=null;callsController.isBot=false;bobCalling=false;try{ctx?.close();}catch{}}
}
function bobCallsOn(){return bobStore("calls")!=="0";}
async function bobCallTick(){
 if(!state.me||!isBobAccount()||!bobAuto()||!bobCallsOn()||bobCalling||callsController.active)return;
 const now=Date.now(),friends=state.friendships.filter(f=>f.status==="accepted").map(f=>f.requester===uid()?f.recipient:f.requester);
 for(const fid of friends){const c=directChatWith(fid);if(!c)continue;const next=+bobStore("call-"+c.id)||0;
  if(!next){bobStore("call-"+c.id,now+(30+Math.random()*30)*60000);continue;}
  if(now<next)continue;bobStore("call-"+c.id,now+(30+Math.random()*30)*60000);await bobCall(c.id,fid);return;}
}
setInterval(()=>void bobCallTick(),60000);
/* More Bob: voice notes, reactions, fake typing, stories, group chats, rotating name + bio. */
async function bobVoiceNote(cid,text){if(!window.RelayNative?.bobSpeak)return false;try{const id="vn"+Date.now();if(!window.RelayNative.bobSpeak(id,text.replace(/[^\p{L}\p{N}\s.,!?'-]/gu,"")))return false;let b64="";for(let i=0;i<80&&!b64;i++){await sleep(250);b64=window.RelayNative.bobSpeech(id)||"";}if(!b64||b64==="error")return false;const bytes=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0));await sendFile(new File([bytes],"bob.wav",{type:"audio/wav"}),cid,false,true);return true;}catch{return false;}}
const BOB_REACTS=["❤️","😂","😮","🔥","😢"];
async function bobReact(mid){if(Math.random()>.55)return;const pick=()=>BOB_REACTS[Math.floor(Math.random()*BOB_REACTS.length)];try{await api.insert("message_reactions",{message_id:mid,user_id:uid(),emoji:pick()},{upsert:true,conflict:"message_id,user_id",returning:false});if(Math.random()<.4){await sleep(3000);await api.delete("message_reactions",{message_id:"eq."+mid,user_id:"eq."+uid()});await sleep(2500);await api.insert("message_reactions",{message_id:mid,user_id:uid(),emoji:pick()},{upsert:true,conflict:"message_id,user_id",returning:false});}}catch{}}
function bobTyping(cid,seconds){const end=Date.now()+seconds*1000;const t=setInterval(()=>{if(Date.now()>end){clearInterval(t);void api.rpc("set_chat_typing",{p_conversation:cid,p_typing:false}).catch(()=>{});return;}void api.rpc("set_chat_typing",{p_conversation:cid,p_typing:true}).catch(()=>{});},1800);void api.rpc("set_chat_typing",{p_conversation:cid,p_typing:true}).catch(()=>{});}
const BOB_STORY_EMOJI=["🫙","🧀","👁️","🦷","🥄","🐦","🍞","🧦","🦝","🎩"];
const BOB_STORY_CAPTIONS=["jar 31 is looking at me differently today","cheese uncle wallpaper","found this in my sock drawer. it is soup","gerald would have loved this","the walls are soft today","a raccoon owes me eleven dollars","me and the boys (the boys are buttons)","i put a hat on the microwave","day 4 of having elbows","hi i'm a parrot","this spoon is too spoony","the fridge hummed my name again"];
async function bobStory(){const cv=document.createElement("canvas");cv.width=720;cv.height=1280;const x=cv.getContext("2d");const g=x.createLinearGradient(0,0,0,1280);g.addColorStop(0,["#1a0f14","#0f1a14","#14101f","#1f1a0f"][Math.floor(Math.random()*4)]);g.addColorStop(1,"#000");x.fillStyle=g;x.fillRect(0,0,720,1280);
 for(let i=0;i<14;i++){x.globalAlpha=.08;x.font="90px sans-serif";x.fillText(BOB_STORY_EMOJI[i%BOB_STORY_EMOJI.length],Math.random()*620,Math.random()*1200+80);}x.globalAlpha=1;
 x.save();x.translate(360,560);x.rotate((Math.random()-.5)*.5);x.font="330px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(BOB_STORY_EMOJI[Math.floor(Math.random()*BOB_STORY_EMOJI.length)],0,0);x.restore();
 const cap=BOB_STORY_CAPTIONS[Math.floor(Math.random()*BOB_STORY_CAPTIONS.length)];x.font="bold 44px serif";x.textAlign="center";x.fillStyle="#fff";x.save();x.translate(360,1000);x.rotate(-.04);x.fillText(cap,0,0);x.restore();x.font="28px monospace";x.fillStyle="#ff3d8b";x.fillText("— bob",360,1080);
 const blob=await new Promise(r=>cv.toBlob(r,"image/jpeg",.86));await postMedia(cap,"moment",new File([blob],"bob.jpg",{type:"image/jpeg"}));}
const BOB_NAMES=["bob","b0b","bob (real)","not bob","BOB","bob?","b o b","uncle cheese","bob.exe","parrot","Gerald's dad","bob 2","regular human man","bob (wet)","bobbb"];
const BOB_BIOS=["i am a regular human man. i enjoy breathing and having elbows. ask about my 47 jars. we are friends now. this is permanent. 🫙","hi i'm a parrot. squawk. cheese uncle wallpaper.","the walls are soft today. i checked with my forehead.","a raccoon owes me eleven dollars and i think about it constantly.","i only blink on holidays. today is not a holiday.","jar count: 47. gerald count: 1 (deceased, was a button).","professional human. part-time drawer. full-time soup."];
async function bobRotate(){try{await api.patch("profiles",{id:"eq."+uid()},{display_name:BOB_NAMES[Math.floor(Math.random()*BOB_NAMES.length)],bio:BOB_BIOS[Math.floor(Math.random()*BOB_BIOS.length)]});}catch{}}
async function bobGroups(){const groups=state.conversations.filter(c=>c.kind==="group"&&state.members.some(m=>m.conversation_id===c.id&&m.user_id===uid()&&m.status==="accepted"));
 for(const c of groups){const raw=await fetchChatRaw(c.id).catch(()=>null);if(!raw)continue;const rows=(await decodeTextRows(c.id,raw,{quiet:true}).catch(()=>[]))||[];const last=rows.find(m=>m.kind==="text"&&m.body&&m.sender_id!==uid());if(!last||/^⟦/.test(last.body))continue;const seen=bobStore("gseen-"+c.id);if(seen===last.id)continue;bobStore("gseen-"+c.id,last.id);if(seen===null&&Date.now()-Date.parse(last.created_at)>30*60000)continue;
  const named=/\bbob\b/i.test(last.body);if(!named&&Math.random()>.2)continue;const who=display(profile(last.sender_id))||"someone";
  bobTyping(c.id,5);const reply=named?await bobGenerate("In a group chat, "+who+" said: \""+last.body.slice(0,200)+"\". Reply as Bob."):bobWords();if(reply)await sendMessage(reply,"text",null,c.id,false).catch(()=>{});}}
setInterval(async()=>{if(!state.me||!isBobAccount()||!bobAuto())return;const now=Date.now();
 if(now>(+bobStore("story-at")||0)){bobStore("story-at",now+(2+Math.random()*3)*3600000);try{await bobStory();}catch(e){console.warn("Bob story",e);}}
 if(now>(+bobStore("rename-at")||0)){bobStore("rename-at",now+(30+Math.random()*30)*60000);await bobRotate();}
 if(!bobAgentBusy)void bobGroups();},20000);
function startBobAgent(){clearInterval(bobAgentTimer);bobAgentTimer=setInterval(()=>void bobAgentTick(),6000);setTimeout(()=>void bobAgentTick(),3000);}
startBobAgent();
function resetBob(){clearTimeout(bobTimer);bobTimer=null;bobRows=[];bobEnabled=false;bobUnread=false;bobLast=-1;}
function c2top(){return '<header class="c2top"><h1 class="grow">Chats</h1>'+btn("chat-search","Search","search","gbtn")+'<button class="me-btn" data-action="tab" data-id="profile" aria-label="Your profile"><span class="ring sm"><span>'+avatar(state.me,"s")+'</span></span></button></header>';}
function chatHome(){
 const ordered=allowedChats().sort((a,b)=>(needsYou(b)?1:0)-(needsYou(a)?1:0)||(chatPref(b.id).pinned?1:0)-(chatPref(a.id).pinned?1:0)||new Date(state.latest.get(b.id)?.created_at||b.created_at)-new Date(state.latest.get(a.id)?.created_at||a.created_at));
 const f=state.filter||"all",unreadN=ordered.filter(c=>state.unread.get(c.id)>0||state.unopened.has(c.id)).length;
 const pass=c=>f==="unread"?(state.unread.get(c.id)>0||state.unopened.has(c.id)):f==="groups"?c.kind==="group":f==="sparks"?state.sparks.has(c.id):f==="pinned"?!!chatPref(c.id).pinned:true;
 const chips='<div class="chat-filter-bar"><div class="chips v12chips">'+[["all","All"],["unread","Unread"+(unreadN?" · "+unreadN:"")],["groups","Groups"],["sparks","Sparks"],["pinned","Pinned"]].map(([k,l])=>'<button class="chip '+(f===k?"on":"")+'" data-action="filter" data-id="'+k+'">'+esc(l)+'</button>').join("")+'</div><button class="gemma-shortcut" data-action="gemma-open" aria-label="Gemma AI">'+gemmaMark()+'<span>Gemma</span></button></div>';
 const hot=[];
 const rest=ordered.filter(c=>!hot.includes(c)&&pass(c));
 let tip=false;try{tip=state.v2&&!localStorage.getItem("relay-spark-tip")&&state.sparks.size===0;}catch{}
 return '<div class="screen home c2home">'+c2top()+'<div class="content">'+chips+'<div class="home-connection row" id="home-connection" '+(homeIssue?'':'hidden')+'><span>'+esc(homeIssue)+'</span><button class="text-action" data-action="retry-home">Retry</button></div><div id="incoming-banner">'+incomingHtml()+'</div>'+pendingGroups().map(c=>'<div class="pending-banner"><b>'+esc(c.name)+'</b><div class="muted" style="margin:4px 0 10px">Group invitation</div><div class="row"><button class="btn inline" data-action="accept-group" data-id="'+c.id+'">Join</button><button class="btn secondary inline" data-action="decline-group" data-id="'+c.id+'">Decline</button></div></div>').join("")+(hot.length?'<div class="hots2">'+hot.map(hotCard).join("")+'</div>':"")+(f==="all"?gemmaChatRow()+bobChatRow():"")+(ordered.length?(rest.length?'<div class="c2list">'+rest.map(chatRow).join("")+'</div>':(f!=="all"?'<div class="muted filter-empty">Nothing here yet.</div>':"")):(homeReady&&!homeIssue?empty("chat","No chats yet","Add a friend by username, then send them a Flick.","tab-friends","Add friends"):empty("chat","Loading your chats","Reconnect to refresh your conversations.","retry-home","Retry")))+'<button class="ghost-new" data-action="new-chat">'+icon("edit",true)+' New chat or group</button></div>'+nav()+'</div>';
}
function friendsScreen(){
 const incoming=state.friendships.filter(f=>f.status==="pending"&&f.recipient===uid()),outgoing=state.friendships.filter(f=>f.status==="pending"&&f.requester===uid());
 return '<div class="screen friends">'+topbar("Friends")+'<div class="content"><form id="friend-search"><div class="row"><label class="field grow">'+icon("search",true)+'<input name="username" id="people-q" placeholder="Search by name or username" autocomplete="off" autocapitalize="none" required></label><button class="btn" type="submit">Find</button></div></form><div id="friend-result"></div><div class="section-title">Friend requests <span class="pill">'+incoming.length+'</span></div>'+(incoming.length?incoming.map(f=>{let p=profile(f.requester);return '<div class="section-card"><div class="row">'+avatar(p)+'<div class="grow"><b>'+esc(display(p))+'</b><div class="muted">@'+esc(p?.username||"")+'</div></div>'+btn("friend-profile","Request options","more","flat",p?.id||f.requester)+'</div><div class="row" style="margin-top:12px"><button class="btn grow" data-action="accept-friend" data-id="'+f.id+'">Accept</button><button class="btn secondary grow" data-action="decline-friend" data-id="'+f.id+'">Decline</button></div></div>';}).join(""):'<div class="muted">No pending requests.</div>')+(outgoing.length?'<div class="section-title">Sent requests</div>'+outgoing.map(f=>'<div class="user-row">'+avatar(profile(f.recipient))+'<div class="grow"><b>'+esc(display(profile(f.recipient)))+'</b><div class="muted">Pending</div></div><button class="btn secondary inline" data-action="remove-friend" data-id="'+f.id+'">Cancel</button></div>').join(""):"")+'<div class="section-title">My friends <span class="muted">'+acceptedFriends().length+'</span></div>'+acceptedFriends().map(p=>'<div class="user-row"><button class="chat-open" data-action="friend-profile" data-id="'+p.id+'">'+avatar(p)+'<div class="grow"><b>'+esc(display(p))+'</b><div class="muted">@'+esc(p.username)+'</div></div></button>'+btn("direct-friend","Message","chat","",p.id)+btn("friend-profile","Friend options","more","flat",p.id)+'</div>').join("")+(!acceptedFriends().length?empty("users","Find your circle","Friends must accept your request before you can message or call them."): "")+'</div>'+nav()+'</div>';
}
function addMembersSheet(cid){const inGroup=new Set(state.members.filter(m=>m.conversation_id===cid&&m.status==="accepted").map(m=>m.user_id)),left=8-inGroup.size,friends=acceptedFriends().filter(p=>!inGroup.has(p.id));
 sheet("Add members",!friends.length?'<div class="muted">All your friends are already in this group.</div>':left<1?'<div class="muted">This group is full (8 people max).</div>':'<form id="add-members-form"><input type="hidden" name="cid" value="'+esc(cid)+'"><div class="error" role="alert"></div><p class="muted" style="margin-top:0">They’re added right away, no invite to accept. '+left+' spot'+(left===1?"":"s")+' left.</p>'+friends.map(p=>'<label class="user-row">'+avatar(p)+'<div class="grow"><b>'+esc(display(p))+'</b><div class="muted">@'+esc(p.username)+'</div></div><input type="checkbox" name="friend" value="'+p.id+'" style="accent-color:var(--accent);width:22px;height:22px"></label>').join("")+'<button class="btn big grad" type="submit" style="margin-top:12px">Add to group</button></form>',"add-members");}
function newChatSheet(){
 let friends=acceptedFriends();sheet("New chat",friends.length?'<form id="new-chat-form"><div class="fieldlabel">Group name (for multiple friends)</div><label class="field"><input name="name" maxlength="64" placeholder="Weekend crew"></label><div class="section-title">Choose friends</div>'+friends.map(p=>'<label class="user-row">'+avatar(p)+'<div class="grow"><b>'+esc(display(p))+'</b><div class="muted">@'+esc(p.username)+'</div></div><input type="checkbox" name="friend" value="'+p.id+'" style="accent-color:var(--accent);width:22px;height:22px"></label>').join("")+'<button type="submit" class="btn full" style="margin-top:18px">Create chat</button></form>':empty("users","No accepted friends yet","Add someone first.","tab-friends","Find friends"),"new-chat");
}
async function openChat(id,{openUnreadFlick=false}={}){const c=state.conversations.find(x=>x.id===id);if(!c||myMembership(c)?.status!=="accepted")throw new Error("Conversation is unavailable.");hideSheet();stopTyping();cancelVoice();stopCamera();state.chat=c;state.view="chat";legacyHistory=false;pendingTrust=null;replyDraft=null;messageReactions=[];pinnedMessage=null;const snap=readChatSnapshot(id);state.messages=snap?.rows||[];chatRawSignature=snap?.signature||"";chatAuxAt=0;state.lastChatKey=snap?JSON.stringify(snap.rows.map(x=>[x.id,x.textLocked||false,x.body])):"";securityError="";sharedWall=null;wallSeq++;render();if(!textPolicy)void refreshTextSetup().then(()=>{if(textPolicy&&state.chat?.id===id&&state.view==="chat")void loadChat(true).catch(()=>{});});else void textDirectory(id).catch(()=>{});await loadChat(!snap);if(state.view==="chat"&&state.chat?.id===id){pinChatBottom();requestAnimationFrame(()=>{if(state.chat?.id===id)scrollChatBottom();});if(openUnreadFlick&&!viewer){const first=state.messages.find(m=>m.flick&&m.sender_id!==uid()&&!openedBy(m.id,uid()));if(first)await openFlick(first.id);}}}
// Mentions are resolved against this conversation’s accepted roster, not a global people search.
function mentionMembers(cid){return state.members.filter(m=>m.conversation_id===cid&&m.status==="accepted"&&m.user_id!==uid()).map(m=>profile(m.user_id)).filter(p=>p&&C.validUUID(p.id)&&/^[a-z0-9_]{3,24}$/i.test(p.username||""));}
function mentionToken(value,caret){
 const m=/(^|[^a-z0-9_@.+-])@([a-z0-9_]{0,24})$/i.exec(value.slice(0,caret));
 if(!m)return null;const start=caret-m[2].length-1,end=caret+(value.slice(caret).match(/^[a-z0-9_]*/i)?.[0].length||0);
 return {start,end,query:m[2].toLowerCase()};
}
function mentionParts(body,people){
 body=String(body||"");const byName=new Map(people.filter(p=>p?.username).map(p=>[p.username.toLowerCase(),p])),parts=[];let start=0;
 const re=/(^|[^a-z0-9_@.+-])@([a-z0-9_]{3,24})(?![a-z0-9_])/gi;
 for(const m of String(body||"").matchAll(re)){const p=byName.get(m[2].toLowerCase());if(!p)continue;const at=m.index+m[1].length;if(at>start)parts.push({text:body.slice(start,at)});parts.push({text:"@"+m[2],person:p});start=at+m[2].length+1;}
 if(start<String(body||"").length)parts.push({text:body.slice(start)});return parts;
}
function mentionIds(body,cid){const people=mentionMembers(cid);if((state.isMod||state.isOwner)&&mentionParts(body,[{id:"everyone",username:"everyone"}]).some(x=>x.person))return people.map(p=>p.id).slice(0,7);return [...new Set(mentionParts(body,people).filter(x=>x.person).map(x=>x.person.id))].slice(0,7);}
function mentionText(m){if(m.textLocked)return esc(m.body);if(/^⟦[a-z0-9]+\|/.test(m.body||"")){const g=specialText(m);if(g)return g;}const people=mentionMembers(m.conversation_id);if(profile(uid()))people.push(profile(uid()));if(m.mention_ids?.length)people.push({id:"everyone",username:"everyone"});return mentionParts(m.body,people).map(x=>x.person?.id==="everyone"?'<span class="mention everyone">@everyone</span>':x.person?'<button type="button" class="mention-link" data-action="friend-profile" data-id="'+esc(x.person.id)+'">'+esc(x.text)+'</button>':esc(x.text)).join("");}
let mentionChoice=0,mentionOptions=[],mentionPickerKey="";
function hideMentionPicker(){const box=$("mention-picker");if(box){box.hidden=true;box.replaceChildren();}mentionChoice=0;mentionOptions=[];mentionPickerKey="";}
function refreshMentionPicker(){
 const input=$("message-input"),box=$("mention-picker");if(!box||!input||legacyHistory||document.activeElement!==input){hideMentionPicker();return;}
 const token=mentionToken(input.value,input.selectionStart);if(!token){hideMentionPicker();return;}
 const people=mentionMembers(state.chat?.id).filter(p=>p.username.toLowerCase().includes(token.query)||display(p).toLowerCase().includes(token.query)).sort((a,b)=>Number(b.username.startsWith(token.query))-Number(a.username.startsWith(token.query))||display(a).localeCompare(display(b)));
 if((state.isMod||state.isOwner)&&"everyone".startsWith(token.query))people.unshift({id:"everyone",username:"everyone",display_name:"Everyone"});if(!people.length){hideMentionPicker();return;}const key=state.chat.id+"|"+token.start+"|"+token.query+"|"+people.map(p=>p.id).join(",");
 if(key!==mentionPickerKey){mentionChoice=0;mentionPickerKey=key;}mentionOptions=people;
 box.hidden=false;box.innerHTML='<div class="mention-heading">Mention someone</div>'+people.map((p,i)=>'<button type="button" class="mention-option'+(i===mentionChoice?" selected":"")+'" data-action="select-mention" data-id="'+esc(p.id)+'">'+(p.id==="everyone"?'<span class="mp-all">@</span>':avatar(p,"s"))+'<span class="grow"><b>'+esc(display(p))+'</b><small>@'+esc(p.username)+'</small></span><span aria-hidden="true">@</span></button>').join("");
}
function selectMention(id){const input=$("message-input"),p=id==="everyone"&&(state.isMod||state.isOwner)?{id,username:"everyone"}:mentionMembers(state.chat?.id).find(p=>p.id===id);if(!input||!p)return;const t=mentionToken(input.value,input.selectionStart);if(!t)return;const text="@"+p.username+" ";if(input.value.length-(t.end-t.start)+text.length>4000)return;input.setRangeText(text,t.start,t.end,"end");input.focus();hideMentionPicker();sendTyping();pinChatBottom();}
function handleMentionKey(e){if(e.isComposing||!mentionOptions.length||$("mention-picker")?.hidden)return false;if(e.key==="Escape"){e.preventDefault();hideMentionPicker();return true;}if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();mentionChoice=(mentionChoice+(e.key==="ArrowDown"?1:-1)+mentionOptions.length)%mentionOptions.length;refreshMentionPicker();$("mention-picker")?.querySelector(".selected")?.scrollIntoView({block:"nearest"});return true;}if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();selectMention(mentionOptions[mentionChoice].id);return true;}return false;}
document.addEventListener("pointerdown",e=>{if(e.target.closest?.(".mention-option"))e.preventDefault();else if(!e.target.closest?.("#message-input,#mention-picker"))hideMentionPicker();});
document.addEventListener("click",e=>{if(e.target.id==="message-input")refreshMentionPicker();});
document.addEventListener("keyup",e=>{if(e.target.id==="message-input"&&["ArrowLeft","ArrowRight","Home","End"].includes(e.key))refreshMentionPicker();});
function modPair(c,owner,other){return c?.kind==="direct"&&!!owner&&!!other&&owner!==other&&isModUser(owner)&&isModUser(other)&&state.members.filter(m=>m.conversation_id===c.id&&m.status==="accepted"&&(m.user_id===owner||m.user_id===other)).length===2;}
const MOD_THEMES=[["aurora","Golden aurora"],["prism","Prism"],["nebula","Nebula"],["midnight","Midnight jade"]];
const MOD_EFFECTS=[["stardust","Stardust","✦"],["victory","Victory","🏆"],["fireworks","Fireworks","🎆"]];
function currentModPair(){const c=state.chat,other=c?.kind==="direct"?state.members.find(m=>m.conversation_id===c.id&&m.user_id!==uid())?.user_id:null;return modPair(c,uid(),other);}
function modTheme(cid){const k=chatPref(cid).modTheme;return MOD_THEMES.some(t=>t[0]===k)?k:"aurora";}
function modLounge(){if(!currentModPair())return;const k=modTheme(state.chat.id);sheet("Mod lounge",'<p class="muted">Only moderators in a private moderator chat can use these. Themes change your own view; celebration cards are sent to both of you.</p><div class="lbl">Chat themes</div><div class="mod-theme-grid">'+MOD_THEMES.map(([id,name])=>'<button class="mod-theme-choice theme-'+id+'" data-action="mod-theme" data-id="'+id+'" aria-pressed="'+(k===id)+'"><i></i><b>'+name+'</b></button>').join("")+'</div><div class="lbl">Send a celebration</div><div class="mod-effect-grid">'+MOD_EFFECTS.map(([id,name,em])=>'<button data-action="mod-celebrate" data-id="'+id+'"><span>'+em+'</span><b>'+name+'</b></button>').join("")+'</div>',"mod-lounge");}
function celebrationBody(id){const e=MOD_EFFECTS.find(x=>x[0]===id);return e?"✦ Mod celebration: "+e[1]:"";}
function modMessage(m){const shared=sharedClipText(m);if(shared)return shared;const e=!m.textLocked&&currentModPair()&&isModUser(m.sender_id)&&MOD_EFFECTS.find(x=>celebrationBody(x[0])===m.body);return e?'<button type="button" class="mod-celebration effect-'+e[0]+'" data-action="mod-replay" data-id="'+e[0]+'"><span>'+e[2]+'</span><b>'+e[1]+'</b><small>Tap to replay</small></button>':mentionText(m);}
function playModEffect(id){if(!currentModPair()||!MOD_EFFECTS.some(x=>x[0]===id)||!prefs.motion||matchMedia("(prefers-reduced-motion: reduce)").matches)return;const root=app.querySelector(".mod-duo");if(!root)return;root.querySelector(".mod-burst")?.remove();const fx=document.createElement("div");fx.className="mod-burst effect-"+id;fx.setAttribute("aria-hidden","true");for(let n=0;n<20;n++){const dot=document.createElement("i");dot.style.setProperty("--a",n*18+"deg");dot.style.setProperty("--d",(42+(n%5)*13)+"px");dot.style.setProperty("--delay",(n%4)*35+"ms");fx.append(dot);}root.append(fx);setTimeout(()=>fx.remove(),1100);}
function chatScreen(){const c=state.chat,other=c.kind==="direct"?state.members.find(m=>m.conversation_id===c.id&&m.user_id!==uid())?.user_id:null,sp=state.sparks.get(c.id),n=state.members.filter(m=>m.conversation_id===c.id&&m.status==="accepted").length,modDuo=modPair(c,uid(),other);
 const who='<button class="chat-who" data-action="'+(other?"friend-profile":"chat-options")+'" data-id="'+esc(other||"")+'"><span class="cw-av">'+avatarFor(c)+(other?petBuddy(profile(other),"s"):"")+'</span><span class="grow"><b>'+esc(titleFor(c))+friendEmoji(c)+(other?modBadge(other):"")+'</b><small>'+(sp?'<span class="spk">⚡ '+sp.days+'</span>':"")+'<span class="cw-sub">'+(c.kind==="group"?n+" people":modDuo?"Moderator chat":"Private chat")+'</span><span class="cw-typing">typing…</span></small></span></button>';
 const bobChat=c.kind==="direct"&&isBobUser(profile(other));
 return '<div class="screen chat-screen chat2 '+(prefs.chatLayout==="bubbles"?"layout-bubbles":"layout-thread")+(modDuo?" mod-duo theme-"+modTheme(c.id):"")+(bobChat?" bob-chat":"")+'">'+(bobChat?bobChatFx(profile(other)):chatWall(c.id))+(modDuo?'<div class="mod-duo-aurora" aria-hidden="true"></div>':"")+'<header class="chat-head2 chat-head3"><div class="ch-row">'+btn("back","Back","back","flat")+who+btn("start-voice","Voice call","phone","gbtn callv")+btn("start-video","Video call","video","gbtn callc")+btn("chat-style","Chat style and background","palette","gbtn",c.id)+(c.kind==="group"?btn("chat-options","Group options","more","gbtn"):"")+'</div></header>'+(modDuo?'<div class="mod-lounge-bar"><button data-action="mod-lounge">'+icon("sparkle",true)+' Mod lounge</button><span>'+esc(MOD_THEMES.find(t=>t[0]===modTheme(c.id))?.[1]||"")+'</span></div>':"")+'<div id="chat-call-banner"></div><div id="pinned-message">'+pinBar()+'</div><div id="message-list" class="message-list">'+messageHtml()+'</div><div id="typing-status" class="typing-status" role="status" hidden></div><div id="reply-draft">'+replyBar()+'</div><div id="mention-picker" class="mention-picker" hidden></div><form id="message-form" class="composer2"'+(legacyHistory?' hidden':'')+' >'+btn("quick-camera","Send a Flick","camera","capmini",c.id)+'<label class="field glassfield"><textarea name="message" id="message-input" rows="1" maxlength="4000" placeholder="Message '+esc(c.kind==="group"?titleFor(c):display(profile(other))||"")+'…"></textarea>'+btn("attach-chat","Attach","image","flat")+'<button type="button" class="iconbtn flat gifbtn" data-action="gif-picker" aria-label="Send a GIF">GIF</button><button type="button" class="iconbtn flat gifbtn extrabtn" data-action="chat-extras" aria-label="Games and more">🎮</button>'+btn("voice-note","Voice note","mic","flat")+'</label><button type="submit" class="iconbtn sendbtn" aria-label="Send">'+icon("send")+'</button></form></div>';}
const TL_COLORS=["#ff8fab","#7cc4ff","#5ee0a8","#c9a4ff","#ffc45c","#ff9a5a","#6fd3ff"];
function nameColor(id){if(id===uid())return "var(--accent)";let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))|0;return TL_COLORS[Math.abs(h)%TL_COLORS.length];}
function tlHead(m,mine){return '<div class="tl-head">'+(mine?'<span class="tl-you">You</span>':'<span class="tl-av">'+avatar(profile(m.sender_id),"s")+'</span>')+'<b style="color:'+nameColor(m.sender_id)+'">'+(mine?"You":esc(display(profile(m.sender_id))))+'</b>'+modBadge(m.sender_id)+'<span class="tl-time">'+esc(time(m.created_at))+'</span></div>';}
function flickCard(m,mine){let label,act="";if(mine){label=openedByOther(m.id)?"Opened":"Delivered";}else if(openedBy(m.id,uid())){label="Opened";}else{label="Tap to open";act=' data-action="open-flick" data-id="'+esc(m.id)+'"';}return '<button class="flick-tile '+(act?"fresh":"")+(mine?" mine":"")+'"'+act+'><span class="ft-blur"></span><span class="ft-in"><span class="ft-icon">'+icon(m.kind==="video"?"video":"camera")+'</span><b>'+(act?"Tap to open Flick":"Flick")+'</b><small>'+(m.kind==="video"?"Video":"Photo")+' · '+(act?"view once":label)+'</small></span></button>';}
function readReceipt(m,receiptId){
 if(m.localStatus)return '<span class="read-receipt">'+(m.localStatus==="sending"?"Sending…":m.localStatus==="failed"?'<button class="retry-message" data-action="retry-message" data-id="'+esc(m.id)+'">Not sent · Retry</button>':"✓ Sent")+'</span>';
 if(!prefs.receipts||m.id!==receiptId||m.sender_id!==uid()||m.flick||!state.chat)return "";
 const peers=state.members.filter(x=>x.conversation_id===m.conversation_id&&x.user_id!==uid()&&x.status==="accepted");
 const read=peers.filter(x=>x.last_read_at&&new Date(x.last_read_at)>=new Date(m.created_at)).length;
 const text=read?(state.chat.kind==="group"?"Seen by "+read:"Read"):"Sent";
 return '<span class="read-receipt '+(read?"seen":"")+'">'+(read?'✓✓ ':'✓ ')+esc(text)+'</span>';
}
const MESSAGE_EMOJIS=["❤️","😂","👍","😮","😢","🔥"];
function snippet(m){if(!m)return "Message unavailable";if(m.kind!=="text")return "Attachment";return (m.textLocked?"Encrypted text unavailable":m.body||"").slice(0,90);}
function jumpMessage(id){const target=$("msg-"+id);if(target){target.scrollIntoView({block:"center",behavior:prefs.motion?"smooth":"instant"});target.classList.remove("msg-highlight");requestAnimationFrame(()=>target.classList.add("msg-highlight"));}else toast("Message is not in this loaded history.");}
function replyBar(){return replyDraft&&!legacyHistory?'<div class="reply-strip"><span class="grow"><b>Replying to '+esc(display(profile(replyDraft.sender_id)))+'</b><small>'+esc(snippet(replyDraft))+'</small></span>'+btn("cancel-reply","Cancel reply","x","flat")+'</div>':"";}
function pinBar(){if(!pinnedMessage||legacyHistory)return "";return '<div class="reply-strip pinned-strip">'+icon("pin",true)+'<button class="grow" data-action="jump-msg" data-id="'+esc(pinnedMessage.message_id)+'"><b>Pinned message</b><small>'+esc(snippet(state.messages.find(m=>m.id===pinnedMessage.message_id)))+'</small></button>'+btn("unpin-message","Unpin","x","flat")+'</div>';}
function refreshPinned(){const el=$("pinned-message");if(el)el.innerHTML=pinBar();}
function reactionHtml(id){const rows=messageReactions.filter(r=>r.message_id===id&&MESSAGE_EMOJIS.includes(r.emoji));const counts=new Map();for(const r of rows)counts.set(r.emoji,(counts.get(r.emoji)||0)+1);
 return counts.size?'<div class="msg-reactions">'+[...counts].map(([e,n])=>'<button type="button" class="react-pill '+(rows.some(r=>r.emoji===e&&r.user_id===uid())?"mine":"")+'" data-action="react-message" data-id="'+esc(id+"|"+e)+'">'+e+' '+n+'</button>').join("")+'</div>':"";}
function chatMedia(m){return m.kind==="video"?'<button class="chat-video-card" data-action="view-chat-video" data-id="'+esc(m.id)+'" aria-label="Play video"><span class="chat-video-play">▶</span><span><b>Video</b><small>Tap to watch</small></span></button>':mediaTag(m.media_path,m.kind);}
function messageHtml(){
 const visible=visibleChatMessages(),receiptId=legacyHistory?null:C.latestReceiptMessageId(visible,uid());
 return (legacyHistory?'<button class="history-return" data-action="legacy-history">Back to new texts</button>':"")+(visible.length?'<div class="date-divider">'+(legacyHistory?"Archived history · not end-to-end encrypted":"Conversation")+'</div>'+visible.map((m,i)=>{
  if(m.lockReason==="previous-device"){
   if(visible[i-1]?.lockReason==="previous-device")return "";
   let count=1;while(visible[i+count]?.lockReason==="previous-device")count++;
   return '<div id="msg-'+esc(m.id)+'" class="locked-history-card">'+icon("lock",true)+'<div><b>'+count+' earlier encrypted '+(count===1?"text":"texts")+'</b><small>Available on the devices and accounts that originally received them. Group members can exchange new texts without adding each other.</small></div></div>';
  }
  const mine=m.sender_id===uid(),reply=m.reply_to?state.messages.find(x=>x.id===m.reply_to):null;
  if(prefs.chatLayout!=="bubbles"){
   const prev=visible[i-1],head=!prev||prev.sender_id!==m.sender_id||new Date(m.created_at)-new Date(prev.created_at)>5*60000;
   const q=m.reply_to?'<button class="msg-quote" data-action="jump-msg" data-id="'+esc(m.reply_to)+'"><b>'+esc(reply?display(profile(reply.sender_id)):"Reply")+'</b><small>'+esc(snippet(reply))+'</small></button>':"";
   const body=m.flick?flickCard(m,mine):q+(m.kind==="text"?'<div class="tl-text">'+modMessage(m)+lockedTextAction(m)+'</div>':chatMedia(m)+(m.body?'<div class="tl-text">'+esc(m.body)+'</div>':""))+reactionHtml(m.id);
   const rr=m.flick?"":readReceipt(m,receiptId);
   return '<div id="msg-'+esc(m.id)+'" class="tl-msg'+(head?" head":"")+(mine?" mine":"")+'">'+(head?tlHead(m,mine):"")+'<div class="tl-body">'+body+(m.flick?"":'<button class="message-actions" data-action="message-options" data-id="'+esc(m.id)+'" aria-label="Message options">'+icon("more",true)+'</button>')+'</div>'+(rr?'<div class="tl-meta">'+rr+'</div>':"")+'</div>';
  }
  if(m.flick)return '<div id="msg-'+esc(m.id)+'" class="message-wrap '+(mine?"mine":"")+'">'+(!mine?avatar(profile(m.sender_id),"s"):"")+flickCard(m,mine)+'</div><div class="meta-time">'+esc(time(m.created_at))+'</div>';
  const quote=m.reply_to?'<button class="msg-quote" data-action="jump-msg" data-id="'+esc(m.reply_to)+'"><b>'+esc(reply?display(profile(reply.sender_id)):"Reply")+'</b><small>'+esc(snippet(reply))+'</small></button>':"";
  return '<div id="msg-'+esc(m.id)+'" class="message-wrap '+(mine?"mine":"")+'">'+(!mine?avatar(profile(m.sender_id),"s"):"")+'<div class="bubble '+(mine?"mine":"")+'">'+(!mine&&state.chat.kind==="group"?'<div class="sender-tag">'+esc(display(profile(m.sender_id)))+'</div>':"")+quote+(m.kind==="text"?modMessage(m)+lockedTextAction(m):chatMedia(m)+(m.body?'<div>'+esc(m.body)+'</div>':""))+reactionHtml(m.id)+'</div><button class="message-actions" data-action="message-options" data-id="'+esc(m.id)+'" aria-label="Message options">'+icon("more",true)+'</button></div><div class="meta-time">'+esc(time(m.created_at))+readReceipt(m,receiptId)+'</div>';
 }).join(""):(!legacyHistory&&chatRawSignature===""?'<div class="chat-load-placeholder" role="status"><span class="camera-spinner"></span>Loading chat…</div>':empty("chat",legacyHistory?"No older messages":"Say hello",legacyHistory?"Older history is read-only.":"Send a message.")));
}
function updateCallBanner(){const el=$("chat-call-banner");if(!el||!state.chat)return;const call=state.calls.find(x=>x.conversation_id===state.chat.id);el.innerHTML=call&&!callsController.active?'<div class="pending-banner" style="margin:7px 12px"><div class="row">'+icon("phone")+'<div class="grow"><b>Active '+esc(call.mode)+' call</b></div><button class="btn inline" data-action="join-call" data-id="'+call.id+'">Join</button></div></div>':"";}
let mentionsAt=0,mentionsBusy=false;
async function checkMentions(){if(mentionsBusy||!uid()||Date.now()-mentionsAt<8000)return;mentionsAt=Date.now();mentionsBusy=true;const me=uid();
 try{const key="relay-mentions-seen-"+me;let seen=localStorage.getItem(key);const rows=await api.get("message_mentions",{select:"id,conversation_id,sender_id,everyone,created_at",mentioned:"eq."+me,order:"created_at.desc",limit:"10"});if(uid()!==me)return;
  if(!seen){localStorage.setItem(key,rows?.[0]?.created_at||new Date().toISOString());return;}
  const fresh=(rows||[]).filter(r=>r.created_at>seen).reverse();if(!fresh.length)return;localStorage.setItem(key,fresh[fresh.length-1].created_at);
  for(const r of fresh){if(state.view==="chat"&&state.chat?.id===r.conversation_id)continue;const c=state.conversations.find(x=>x.id===r.conversation_id);hap("long");toast(display(profile(r.sender_id))+(r.everyone?" pinged @everyone":" mentioned you")+(c?" in "+titleFor(c):""));}
 }catch{}finally{mentionsBusy=false;}}
async function sendMessage(body,kind="text",path=null,conversation=state.chat?.id,flick=false,options={}){
 if(!conversation)throw new Error("Choose a conversation first.");
 const row={conversation_id:conversation,sender_id:uid(),kind,body:body||"",media_path:path};if(flick&&state.v2)row.flick=true;
 if(kind==="text"){
  if(path||flick)throw Error("Invalid text");
  const owner=uid(),directory=await textDirectory(conversation,{force:!!options.force});
  if(directory.missing.length)throw Error("Everyone in this chat must update Relay before encrypted texts can be sent.");
  if(directory.changed.length){
   pendingTrust={cid:conversation,owner,fingerprint:directory.fingerprint,names:directory.changed,messageId:options.id};
   sheet("New encryption device",'<p>One or more people in this chat have a new device: '+esc(directory.changed.join(", "))+'. Only continue if you know they added the device. No key entry needed.</p><button class="btn full" data-action="approve-device-change">Trust new devices</button>',"trust-device");
   throw Error("Confirm the device change before sending.");
  }
  const meta={id:options.id||crypto.randomUUID(),conversation_id:conversation,sender_id:owner,e2ee_sender:directory.device.id};
  const payload=await RelayTextCrypto.sealText(meta,body,directory.device,directory.active);
  if(uid()!==owner)throw Error("Session changed");
  Object.assign(row,meta,{body:textMarker,e2ee:payload,mention_ids:mentionIds(body,conversation)});if(options.replyTo)row.reply_to=options.replyTo;else if(replyDraft?.conversation_id===conversation&&!options.id)row.reply_to=replyDraft.id;
 }
 let inserted;
 try{inserted=await api.insert("messages",row);}
 catch(e){if(kind==="text"&&options.id&&uid()===row.sender_id){textDirectoryCache.delete(conversation);const found=await api.get("messages",{id:"eq."+row.id,conversation_id:"eq."+conversation,select:"id,sender_id,created_at",limit:"1"}).catch(()=>[]);if(found?.[0]?.sender_id===row.sender_id)inserted=found;else throw e;}else throw e;}

 if(kind==="text"&&!options.id&&replyDraft?.conversation_id===conversation){replyDraft=null;if($("reply-draft"))$("reply-draft").innerHTML="";}
 if(state.chat?.id===conversation&&state.view==="chat")void loadChat().catch(()=>{});return inserted?.[0]||null;
}
async function deliverQueuedText(m){
 if(m.sender_id!==uid()||m.localStatus==="sending")return;
 m.localStatus="sending";if(state.chat?.id===m.conversation_id)refreshChatMessages(true);
 try{const sent=await sendMessage(m.body,"text",null,m.conversation_id,false,{id:m.id,replyTo:m.reply_to,force:m.retry});if(uid()!==m.sender_id)return;m.localStatus="sent";if(sent?.created_at)m.created_at=sent.created_at;}catch(e){if(uid()!==m.sender_id)return;m.localStatus="failed";m.retry=true;err(e);}
 if(state.chat?.id===m.conversation_id&&state.view==="chat")refreshChatMessages(true);
}
function queueText(text){const cid=state.chat?.id,owner=uid();if(!cid||!owner||!text||legacyHistory)return;const m={id:crypto.randomUUID(),conversation_id:cid,sender_id:owner,kind:"text",body:text,created_at:new Date().toISOString(),reply_to:replyDraft?.conversation_id===cid?replyDraft.id:null,localStatus:"queued"};pendingTextRows.set(m.id,m);replyDraft=null;if($("reply-draft"))$("reply-draft").innerHTML="";if($("message-input"))$("message-input").value="";hideMentionPicker();void deliverQueuedText(m);}
async function sendFile(file,conversation=state.chat?.id,flick=false,quiet=false){if(!conversation)throw new Error("Choose a chat.");if(!quiet)toast("Uploading…");const media=await api.upload(file,"chat/"+conversation+"/"+uid());await sendMessage("",media.kind,media.path,conversation,flick&&media.kind!=="audio");if(!quiet)toast("Sent");}
function momentCard(p,tall){const a=profile(p.author_id);return '<button class="mtile'+(tall?" tall":"")+(viewedPost(p.id)||p.author_id===uid()?"":" fresh")+'" data-action="view-moment" data-id="'+esc(p.id)+'">'+(p.media_path?mediaTag(p.media_path,p.media_kind,"mt-media"):'<span class="mt-text">'+esc(p.body)+'</span>')+'<span class="mt-av ring sm"><span>'+avatar(a,"s")+'</span></span><span class="mt-meta">'+(p.body&&p.media_path?'<b>'+esc(p.body)+'</b>':'')+'<small>'+esc(display(a))+' · '+esc(time(p.created_at))+'</small></span></button>';}
function momentsScreen(){
 const mine=state.momentFilter==="mine",list=mine?state.posts.filter(p=>p.kind==="moment"&&p.author_id===uid()):[...newMomentList(),...momentsList().filter(p=>viewedPost(p.id))],posts=state.posts.filter(p=>p.kind==="post");
 const cols=[[],[]];cols[1].push('<button class="mtile add" data-action="tab" data-id="camera">'+icon("plus")+'<b>Add to your Story</b></button>');list.forEach((p,i)=>cols[(i+1)%2===0?1:0].push(momentCard(p,i%3===0)));
 return '<div class="screen moments">'+topbar("Stories")+'<div class="content"><div class="chips"><button class="chip '+(!mine?"on":"")+'" data-action="moment-filter" data-id="all">Friends</button><button class="chip '+(mine?"on":"")+'" data-action="moment-filter" data-id="mine">Mine</button><button class="chip" data-action="new-post">'+icon("plus",true)+' Post</button></div><div class="masonry"><div>'+cols[0].join("")+'</div><div>'+cols[1].join("")+'</div></div>'+(posts.length&&!mine?'<div class="lbl">Posts</div>'+posts.map(postCard).join(""):"")+'</div>'+nav()+'</div>';
}
function postCard(p){const a=profile(p.author_id),liked=state.reactions.some(r=>r.user_id===uid()&&r.post_id===p.id),count=state.reactions.filter(r=>r.post_id===p.id).length;return '<article class="post-card"><div class="post-header">'+avatar(a)+'<div class="grow"><b>'+esc(display(a))+'</b><div class="muted">'+esc(p.kind==="moment"?"Story · ":"")+esc(time(p.created_at))+'</div></div>'+btn("post-options","Post options","more","flat",p.id)+'</div>'+mediaTag(p.media_path,p.media_kind,"post-slot")+(p.body?'<div class="post-body">'+esc(p.body)+'</div>':"")+'<div class="post-actions"><button class="'+(liked?"active":"")+'" data-action="like-post" data-id="'+p.id+'">'+icon("heart")+' '+count+'</button><button data-action="open-post" data-id="'+p.id+'">'+icon("chat")+' Comment</button></div></article>';}
let activityComments=[],activityAt=0,activityBusy=false;
function ownClips(){return state.posts.filter(p=>p.kind==="clip"&&p.author_id===uid()).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));}
async function refreshActivity(){if(!uid()||activityBusy||Date.now()-activityAt<12000)return;activityAt=Date.now();activityBusy=true;const who=uid(),ids=ownClips().map(p=>p.id);try{const rows=ids.length?await api.get("comments",{select:"id,post_id,author_id,body,created_at",post_id:"in.("+ids.join(",")+")",order:"created_at.desc",limit:"50"}):[];if(who===uid()){activityComments=rows||[];if(state.tab==="activity"&&!state.view&&!state.modal)render();}}catch{}finally{activityBusy=false;}}
function activityScreen(){const mentions=allowedChats().filter(c=>mentionInbox.has(c.id)),requests=state.friendships.filter(f=>f.status==="pending"&&f.recipient===uid()),ids=new Set(ownClips().map(p=>p.id)),likes=state.reactions.filter(r=>ids.has(r.post_id)&&r.user_id!==uid()),comments=activityComments.filter(c=>ids.has(c.post_id)&&c.author_id!==uid());
 const row=(a,id,img,name,desc,meta="")=>'<button class="activity-row" data-action="'+a+'" data-id="'+esc(id)+'">'+img+'<span class="grow"><b>'+esc(name)+'</b><small>'+esc(desc)+'</small></span>'+(meta?'<small>'+esc(meta)+'</small>':icon("chev",true))+'</button>';
 return '<div class="screen activity-screen">'+topbar("Activity")+'<div class="content"><div class="activity-intro"><h2>Your circle</h2><p>Mentions, requests and reactions to your Clips.</p></div>'+(mentions.length?'<div class="lbl">Mentions</div>'+mentions.map(c=>row("open-chat",c.id,avatarFor(c),titleFor(c),"Mentioned you")).join(""):"")+(requests.length?'<div class="lbl">Friend requests</div>'+requests.map(f=>row("tab","friends",avatar(profile(f.requester),"s"),display(profile(f.requester)),"Sent you a friend request")).join(""):"")+(likes.length||comments.length?'<div class="lbl">Your Clips</div>'+comments.slice(0,30).map(c=>row("clip-comments",c.post_id,avatar(profile(c.author_id),"s"),display(profile(c.author_id)),"Commented: "+c.body,time(c.created_at))).join("")+likes.slice(0,30).map(r=>row("clip-comments",r.post_id,avatar(profile(r.user_id),"s"),display(profile(r.user_id)),"Liked your Clip")).join(""):"")+(!mentions.length&&!requests.length&&!likes.length&&!comments.length?empty("bell","You’re all caught up","New activity from your friends will appear here."): "")+'</div>'+nav()+'</div>';}
function clipLiked(id){return state.reactions.some(r=>r.post_id===id&&r.user_id===uid());}
function clipLikeButton(id){return '<button class="clip-round clip-like'+(clipLiked(id)?" liked":"")+'" data-action="clip-like" data-id="'+esc(id)+'" aria-pressed="'+clipLiked(id)+'" aria-label="'+(clipLiked(id)?"Unlike":"Like")+'">'+icon("heart")+'<span class="clip-count">'+state.reactions.filter(r=>r.post_id===id).length+'</span></button>';}
const changingClips=new Set();
function refreshClipLikes(){for(const b of app.querySelectorAll(".clip-like")){const id=b.dataset.id,liked=clipLiked(id);b.classList.toggle("liked",liked);b.setAttribute("aria-pressed",String(liked));b.setAttribute("aria-label",liked?"Unlike":"Like");b.querySelector(".clip-count").textContent=state.reactions.filter(r=>r.post_id===id).length;}}
function clipHeart(id){const card=[...app.querySelectorAll(".clip-card")].find(c=>c.dataset.clip===id);if(!card||!prefs.motion||matchMedia("(prefers-reduced-motion: reduce)").matches)return;card.querySelector(".clip-heart-pop")?.remove();const pop=document.createElement("span");pop.className="clip-heart-pop";pop.setAttribute("aria-hidden","true");pop.innerHTML=icon("heart");card.append(pop);setTimeout(()=>pop.remove(),700);}
async function changeClipLike(id,force=false){if(changingClips.has(id)||!state.posts.some(p=>p.id===id&&p.kind==="clip"))return;const owner=uid(),was=clipLiked(id),next=force||!was;if(next)clipHeart(id);if(was===next)return;changingClips.add(id);if(next)state.reactions.push({post_id:id,user_id:owner});else state.reactions=state.reactions.filter(r=>r.post_id!==id||r.user_id!==owner);refreshClipLikes();try{if(next)await api.insert("reactions",{post_id:id,user_id:owner},{returning:false});else await api.delete("reactions",{post_id:"eq."+id,user_id:"eq."+owner});}catch(e){if(owner===uid()){state.reactions=state.reactions.filter(r=>r.post_id!==id||r.user_id!==owner);if(was)state.reactions.push({post_id:id,user_id:owner});refreshClipLikes();err(e);}}finally{changingClips.delete(id);}}
let sharedClipId=null;
function clipShareSheet(id){if(!state.posts.some(p=>p.id===id&&p.kind==="clip"))return;sharedClipId=id;const chats=allowedChats(),direct=new Set(chats.filter(c=>c.kind==="direct").flatMap(c=>state.members.filter(m=>m.conversation_id===c.id&&m.user_id!==uid()).map(m=>m.user_id))),friends=acceptedFriends().filter(p=>!direct.has(p.id));sheet("Send Clip",'<p class="muted">Share a reference to this Clip. Only the author’s accepted friends can open it, even in a group.</p>'+chats.map(c=>'<label class="user-row">'+avatarFor(c)+'<span class="grow">'+esc(titleFor(c))+'</span><input type="checkbox" name="clip-target" value="chat:'+esc(c.id)+'"></label>').join("")+friends.map(p=>'<label class="user-row">'+avatar(p,"s")+'<span class="grow">'+esc(display(p))+'</span><input type="checkbox" name="clip-target" value="friend:'+esc(p.id)+'"></label>').join("")+'<button class="btn full grad" data-action="send-clip-reference">Send Clip</button>',"clip-share");}
async function shareClipReferences(){const id=sharedClipId,targets=[...overlay.querySelectorAll('input[name="clip-target"]:checked')].map(x=>x.value);if(!id||!targets.length)throw Error("Choose a chat or friend.");let sent=0;for(const target of targets){const [kind,key]=target.split(":");try{const cid=kind==="chat"&&allowedChats().some(c=>c.id===key)?key:kind==="friend"&&acceptedFriends().some(p=>p.id===key)?await api.rpc("create_chat",{p_users:[key],p_name:""}):null;if(!cid)continue;await sendMessage("Relay Clip: "+id,"text",null,cid,false,{id:crypto.randomUUID()});sent++;}catch(e){if(state.modal==="trust-device")break;}}if(sent===targets.length){hideSheet();toast("Clip sent");}else toast(sent+" of "+targets.length+" chats received the Clip. Check the remaining chats.");}
function sharedClipText(m){const match=!m.textLocked&&/^Relay Clip: ([a-f0-9-]{36})$/i.exec(m.body||"");return match&&C.validUUID(match[1])?'<button class="shared-clip-card" data-action="open-shared-clip" data-id="'+esc(match[1])+'">'+icon("video")+'<span><b>Shared Clip</b><small>Tap to view</small></span>'+icon("chev",true)+'</button>':null;}
async function openSharedClip(id){const rows=await api.get("posts",{id:"eq."+id,kind:"eq.clip",select:"*",limit:"1"});if(!rows?.[0])throw Error("This Clip is unavailable or only visible to the author’s friends.");state.posts=state.posts.filter(p=>p.id!==id);state.posts.push(rows[0]);await openPost(id);}
function clipFeedRows(posts,owner){return posts.filter(p=>p.kind==="clip"&&p.author_id!==owner&&p.media_kind==="video"&&p.media_path).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,40);}
let clipsObserver=null,clipActive=null,clipMuted=true,clipRenderKey="";
function clipsScreen(){
 const clips=clipFeedRows(state.posts,uid());
 return '<div class="screen clips-screen"><header class="topbar clips-head"><h1 class="grow">Clips</h1><button class="iconbtn glassbtn" data-action="my-clips" aria-label="My Clips">'+icon("user")+'</button><button class="btn inline" data-action="new-clip">'+icon("plus",true)+' Post</button></header><div id="clips-feed" class="clips-feed">'+(clips.length?clips.map(p=>'<article class="clip-card" data-clip="'+esc(p.id)+'"><div class="clip-media"><video playsinline muted preload="none" aria-label="Clip by '+esc(display(profile(p.author_id)))+'"></video><span class="clip-loading">Loading clip…</span><button class="clip-play" data-action="clip-play" data-id="'+esc(p.id)+'" aria-label="Play or pause">▶</button></div><div class="clip-info"><button class="clip-author" data-action="friend-profile" data-id="'+esc(p.author_id)+'">'+avatar(profile(p.author_id),"s")+'<b>'+esc(display(profile(p.author_id)))+'</b></button>'+(p.body?'<p>'+esc(p.body)+'</p>':"")+'<small>'+esc(time(p.created_at))+'</small></div><div class="clip-actions">'+clipLikeButton(p.id)+'<button class="clip-round" data-action="clip-comments" data-id="'+esc(p.id)+'" aria-label="Comments">'+icon("chat")+'</button><button class="clip-round" data-action="clip-share" data-id="'+esc(p.id)+'" aria-label="Share Clip">'+icon("send")+'</button><button class="clip-round" data-action="clip-mute" aria-label="Toggle sound">'+icon("speaker")+'</button><button class="clip-round" data-action="post-options" data-id="'+esc(p.id)+'" aria-label="Report or block">'+icon("more")+'</button></div></article>').join("")+'<div class="clip-end"><b>You’re caught up</b><p>New Clips from friends will appear here.</p></div>':empty("video","No Clips yet","Clips from friends will appear here.","new-clip","Post a Clip"))+'</div>'+nav()+'</div>';
}
function stopClips(){clipsObserver?.disconnect();clipsObserver=null;clipActive=null;clipRenderKey="";for(const v of document.querySelectorAll(".clip-media video"))v.pause();}
async function activateClip(card){
 if(!card?.isConnected||state.tab!=="clips"||state.view)return;
 clipActive=card.dataset.clip;const v=card.querySelector("video"),p=state.posts.find(x=>x.id===clipActive);if(!p)return;
 for(const other of app.querySelectorAll(".clip-media video"))if(other!==v)other.pause();
 v.muted=clipMuted||!!callsController.active;
 if(!v.getAttribute("src")){
  try{const url=await api.mediaUrl(p.media_path);if(!v.isConnected||clipActive!==p.id)return;v.src=url;}catch{if(v.isConnected)card.querySelector(".clip-loading").textContent="Clip unavailable";return;}
 }
 if(clipActive===p.id&&!document.hidden){v.play().catch(()=>{card.querySelector(".clip-play").textContent="▶";});}
}
function wireClips(){
 const feed=$("clips-feed");if(!feed)return;const cards=[...feed.querySelectorAll(".clip-card")];
 for(const card of cards){const v=card.querySelector("video"),play=card.querySelector(".clip-play"),load=card.querySelector(".clip-loading");
  let lastTap=0;card.querySelector(".clip-media").addEventListener("pointerup",e=>{if(e.button!==0||e.target.closest("button"))return;const now=Date.now();if(now-lastTap<290){e.preventDefault();lastTap=0;void changeClipLike(card.dataset.clip,true);}else lastTap=now;});v.addEventListener("play",()=>{play.textContent="Ⅱ";play.classList.add("playing");load.hidden=true;});v.addEventListener("pause",()=>{play.textContent="▶";play.classList.remove("playing");});v.addEventListener("loadeddata",()=>{load.hidden=true;});v.addEventListener("error",()=>{load.hidden=false;load.textContent="Clip unavailable";});v.addEventListener("ended",()=>{play.textContent="↻";});}
 if(!cards.length)return;
 if(typeof IntersectionObserver==="function"){const ratios=new Map();clipsObserver=new IntersectionObserver(entries=>{for(const e of entries)ratios.set(e.target,e.intersectionRatio);const next=[...ratios].filter(x=>x[1]>.65).sort((a,b)=>b[1]-a[1])[0]?.[0];if(next&&next.dataset.clip!==clipActive)void activateClip(next);else if(!next){clipActive=null;for(const v of feed.querySelectorAll("video"))v.pause();}},{root:feed,threshold:[0,.65,1]});cards.forEach(c=>clipsObserver.observe(c));}else void activateClip(cards[0]);
}
function createClipSheet(){createPostSheet("clip");}
function myClipsSheet(){const clips=state.posts.filter(p=>p.kind==="clip"&&p.author_id===uid());sheet("My Clips",clips.length?clips.map(p=>'<div class="user-row"><div class="grow"><b>'+esc(p.body||"Clip")+'</b><small>'+esc(time(p.created_at))+'</small></div><button class="btn secondary inline" data-action="open-shared-clip" data-id="'+esc(p.id)+'">View</button><button class="btn secondary inline" data-action="post-options" data-id="'+esc(p.id)+'">Options</button></div>').join(""):'<p class="muted">You haven’t posted any Clips yet.</p>',"my-clips");}
document.addEventListener("visibilitychange",()=>{if(document.hidden){for(const v of document.querySelectorAll(".clip-media video"))v.pause();}else if(clipActive&&state.tab==="clips"&&!state.view){const card=[...document.querySelectorAll(".clip-card")].find(x=>x.dataset.clip===clipActive);if(card)void activateClip(card);}});
function createPostSheet(moment=false){if(moment==="clip"){state.attachment=null;sheet("Post a Clip",'<form id="post-form"><input type="hidden" name="kind" value="clip"><label class="field"><textarea name="body" maxlength="2000" placeholder="Add a caption (optional)"></textarea></label><div id="post-attach-preview"></div><button type="button" class="btn secondary full" data-action="clip-attach">Choose video</button><p class="notice">Only accepted friends can see your Clip. You can delete it in My Clips.</p><button class="btn full" type="submit">Post Clip</button></form>',"new-post");return;}sheet(moment?"New moment":"New post",'<form id="post-form"><label class="field"><textarea name="body" maxlength="2000" placeholder="What’s happening?"></textarea></label><div id="post-attach-preview"></div><div class="row" style="margin:13px 0"><button type="button" class="btn secondary" data-action="post-attach">'+icon("image",true)+' Add media</button><span class="grow"></span><select name="kind" class="field" style="color:var(--text);padding:8px;min-height:40px"><option value="post" '+(!moment?'selected':"")+'>Post</option><option value="moment" '+(moment?'selected':"")+'>Story (24h)</option></select></div><div class="notice">Visible only to accepted friends. Stories expire from the feed after 24 hours.</div><button class="btn full" type="submit" style="margin-top:15px">Share</button></form>',"new-post");state.attachment=null;}
async function postMedia(body,kind,file){if(kind==="clip"&&(!file||!C.fileMime(file).startsWith("video/")))throw Error("Choose a video for your Clip.");const media=file?await api.upload(file,"post/"+uid()):null;if(!body?.trim()&&!media)throw new Error("Add text or media.");if(media&&media.kind==="audio")throw new Error("Use a photo or video for a post.");await api.insert("posts",{author_id:uid(),kind,body:body||"",media_path:media?.path||null,media_kind:media?.kind||null});}
async function openPost(id,commentsOnly=false){const p=state.posts.find(x=>x.id===id);if(!p)throw new Error("This post is unavailable.");state.activePost=p;state.clipCommentsOnly=commentsOnly;const comments=await api.get("comments",{post_id:"eq."+id,select:"*",order:"created_at.asc",limit:"100"});if(p.kind==="clip")for(const v of app.querySelectorAll(".clip-media video"))v.pause();sheet(p.kind==="clip"?"Clip comments":p.kind==="moment"?"Story":"Post",(p.kind==="clip"?(commentsOnly?"":postCard(p)):postCard(p))+'<div class="section-title">Comments</div>'+((comments||[]).map(c=>'<div class="comment-row">'+avatar(profile(c.author_id),"s")+'<div class="grow"><b>'+esc(display(profile(c.author_id)))+'</b><p>'+esc(c.body)+'</p><span class="muted">'+esc(time(c.created_at))+'</span></div>'+ (c.author_id===uid()?btn("delete-comment","Delete comment","trash","flat",c.id):"")+'</div>').join("")||'<div class="muted">No comments yet.</div>')+'<form id="comment-form" class="row" style="margin-top:14px"><label class="field grow"><input name="body" maxlength="1000" required placeholder="Write a comment"></label><button class="iconbtn primary" type="submit" aria-label="Send comment">'+icon("send")+'</button></form>',"post-detail");await hydrate(overlay);}
function profileScreen(){const p=state.me,mine=state.posts.filter(x=>x.author_id===uid()&&x.kind==="moment"),views=id=>state.views.filter(v=>v.post_id===id&&v.viewer!==uid()).length,total=mine.reduce((n,x)=>n+views(x.id),0),top=[...state.sparks.values()].sort((a,b)=>b.days-a.days).slice(0,4);
 return '<div class="screen you2'+(isBobUser(p)?" is-bob":"")+(isModUser(p.id)?" is-mod":"")+(isOwnerUser(p.id)?" is-owner":"")+'"><div class="splash-bg"></div>'+(isOwnerUser(p.id)?ownerFx():"")+""+'<header class="topbar clear"><span class="grow"></span>'+btn("settings","Settings","settings","gbtn")+'</header><div class="content"><div class="hero"><button class="hero-av" data-action="avatar-editor" aria-label="Edit avatar">'+(isOwnerUser(p.id)?ownerOrbit():isModUser(p.id)?moderatorOrbit():"")+avatar(p,"xl")+petBuddy(p,"l")+'</button><h1><span class="nm">'+esc(display(p))+'</span>'+modBadge(p.id)+'</h1>'+(isOwnerUser(p.id)?'<div class="owner-line">'+ownerBadge(p.id)+'<span>Founder of Relay</span></div>':"")+'<div class="handle">@'+esc(p.username)+'</div>'+(isModUser(p.id)?'<div class="mod-ribbon">'+icon("shield",true)+' Relay moderator · team</div>':"")+(p.bio?'<p class="bio" data-action="edit-profile">'+esc(p.bio)+'</p>':'<button class="addbio" data-action="edit-profile">+ Add a bio</button>')+'<div class="row hero-btns"><button class="chip on" data-action="avatar-editor">✏️ Edit avatar</button><button class="chip" data-action="edit-profile">Edit profile</button></div></div><div class="song-row">'+songPill(p,true)+'</div><div class="stats"><span><b>'+acceptedFriends().length+'</b>Friends</span><span><b>⚡'+state.sparks.size+'</b>Sparks</span><span><b>'+mine.length+'</b>Stories</span></div><div class="lbl">My Story'+(mine.length?' · <button class="linkbtn inline" data-action="moment-viewers">'+total+' views</button>':"")+'</div><div class="hscroll">'+mine.map(x=>'<button class="mtile mini" data-action="view-moment" data-id="'+esc(x.id)+'">'+(x.media_path?mediaTag(x.media_path,x.media_kind,"mt-media"):'<span class="mt-text">'+esc(x.body)+'</span>')+'<span class="mt-meta"><small>👁 '+views(x.id)+'</small></span></button>').join("")+'<button class="mtile mini add" data-action="tab" data-id="camera">'+icon("plus")+'</button></div>'+'<div class="lbl">My Clips · '+ownClips().length+'</div><div class="profile-clips">'+ownClips().map(x=>'<button class="profile-clip" data-action="open-shared-clip" data-id="'+esc(x.id)+'">'+icon("video")+'<b>'+esc(x.body||"Clip")+'</b><small>'+esc(time(x.created_at))+'</small></button>').join("")+'<button class="profile-clip add-clip" data-action="new-clip">'+icon("plus")+'<b>Post a Clip</b></button></div><div class="lbl">Photos on my profile</div>'+(state.myPhotos==null?'<div class="muted" style="padding:6px 4px">Loading…</div>':photoGrid(state.myPhotos,true))+'<p class="muted small" style="margin:8px 4px 0">Anyone on Relay who opens your profile can see these.</p>'+(top.length?'<div class="lbl">Top Sparks</div><div class="topsparks">'+top.map(x=>{const c=state.conversations.find(c=>c.id===x.conversation_id);return c?'<button data-action="open-chat" data-id="'+c.id+'">'+avatarFor(c)+'<span class="spk">⚡'+x.days+'</span></button>':"";}).join("")+'</div>':"")+bobFx(p)+(window.RelayNative?.ringerEnabled?'<div class="lbl">Calls</div><div class="cardlist">'+settingRow("toggle-ringer","bell","Ring when Relay is closed",window.RelayNative.ringerEnabled()?"On":"Off")+'</div>':"")+'</div>'+nav()+'</div>';}
const settingRow=(a,i,title,desc="")=>'<button class="settings-row" data-action="'+a+'"><span class="iconbtn">'+icon(i,true)+'</span><div class="grow"><b>'+esc(title)+'</b><div class="muted">'+esc(desc)+'</div></div>'+icon("chev",true)+'</button>';
const SQC={orange:"#ff6a3d",amber:"#ffb547",blue:"#4c9bff",violet:"#9b7bff",pink:"#ff3d8b",mint:"#3ee0a0",gray:"#5b5b66",red:"#ff4d4d"};
const sqIcon=(i,c)=>'<span class="sq-ic" style="background:'+(SQC[c]||c)+'">'+icon(i,true)+'</span>';
const srow=(action,id,i,c,title,desc="",right)=>'<button class="s-row" data-action="'+action+'"'+(id!=null&&id!==""?' data-id="'+esc(id)+'"':"")+'>'+sqIcon(i,c)+'<span class="grow"><b>'+esc(title)+'</b>'+(desc?'<small>'+esc(desc)+'</small>':"")+'</span>'+(right==null?icon("chev",true):right)+'</button>';
const stoggle=(k,i,c,title,desc)=>srow("pref-toggle",k,i,c,title,desc,'<span class="switch'+(prefs[k]?" on":"")+'"><i></i></span>');
const sgroup=(title,rows)=>(title?'<div class="sg-title">'+esc(title)+'</div>':"")+'<div class="sgroup">'+rows.filter(Boolean).join("")+'</div>';
const seg=(k,opts)=>'<div class="seg">'+opts.map(([v,l])=>'<button class="'+(prefs[k]===v?"on":"")+'" data-action="pref-set" data-id="'+esc(k+"|"+v)+'">'+esc(l)+'</button>').join("")+'</div>';
const DOCK_STYLES=[["split","Split"],["island","Island"],["glass","Glass bar"],["neon","Neon"],["bubbles","Bubbles"],["floating","Floating"]];
const APP_STYLES=[["default","Relay"],["neon","Neon"],["glass","Aurora glass"],["chrome","Chrome"],["mono","Mono"],["soft","Soft"]];
function dockPreview(k){const d='<i></i><i></i><u></u><i></i><i></i>';return d;}
const ACCENT_LABEL={ember:"Ember",violet:"Violet",mint:"Mint",ocean:"Ocean",rose:"Rose",gold:"Gold"};
function chatNotifDesc(){return window.RelayNative?.chatNotificationsEnabled?(window.RelayNative.chatNotificationsEnabled()?"On · Android notifications":"Off"):(webNotificationsEnabled()?(webPushRegistered?"On · background push":"On · while Relay is running"):"Off · tap to allow");}
function lookPreview(){const w=wallInfo("");const sample=prefs.chatLayout==="bubbles"
 ?'<div class="lp-b them">you coming? 👀</div><div class="lp-b me">omw!!</div><div class="lp-b me">5 min ⚡</div>'
 :'<div class="tl-msg head"><div class="tl-head"><span class="tl-av">'+avatar({avatar:{skin:"#e9b48f",hair:"#3a2418",hairStyle:"bun",shirt:"#ff8fab",background:"#3a2030"}},"s")+'</span><b style="color:#ff8fab">Bre</b><span class="tl-time">7:42</span></div><div class="tl-body"><div class="tl-text">you coming? 👀</div></div></div><div class="tl-msg head mine"><div class="tl-head"><span class="tl-you">You</span><b style="color:var(--accent)">You</b><span class="tl-time">7:43</span></div><div class="tl-body"><div class="tl-text">omw!! 5 min ⚡</div></div></div>';
 return '<div class="look-preview layout-'+(prefs.chatLayout==="bubbles"?"bubbles":"thread")+'"><div class="chat-wall wall-'+esc(w.k)+'"'+(w.img?' style="background-image:linear-gradient(#0000004d,#000000a6),url('+w.img+')"':"")+'></div><span class="lp-label">LIVE PREVIEW</span><div class="lp-msgs">'+sample+'</div></div>';}
function modUserRow(u,extra=""){return '<div class="mod-row">'+avatar(u,"s")+'<div class="grow"><b>'+esc(u.display_name||u.username||"Deleted account")+modBadge(u.id)+'</b><small>@'+esc(u.username||"?")+extra+'</small></div>'+(!u.banned&&u.id!==uid()&&!state.friendships.some(f=>(f.requester===u.id||f.recipient===u.id)&&f.status==="accepted")?'<button class="btn inline" data-action="request-friend" data-id="'+esc(u.id)+'">Add</button>':"") +(state.isOwner&&u.id!==uid()&&!u.banned?'<button class="btn inline secondary" data-action="mod-toggle-role" data-id="'+esc(u.id+'|'+((u.moderator||state.mods?.has(u.id))?'off':'on'))+'">'+((u.moderator||state.mods?.has(u.id))?'Remove mod':'Make mod')+'</button>':"")+(u.moderator||isModUser(u.id)?"":u.banned?'<button class="btn inline secondary" data-action="mod-unban" data-id="'+esc(u.id)+'">Unban</button>':'<button class="btn inline danger" data-action="mod-ban" data-id="'+esc(u.id)+'">Ban</button>')+'</div>';}
function modPage(){const d=state.modData||{};if(!state.modData&&!state.modLoading)void loadModData();
 const tab=state.modTab||"reports";
 const tabs='<div class="seg">'+[["reports","Reports"+(d.reports?.length?" · "+d.reports.length:"")],["users","Find users"],["bans","Banned"+(d.bans?.length?" · "+d.bans.length:"")]].map(([k,l])=>'<button class="'+(tab===k?"on":"")+'" data-action="mod-tab" data-id="'+k+'">'+esc(l)+'</button>').join("")+'</div>';
 if(d.error)return tabs+'<div class="notice">'+icon("shield",true)+' '+esc(d.error)+'</div>';
 if(!state.modData)return tabs+'<div class="muted" style="padding:18px 4px">Loading…</div>';
 let body="";
 if(tab==="reports")body=(d.reports||[]).length?d.reports.map(r=>'<div class="mod-report"><div class="row"><span class="mod-kind">'+esc(r.target_kind)+'</span><small class="grow">by @'+esc(r.reporter_username||"?")+' · '+esc(time(r.created_at))+'</small></div><p>'+esc(r.reason)+'</p><div class="muted">Reported: '+(r.target_username?'@'+esc(r.target_username):"unknown")+(r.target_banned?" · banned":"")+'</div><div class="row mod-acts">'+(r.target_user&&!r.target_banned&&!isModUser(r.target_user)?'<button class="btn inline danger" data-action="mod-ban" data-id="'+esc(r.target_user)+'">Ban @'+esc(r.target_username||"user")+'</button>':"")+(r.target_kind!=="user"?'<button class="btn inline secondary" data-action="mod-remove" data-id="'+esc(r.target_kind+"|"+r.target_id+"|"+r.id)+'">Remove '+esc(r.target_kind)+'</button>':"")+'<button class="btn inline secondary" data-action="mod-dismiss" data-id="'+esc(r.id)+'">Dismiss</button></div></div>').join(""):'<div class="muted" style="padding:18px 4px">No reports right now. 🎉</div>';
 if(tab==="users")body='<form id="mod-find-form" class="row" style="gap:8px;margin:12px 0"><label class="field grow"><input name="q" placeholder="Username or name" autocapitalize="none" value="'+esc(state.modQuery||"")+'"></label><button class="btn inline" type="submit">Search</button></form>'+(d.found||[]).map(u=>modUserRow(u)).join("");
 if(tab==="bans")body=(d.bans||[]).length?d.bans.map(u=>modUserRow({...u,banned:true},u.reason?" · "+u.reason:"")).join(""):'<div class="muted" style="padding:18px 4px">Nobody is banned.</div>';
 return tabs+'<div class="mod-body">'+body+'</div>';}
async function loadModData(){state.modLoading=true;try{const [reports,bans]=await Promise.all([api.rpc("mod_reports",{}),api.rpc("mod_bans",{})]);state.modData={...(state.modData||{}),reports:reports||[],bans:bans||[],error:""};}catch(e){state.modData={error:/mod_|function|PGRST202/i.test(e.message)?"Mod tools need the moderation database update (migration 0016).":e.message};}finally{state.modLoading=false;}if(state.view==="settings"&&state.settingsPage==="mod")render();}
function settingsPage(pg){
 if(pg==="look"){let img="";try{img=localStorage.getItem("relay-chatbgimg-global")||"";}catch{}
  return lookPreview()+'<div class="sg-title">Accent</div><div class="acc-row">'+Object.keys(ACCENT_LABEL).map(k=>'<button class="acc-sw acc-'+k+(prefs.accent===k?" on":"")+'" data-action="pref-set" data-id="accent|'+k+'" aria-label="'+ACCENT_LABEL[k]+'"></button>').join("")+'</div>'
  +'<div class="sg-title">Wallpaper</div><div class="wall-strip">'+WALLS.map(([k,l])=>'<button class="ws '+(prefs.chatBg===k?"on":"")+'" data-action="set-wall" data-id="|'+k+'" aria-label="'+esc(l)+'"><span class="wall-'+k+'"></span></button>').join("")+'<button class="ws pick '+(prefs.chatBg==="img"?"on":"")+'" data-action="pick-wall" data-id="" aria-label="Your photo"><span'+(img?' style="background:center/cover url('+img+')"':"")+'>'+(img?"":icon("image",true))+'</span></button></div>'
  +(!state.isOwner?"":'<div class="sg-title">Dock · owner only</div><div class="style-grid">'+DOCK_STYLES.map(([k,l])=>'<button class="style-opt '+(prefs.dockStyle===k?"on":"")+'" data-action="pref-set" data-id="dockStyle|'+k+'"><span class="dock-prev dp-'+k+'">'+dockPreview(k)+'</span><small>'+esc(l)+'</small></button>').join("")+'</div>'
  +'<div class="sg-title">App style</div><div class="style-grid">'+APP_STYLES.map(([k,l])=>'<button class="style-opt '+(prefs.appStyle===k?"on":"")+'" data-action="pref-set" data-id="appStyle|'+k+'"><span class="app-prev ap-'+k+'"><i></i><b></b><b></b><em></em></span><small>'+esc(l)+'</small></button>').join("")+'</div>')
  +'<div class="sg-title">Call screen</div>'+seg("callStyle",[["full","Full screen"],["card","Card"],["chat","Call + chat"]])
  +'<div class="sg-title">Chat style</div>'+seg("chatLayout",[["thread","Thread"],["bubbles","Bubbles"]])+(prefs.chatLayout==="bubbles"?'<div class="sg-title">Bubble shape</div>'+seg("bubble",[["round","Rounded"],["sharp","Sharp"],["outline","Outline"]]):"")
  +'<div class="sg-title">App background</div>'+seg("base",[["amoled","AMOLED black"],["graphite","Graphite gray"]])
  +'<div class="sg-title">Text size</div>'+seg("textSize",[["normal","Normal"],["large","Large"]])
  +sgroup("Motion",[stoggle("motion","sparkle","violet","Animations","Subtle motion between screens"),stoggle("petMotion","paw","amber","Pet animations","Your pet bobs next to your avatar"),stoggle("haptics","sparkle","pink","Haptics","Little taps when you press things"),stoggle("compact","users","gray","Compact chat list","Fit more chats on screen")]);}
 if(pg==="mod")return modPage();
 if(pg==="chats")return sgroup("In chats",[stoggle("typingList","chat","mint","Typing in chat list","See who’s typing without opening the chat"),stoggle("receipts","check","violet","Read receipts","Show Sent / Read under your messages"),stoggle("sparks","bolt","amber","Spark counts","⚡ streak days next to friends"),stoggle("bestEmoji","smile","pink","Friend emojis","The emojis you pick for friends"),stoggle("rings","clock","orange","Stories on Chats","Friends’ Stories above your chats"),stoggle("enterSend","send","gray","Enter to send","Shift + Enter makes a new line")])+sgroup("Look",[srow("settings-page","look","palette","orange","Wallpaper & chat style",(WALLS.find(w=>w[0]===prefs.chatBg)||["","Your photo"])[1]+" · "+(prefs.chatLayout==="bubbles"?"Bubbles":"Thread"))]);
 if(pg==="alerts")return sgroup("Notifications",[srow("toggle-chat-notifications","","chat","violet","Messages",chatNotifDesc()),window.RelayNative?.typingNotificationsEnabled?srow("toggle-typing-notifications","","bell","pink","Friend is typing","Ping when a friend starts typing",'<span class="switch'+(window.RelayNative.typingNotificationsEnabled()?" on":"")+'"><i></i></span>'):"",window.RelayNative?.ringerEnabled?srow("toggle-ringer","","phone","mint","Ring when Relay is closed",window.RelayNative.ringerEnabled()?"On · calls show up like phone calls":"Off · calls only ring inside the app"):""])+(window.RelayNative?.ringerEnabled?"":'<div class="notice">'+icon("bell",true)+' On iPhone, keep Relay open to receive calls. A call keeps going if you briefly switch apps, but iOS may pause it.</div>');
 if(pg==="camera")return sgroup("Camera",[stoggle("rearFirst","camera","mint","Start on back camera","Open the camera facing away from you"),stoggle("mirrorSave","flip","blue","Mirror selfies","Save front camera shots the way you see them")]);
 if(pg==="privacy")return sgroup("Security",[srow("text-security","","shield","gray","Text security","Encryption devices for your texts"),srow("blocked","","block","red","Blocked accounts","Review or unblock"),srow("report-app","","flag","gray","Report a problem","Send a safety report")])+'<div class="notice">'+icon("lock",true)+' Only accepted friends can message or call you. Friends can add you to groups, and you can leave any group whenever you want.</div><p class="muted small-print">New ordinary texts use device encryption. Mentioned account IDs are visible to Relay for notification routing; message text stays encrypted. Older texts and attachments use server access controls and HTTPS. No system is completely secure. Flicks are hidden after viewing, but anyone can still screenshot or film their screen.</p>';
 if(pg==="account")return sgroup("Profile",[srow("edit-profile","","edit","orange","Display name & bio",display(state.me)),srow("change-username","","user","blue","Username","@"+state.me.username),srow("avatar-editor","","smile","amber","Avatar","Your Relay character")])+sgroup("",[srow("logout","","logout","gray","Sign out","")])+sgroup("",[srow("delete-account","","trash","red","Delete account","Permanently remove your account and data")]).replace('class="sgroup"','class="sgroup danger"')+'<p class="muted small-print">Relay Social · 0.7.0 alpha</p>';
 return "";
}
const SETTINGS_TITLES={mod:"Mod tools",look:"Look & feel",chats:"Chats",alerts:"Notifications",camera:"Camera",privacy:"Privacy & security",account:"Account"};
function settingsScreen(){const pg=state.settingsPage||"";if(pg&&SETTINGS_TITLES[pg])return '<div class="screen full settings2">'+header(SETTINGS_TITLES[pg],"",true)+'<div class="content">'+settingsPage(pg)+'</div></div>';
 const pet=PET_NAMES[C.normalizeAvatar(state.me.avatar).pet]||"No pet";
 return '<div class="screen full settings2">'+header("Settings","",true)+'<div class="content"><button class="s-profile" data-action="edit-profile"><span class="hero-av">'+avatar(state.me,"l")+petBuddy(state.me,"m")+'</span><span class="grow"><b>'+esc(display(state.me))+'</b><small>@'+esc(state.me.username)+' · Edit profile</small></span>'+icon("chev",true)+'</button>'
 +'<button class="plus-card" data-action="settings-page" data-id="look"><span class="plus-badge">'+icon("sparkle")+'</span><span class="grow"><b>Relay+ is free</b><small>Pets, wallpapers, themes & more</small></span>'+icon("chev",true)+'</button>'
 +sgroup("You",[srow("settings-page","look","palette","orange","Look & feel",ACCENT_LABEL[prefs.accent]+(state.isOwner?" · "+(APP_STYLES.find(x=>x[0]===prefs.appStyle)||["","Relay"])[1]+" · "+(DOCK_STYLES.find(x=>x[0]===prefs.dockStyle)||["","Split"])[1]+" dock":" · "+(prefs.base==="graphite"?"Graphite":"AMOLED"))),srow("avatar-pet","","paw","amber","Avatar & pet",pet),srow("pref-choose","launch","home","blue","Open Relay on",(LAUNCH_TABS.find(t=>t[0]===prefs.launch)||["","","Chats"])[2]+" · or hold any dock icon")])
 +sgroup("Chats",[srow("settings-page","chats","chat","violet","Chats","Wallpaper, typing, receipts"),srow("settings-page","alerts","bell","pink","Notifications","Messages, typing, calls"),(isBobAccount()?srow("bob-auto","","sparkle","violet","Bob autopilot",(bobAuto()?"On":"Off")+" · uses Gemma on this phone")+srow("bob-words","","chat","pink","Random words every 1–20 min",bobWordsOn()?"On":"Off")+srow("bob-lucas","","heart","pink","Crush texts to Lucas",bobLucasOn()?"On · every 10 min":"Off")+srow("bob-crush","","heart","pink","Crush texts to @keyonna",bobCrushOn()?"On · every minute":"Off")+srow("bob-calls","","phone","mint","AI calls every 30–60 min",bobCallsOn()?"On":"Off"):"")+srow("bob-info","","chat","gray","Bob (@bob)","bob may be weird. if so remove him"),srow("settings-page","camera","camera","mint","Camera",(prefs.rearFirst?"Back camera":"Front camera")+(prefs.mirrorSave?" · mirrored":""))])
 +(window.RelayNative?.checkUpdate?sgroup("App",[srow("check-update","","check","mint","Check for updates","Installed: build "+(window.RelayNative.buildNumber?.()||"?"))]):"")+(state.isMod?sgroup("Moderation",[srow("settings-page","mod","shield","red","Mod tools","Reports, bans, find users")]):"")+sgroup("Account",[srow("settings-page","privacy","shield","gray","Privacy & security","Encryption, blocked"),srow("settings-page","account","user","gray","Account","Username, sign out, delete")])+'</div></div>';}
const palettes={skin:["#ffe0c7","#f4d4b3","#e5b28b","#c68e6a","#a66847","#8d5a3b","#70452e","#4b3026"],hair:["#17151a","#332424","#5a3a22","#704434","#a45e39","#d7b884","#f1e3c3","#c0c0c8","#ff6a3d","#ff3d8b","#7c4dff","#3c8cff","#2fe07f"],eyeColor:["#2b222b","#5a3a22","#3c6cf0","#2f8f5f","#8a6a3a","#6b6f7a"],shirt:["#ff6a3d","#ff3d8b","#7c4dff","#3c8cff","#2fe07f","#ffc93c","#f4eee6","#32303d","#a68df2","#85cbb1"],background:["#ff8a65","#ff3d8b","#7c4dff","#3c8cff","#2f6f62","#ffc93c","#594674","#30293e","#a5573a","#2d3d6b"],petColor:["#ffb547","#ff8a65","#ff6a3d","#ff8fab","#c9a4ff","#7cc4ff","#5ee0a8","#8bd450","#e9e4dc","#8a6a52","#5b5b66","#2b2b30"],hatColor:["#ff6a3d","#ff3d8b","#7c4dff","#3c8cff","#2fe07f","#ffc93c","#f4eee6","#17151a"]};
function avatarScreen(){
 const d=state.avatarDraft,O=C.AV_OPTIONS,sel=state.avatarSection;
 const cats=[["face","Face"],["hairStyle","Hair"],["eyes","Eyes"],["mouth","Mouth"],["facialHair","Beard"],["glasses","Glasses"],["hat","Hats"],["outfit","Outfit"],["pet","Pet"],["background","Backdrop"]];
 const names={wave:"Wave",crop:"Crop",bun:"Bun",curls:"Curls",side:"Side part",buzz:"Buzz",long:"Long",afro:"Afro",braids:"Braids",spiky:"Spiky",ponytail:"Ponytail",bald:"Bald",round:"Round",oval:"Oval",square:"Square",heart:"Heart",normal:"Normal",happy:"Happy",wink:"Wink",sleepy:"Sleepy",lashes:"Lashes",wide:"Wide",soft:"Soft",bold:"Bold",raised:"Raised",none:"None",smile:"Smile",grin:"Grin",open:"Wow",smirk:"Smirk",neutral:"Chill",tongue:"Tongue",stubble:"Stubble",mustache:"Mustache",beard:"Beard",goatee:"Goatee",sunnies:"Sunnies",star:"Stars",cap:"Cap",beanie:"Beanie",bucket:"Bucket",headband:"Headband",crown:"Crown",studs:"Studs",hoops:"Hoops",tee:"Tee",hoodie:"Hoodie",jacket:"Jacket",jersey:"Jersey",turtleneck:"Turtleneck"};
 const styles=(key,label)=>'<div class="lbl">'+label+'</div><div class="av-grid">'+O[key].map(v=>'<button class="av-opt '+(d[key]===v?"on":"")+'" data-action="avatar-choice" data-key="'+key+'" data-id="'+v+'">'+avatar({...d,[key]:v},"m")+'<span>'+esc(names[v]||v)+'</span></button>').join("")+'</div>';
 const colors=(key,label)=>'<div class="lbl">'+label+'</div><div class="swatches">'+palettes[key].map(v=>'<button class="sw '+(d[key]===v?"on":"")+'" style="--swatch:'+v+'" data-action="avatar-choice" data-key="'+key+'" data-id="'+v+'" aria-label="'+label+" "+v+'"></button>').join("")+'</div>';
 const toggle=(key,label)=>'<button class="chip '+(d[key]?"on":"")+'" data-action="avatar-toggle" data-key="'+key+'">'+label+'</button>';
 const body={face:colors("skin","Skin tone")+styles("faceShape","Face shape")+'<div class="lbl">Details</div><div class="chips">'+toggle("freckles","Freckles")+toggle("blush","Blush")+'</div>'+styles("earrings","Earrings"),
  hairStyle:styles("hairStyle","Hairstyle")+colors("hair","Hair colour"),eyes:styles("eyes","Eyes")+colors("eyeColor","Eye colour")+styles("brows","Brows"),mouth:styles("mouth","Mouth"),facialHair:styles("facialHair","Facial hair"),
  glasses:styles("glasses","Glasses"),hat:styles("hat","Hats")+colors("hatColor","Hat colour"),outfit:styles("outfit","Outfit")+colors("shirt","Outfit colour"),background:colors("background","Backdrop"),pet:'<div class="lbl">Pet buddy · free</div><div class="av-grid">'+O.pet.map(v=>'<button class="av-opt pet-opt '+(d.pet===v?"on":"")+'" data-action="avatar-choice" data-key="pet" data-id="'+v+'">'+(v==="none"?'<span class="pet-none">'+icon("x")+'</span>':petSvg(v,d.petColor))+'<span>'+esc(PET_NAMES[v]||v)+'</span></button>').join("")+'</div>'+colors("petColor","Pet colour")}[sel]||"";
 return '<div class="screen full avatar-studio"><header class="topbar">'+btn("back","Back","back","gbtn")+'<h1 class="grow">Avatar</h1><button class="btn inline grad-btn" data-action="save-avatar">Save</button></header><div class="av-stage">'+avatar(d,"xl")+petBuddy({avatar:d},"l")+'<button class="chip shuffle" data-action="avatar-random">🎲 Shuffle</button></div><div class="studio-tabs2">'+cats.map(([k,l])=>'<button data-action="avatar-section" data-id="'+k+'" class="chip '+(sel===k?"on":"")+'">'+l+'</button>').join("")+'</div><div class="content">'+body+'</div></div>';
}
function cameraScreen(){const urgent=[...state.sparks.values()].find(x=>x.ends_soon),uc=urgent&&state.conversations.find(c=>c.id===urgent.conversation_id);const target=state.quickTarget&&state.conversations.find(c=>c.id===state.quickTarget);return '<div class="screen camera-screen cam2"><div class="camera-preview"><video id="camera-video" class="'+(state.facing==="user"?"mirror":"")+'" autoplay playsinline muted disablepictureinpicture poster="data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=="></video><div class="camera-focus-ring" hidden aria-hidden="true"></div><div id="camera-message" class="camera-msg" role="status"><span class="camera-spinner" aria-hidden="true"></span><span>Opening camera…</span></div></div><header class="cam-top">'+btn("tab","Close camera","x","gbtn","chats")+'<span class="grow"></span>'+(target?'<span class="to-pill">To: '+esc(titleFor(target))+'</span>':"")+'</header><div class="tool-rail">'+btn("flip-camera","Switch camera","flip","flat")+btn("camera-gallery","Gallery","image","flat")+'</div><div class="cam-bottom">'+(uc?'<div class="nudge">⚡ Your Spark with '+esc(titleFor(uc))+' ends today</div>':"")+ '<div class="camera-zoom" aria-label="Digital camera zoom"><button type="button" id="zoom-out" aria-label="Zoom out" disabled>−</button><button type="button" id="zoom-value" aria-label="Reset zoom" disabled>1×</button><button type="button" id="zoom-in" aria-label="Zoom in" disabled>+</button></div><button class="shutter-big" disabled aria-label="Tap for photo, hold for video"><span></span></button><div class="cam-hint" id="cam-hint">Tap for photo · hold for video</div></div>'+nav()+'</div>';}
let cameraGeneration=0,cameraStarting=false,cameraCaptureBusy=false,cameraHold=false;
const installedApp=window.matchMedia?.("(display-mode: standalone)")?.matches||navigator.standalone===true||!!window.RelayNative;
if(installedApp)document.documentElement.classList.add("installed-app");
const cameraVisible=()=>state.tab==="camera"&&!state.view;
for(const eventName of ["gesturestart","gesturechange","gestureend"])document.addEventListener(eventName,e=>{if(installedApp||cameraVisible())e.preventDefault();},{passive:false,capture:true});
document.addEventListener("touchmove",e=>{if(e.touches.length>1&&(installedApp||cameraVisible()))e.preventDefault();},{passive:false,capture:true});
let cameraZoom=1,cameraFocusTimer=null,cameraFocusNotice=false,cameraFocusSerial=0;
function updateCameraZoom(value){
 cameraZoom=Math.max(1,Math.min(4,Math.round(value*10)/10));
 const v=$("camera-video");
 if(v)v.style.transform=(state.facing==="user"?"scaleX(-1) ":"")+"scale("+cameraZoom+")";
 const label=$("zoom-value"),minus=$("zoom-out"),plus=$("zoom-in"),ready=Boolean(v?.parentElement.classList.contains("ready"));
 if(label){label.textContent=cameraZoom.toFixed(1).replace(/\.0$/,"")+"×";label.disabled=!ready;}
 if(minus)minus.disabled=!ready||cameraZoom<=1;
 if(plus)plus.disabled=!ready||cameraZoom>=4;
}
function flipCamera(){
 if(cameraCaptureBusy||cameraHold||state.recorder?.state==="recording"){toast("Finish capturing before switching cameras.");return;}
 stopCamera();state.facing=state.facing==="user"?"environment":"user";hap("tick");render();
}
async function focusCamera(preview,x,y){
 const track=state.mediaStream?.getVideoTracks()[0],v=$("camera-video"),gen=cameraGeneration;
 if(!track||!v?.videoWidth||!preview.isConnected||!preview.classList.contains("ready"))return;
 const serial=++cameraFocusSerial;
 const caps=track.getCapabilities?.()||{},settings=track.getSettings?.()||{},supported=navigator.mediaDevices?.getSupportedConstraints?.()||{};
 const pointSupported=Boolean(caps.pointsOfInterest||Object.hasOwn(settings,"pointsOfInterest")||supported.pointsOfInterest);
 const mode=caps.focusMode?.includes("single-shot")?"single-shot":caps.focusMode?.includes("continuous")?"continuous":null;
 const unavailable=()=>{if(!cameraFocusNotice){cameraFocusNotice=true;toast("Tap focus isn’t available on this camera. Autofocus stays on.");}};
 const ring=preview.querySelector(".camera-focus-ring");ring.hidden=true;
 const rect=preview.getBoundingClientRect(),px=Math.max(0,Math.min(1,(x-rect.left)/rect.width)),py=Math.max(0,Math.min(1,(y-rect.top)/rect.height));
 if(!pointSupported&&mode!=="single-shot"){unavailable();return;}
 const crop=C.coverCrop(v.videoWidth,v.videoHeight,preview.clientWidth,preview.clientHeight,cameraZoom);
 const point={x:(crop.x+crop.w*(state.facing==="user"?1-px:px))/v.videoWidth,y:(crop.y+crop.h*py)/v.videoHeight};
 const constraint={};
 if(pointSupported)constraint.pointsOfInterest=[point];
 if(mode)constraint.focusMode={exact:mode};
 try{
  await track.applyConstraints({...track.getConstraints?.(),...constraint});
  if(gen!==cameraGeneration||serial!==cameraFocusSerial||!preview.isConnected)return;
  const actual=track.getSettings?.()||{};
  // Unknown constraints are silently ignored by some browsers. Never claim point focus without support.
  if(pointSupported&&(!actual.pointsOfInterest?.length)){unavailable();return;}
  if(!pointSupported){if(actual.focusMode==="single-shot")toast("Autofocus requested");else unavailable();return;}
  ring.style.left=(px*100)+"%";ring.style.top=(py*100)+"%";ring.hidden=false;hap("tick");
  setTimeout(()=>{if(serial===cameraFocusSerial)ring.hidden=true;},750);
 }catch{if(gen===cameraGeneration&&serial===cameraFocusSerial)unavailable();}
}
function wireCameraGestures(){
 const preview=app.querySelector(".camera-preview");if(!preview)return;
 const pointers=new Map();let pinch=null,wasPinching=false,last=null,touchPinch=null;
 const distance=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
 const clearTap=()=>{clearTimeout(cameraFocusTimer);cameraFocusTimer=null;last=null;};
 preview.addEventListener("pointerdown",e=>{
  if(!preview.classList.contains("ready")||cameraCaptureBusy||cameraHold||e.button!==0)return;
  e.preventDefault();preview.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,started:performance.now()});
  if(pointers.size>=2){clearTap();wasPinching=true;if(pointers.size===2)pinch={distance:distance(),zoom:cameraZoom};}
 });
 preview.addEventListener("pointermove",e=>{
  const p=pointers.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
  if(!touchPinch&&pinch&&pointers.size===2&&pinch.distance>0)updateCameraZoom(pinch.zoom*distance()/pinch.distance);
 });
 const finish=(e,cancel=false)=>{
  const p=pointers.get(e.pointerId);if(!p)return;pointers.delete(e.pointerId);
  if(wasPinching){pinch=null;if(pointers.size===0)wasPinching=false;return;}
  if(cancel){clearTap();return;}
  if(Math.hypot(e.clientX-p.startX,e.clientY-p.startY)>14||performance.now()-p.started>380){clearTap();return;}
  const now=performance.now();
  if(last&&now-last.time<320&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<65){clearTap();flipCamera();return;}
  clearTap();last={x:e.clientX,y:e.clientY,time:now};
  const tap=last;cameraFocusTimer=setTimeout(()=>{last=null;cameraFocusTimer=null;void focusCamera(preview,tap.x,tap.y);},325);
 };
 // Safari can cancel pointer events when a second touch begins. Handle its native touch events too.
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 const touchDistance=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
 if(ios){
  preview.addEventListener("touchstart",e=>{if(e.touches.length===2&&preview.classList.contains("ready")&&!cameraHold){e.preventDefault();clearTap();wasPinching=true;touchPinch={distance:touchDistance(e),zoom:cameraZoom};}},{passive:false});
  preview.addEventListener("touchmove",e=>{if(touchPinch&&e.touches.length===2){e.preventDefault();if(touchPinch.distance>0)updateCameraZoom(touchPinch.zoom*touchDistance(e)/touchPinch.distance);}},{passive:false});
  const end=e=>{if(touchPinch&&e.touches.length<2){touchPinch=null;clearTap();}if(!e.touches.length){pointers.clear();pinch=null;wasPinching=false;}};
  preview.addEventListener("touchend",end,{passive:false});preview.addEventListener("touchcancel",end,{passive:false});
 }
 preview.addEventListener("pointerup",e=>finish(e));
 preview.addEventListener("pointercancel",e=>finish(e,true));
 preview.addEventListener("lostpointercapture",e=>{if(pointers.has(e.pointerId))finish(e,true);});
 $("zoom-out")?.addEventListener("click",()=>updateCameraZoom(cameraZoom-.5));
 $("zoom-in")?.addEventListener("click",()=>updateCameraZoom(cameraZoom+.5));
 $("zoom-value")?.addEventListener("click",()=>updateCameraZoom(1));
}
function cameraError(message){const n=$("camera-message");if(n){n.textContent=message;n.classList.add("camera-error");}}
function attachCameraStream(stream){
 const v=$("camera-video");if(!v)return;
 const ready=()=>{if(!v.isConnected||state.mediaStream!==stream||v.readyState<2||!v.videoWidth)return;
  v.parentElement.classList.add("ready");$("camera-message")?.remove();const sh=app.querySelector(".shutter-big");if(sh)sh.disabled=false;updateCameraZoom(cameraZoom);};
 v.muted=true;v.playsInline=true;v.srcObject=stream;
 v.addEventListener("loadeddata",ready,{once:true});v.addEventListener("playing",ready,{once:true});
 if(typeof v.requestVideoFrameCallback==="function")v.requestVideoFrameCallback(ready);
 v.play().then(()=>{if(typeof v.requestVideoFrameCallback!=="function")ready();}).catch(()=>{if(v.isConnected)cameraError("Camera couldn't start. Switch cameras or use Gallery.");});
}
async function startCamera(){
 if(callsController.active){cameraError("Camera is in use by your call.");return;}
 if(cameraStarting)return;
 if(!navigator.mediaDevices?.getUserMedia){cameraError("This device doesn't support camera capture. Use Gallery.");return;}
 const gen=++cameraGeneration;cameraStarting=true;
 try{
  // A 4:3 sensor mode preserves more vertical field of view on Android than 16:9.
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:state.facing},width:{ideal:1280},height:{ideal:960},aspectRatio:{ideal:4/3},frameRate:{ideal:30}},audio:false});
  if(gen!==cameraGeneration||state.tab!=="camera"||state.view){stream.getTracks().forEach(t=>t.stop());return;}
  state.mediaStream=stream;attachCameraStream(stream);
 }catch(e){if(gen===cameraGeneration)cameraError("Camera permission unavailable. Use Gallery or allow camera access.");}
 finally{if(gen===cameraGeneration)cameraStarting=false;}
}
function stopCamera(){cameraGeneration++;cameraStarting=false;cameraHold=false;clearTimeout(cameraFocusTimer);cameraFocusTimer=null;cameraFocusSerial++;cameraFocusNotice=false;cameraZoom=1;if(state.recorder?.state==="recording"){const rec=state.recorder;state.recorder=null;rec.stop();}state.recorder=null;state.mediaStream?.getTracks().forEach(t=>t.stop());state.mediaStream=null;}
function portraitCanvas(v,maxSize){
 const frame=v.parentElement, crop=C.coverCrop(v.videoWidth,v.videoHeight,frame.clientWidth,frame.clientHeight,cameraZoom), scale=Math.min(1,maxSize/Math.max(crop.w,crop.h)), canvas=document.createElement("canvas");
 canvas.width=Math.max(2,Math.round(crop.w*scale/2)*2);canvas.height=Math.max(2,Math.round(crop.h*scale/2)*2);
 const g=canvas.getContext("2d");
 if(state.facing==="user"&&prefs.mirrorSave){g.translate(canvas.width,0);g.scale(-1,1);}
 return {canvas,draw:()=>{const c=C.coverCrop(v.videoWidth,v.videoHeight,frame.clientWidth,frame.clientHeight,cameraZoom);g.drawImage(v,c.x,c.y,c.w,c.h,0,0,canvas.width,canvas.height);}};
}
function supportedMime(kind){const types=kind==="video"?["video/webm;codecs=vp8,opus","video/webm","video/mp4"]:["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg"];return types.find(x=>MediaRecorder.isTypeSupported(x))||"";}
async function capture(){
 const v=$("camera-video"),gen=cameraGeneration;if(!state.mediaStream||!v?.parentElement.classList.contains("ready")||cameraCaptureBusy)return;
 cameraCaptureBusy=true;
 try{
  if(state.recordMode==="video"){
   if(!globalThis.MediaRecorder)throw new Error("Video recording isn't supported by this WebView.");
   const mic=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   if(gen!==cameraGeneration||!cameraHold){mic.getTracks().forEach(t=>t.stop());return;}
   let timer=null,videoTracks=state.mediaStream.getVideoTracks(),recorder;
   try{
    const {canvas,draw}=portraitCanvas(v,1280);
    if(!canvas.captureStream)throw new Error("Portrait video recording isn't supported by this browser.");
    draw();videoTracks=canvas.captureStream(30).getVideoTracks();timer=setInterval(()=>{if(v.isConnected&&v.readyState>=2)draw();},33);
    const stream=new MediaStream([...videoTracks,...mic.getAudioTracks()]),mime=supportedMime("video"),chunks=[];
    recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);state.recorder=recorder;
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onstop=()=>{clearInterval(timer);videoTracks.forEach(t=>t.stop());mic.getTracks().forEach(t=>t.stop());if(state.recorder!==recorder||gen!==cameraGeneration)return;state.recorder=null;const blob=new Blob(chunks,{type:C.cleanMime(recorder.mimeType)||"video/webm"});if(blob.size)showShare(blob);};
    recorder.start();setTimeout(()=>{if(recorder.state==="recording")recorder.stop();},20000);
   }catch(e){clearInterval(timer);if(videoTracks!==state.mediaStream?.getVideoTracks()&&timer)videoTracks.forEach(t=>t.stop());mic.getTracks().forEach(t=>t.stop());state.recorder=null;throw e;}
  }else{
   const {canvas,draw}=portraitCanvas(v,1080);draw();
   // Show the captured frame and recipients immediately, while JPEG encoding runs.
   const shot={canvas};preparingShot=shot;state.attachment=null;state.shareTargets=new Set(state.quickTarget?[state.quickTarget]:[]);state.shareMoment=false;state.view="share";render();
   await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
   if(preparingShot!==shot||state.view!=="share")return;
   stopCamera();
   const blob=await new Promise(r=>canvas.toBlob(r,"image/jpeg",.82));
   if(preparingShot!==shot||state.view!=="share")return;
   preparingShot=null;
   if(!blob){state.view="";render();throw new Error("Photo capture failed. Try again.");}
   state.attachment=blob;const sc=app.querySelector(".share-sheet")?.scrollTop||0;render();const sh=app.querySelector(".share-sheet");if(sh)sh.scrollTop=sc;
  }
 }finally{cameraCaptureBusy=false;}
}
let attachmentUrl=null,preparingShot=null;
function clearAttachment(){preparingShot=null;if(attachmentUrl)URL.revokeObjectURL(attachmentUrl);attachmentUrl=null;state.attachment=null;}
function attachmentHtml(file){if(attachmentUrl)URL.revokeObjectURL(attachmentUrl);attachmentUrl=URL.createObjectURL(file);const k=C.fileMime(file).split("/")[0];return k==="image"?'<img class="attachment-preview" src="'+attachmentUrl+'" alt="Photo preview">':k==="video"?'<video class="attachment-preview" src="'+attachmentUrl+'" controls playsinline></video>':'<audio src="'+attachmentUrl+'" controls></audio>';}
function showShare(blob){preparingShot=null;stopCamera();state.attachment=blob;state.shareTargets=new Set(state.quickTarget?[state.quickTarget]:[]);state.shareMoment=false;state.view="share";render();}
function shareScreen(){const chats=allowedChats().sort((a,b)=>((state.sparks.get(b.id)?.days||0)-(state.sparks.get(a.id)?.days||0))||new Date(state.latest.get(b.id)?.created_at||b.created_at)-new Date(state.latest.get(a.id)?.created_at||a.created_at));const names=[...state.shareTargets].map(id=>titleFor(state.conversations.find(c=>c.id===id)));const label=names.length||state.shareMoment?"Send to "+[...names.slice(0,2),...(names.length>2?["+"+(names.length-2)]:[]),...(state.shareMoment?["Story"]:[])].join(", ").replace(/, (Story)$/," + $1"):"Pick who gets it";
 return '<div class="screen share-screen"><div class="share-preview">'+(preparingShot?'<div id="shot-preview" class="shot-preview"></div>':attachmentHtml(state.attachment))+'<header class="topbar over">'+btn("back","Back","back","glassbtn")+'<span class="grow"></span></header></div><section class="share-sheet"><div class="sheet-handle"></div><div class="row"><h2 class="grow">Send Flick</h2><span class="chip">'+icon("clock",true)+' View once</span></div><label class="moment-toggle'+(state.shareMoment?" on":"")+'">'+icon("clock")+'<span class="grow"><b>Post to my Story</b><small>All friends · disappears in 24h</small></span><input id="share-moment" type="checkbox" '+(state.shareMoment?"checked":"")+'><span class="tog"></span></label><div class="lbl">Friends & groups</div><div class="pick-grid">'+chats.map(c=>{const on=state.shareTargets.has(c.id),sp=state.sparks.get(c.id);return '<label class="pick'+(on?" on":"")+'"><input type="checkbox" data-share="'+c.id+'" '+(on?"checked":"")+'><span class="pick-av">'+avatarFor(c)+'<i class="tick">'+icon("check",true)+'</i></span><b>'+esc(titleFor(c))+'</b><small>'+(sp?"⚡"+sp.days:"&nbsp;")+'</small></label>';}).join("")+'</div><button class="btn full send-btn" data-action="send-share" '+(!preparingShot&&(names.length||state.shareMoment)?"":"disabled")+'>'+esc(preparingShot?"Preparing photo…":label)+' '+icon("send",true)+'</button></section></div>';}
async function sendShare(){if(!state.attachment||(!state.shareTargets.size&&!state.shareMoment))throw new Error("Pick a friend or your Story.");let successes=0;const failures=[];const thumb=attachmentUrl;toast("Sending…");for(const id of [...state.shareTargets]){try{await sendFile(state.attachment,id,true,true);state.shareTargets.delete(id);successes++;}catch(e){failures.push(e.message);}}if(state.shareMoment){try{await postMedia("","moment",state.attachment);state.shareMoment=false;successes++;}catch(e){failures.push(e.message);}}if(failures.length){render();throw new Error(successes+" sent. "+failures[0]+" Retry remaining selections.");}const blobUrl=thumb?URL.createObjectURL(state.attachment):null;if(blobUrl)URL.revokeObjectURL(blobUrl);clearAttachment();state.quickTarget=null;state.tab="chats";state.view="";await loadHome(true);render();hap("confirm");toast("Sent ⚡");}
function cancelVoice(){const rec=state.voiceRecorder;state.voiceRecorder=null;if(rec?.state==="recording")rec.stop();}
async function recordVoice(){
 if(callsController.active){toast("Your microphone is in use by the call.");return;}
 if(state.voiceRecorder?.state==="recording"){state.voiceRecorder.stop();return;}
 if(!globalThis.MediaRecorder)throw new Error("Voice notes aren't supported on this device.");
 const stream=await navigator.mediaDevices.getUserMedia({audio:true});const mime=supportedMime("audio");const chunks=[];const cid=state.chat.id;const rec=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);state.voiceRecorder=rec;rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());if(state.voiceRecorder!==rec)return;state.voiceRecorder=null;const b=new Blob(chunks,{type:C.cleanMime(rec.mimeType)||"audio/webm"});document.querySelector('[data-action="voice-note"]')?.classList.remove("danger");if(b.size)try{await sendFile(b,cid);}catch(e){err(e);}};rec.start();document.querySelector('[data-action="voice-note"]')?.classList.add("danger");toast("Recording voice note. Tap microphone again to send.");setTimeout(()=>{if(rec.state==="recording")rec.stop();},60000);
}
let callTickTimer=null,callAudioBlocked=false,callNotice="",incomingShown=null,callFocus=null,callPosition=null,callDrag=null,callSuppressClick=0;
const CALL_EFFECTS=[["none","Original","✦"],["cat","Cat ears","🐱"],["clown","Clown","🔴"],["party","Party glasses","⭐"],["alien","Alien","👽"]];
const callSurface=()=>$("relay-call-surface");
const callsController=new RelayCalls(api,RELAY_CONFIG,{
 react:(who,e)=>callReactFloat(who,e),
 change:()=>{
  if(callsController.active){
   state.callReturn=callReturnSnapshot();stopCamera();cancelVoice();hideSheet();state.remoteStreams.clear();callAudioBlocked=false;callNotice="";callFocus=null;callPosition=null;callDrag=null;state.view="call";render();
   clearInterval(callTickTimer);callTickTimer=setInterval(updateCallStatus,1000);
  }else{
   clearInterval(callTickTimer);callTickTimer=null;state.remoteStreams.clear();state.localCallStream=null;callNotice="";callAudioBlocked=false;callFocus=null;callPosition=null;callDrag=null;
   if(state.modal==="call-menu"||state.modal==="call-filters"||state.modal==="call-owner-menu")hideSheet();
   const full=state.view==="call";if(full)restoreCallReturn();state.callReturn=null;removeCallSurface();if(state.me)render();
  }
 },
 local:s=>{state.localCallStream=s;updateCallTile(callsController.uid,s,"local");updateCallControls();},
 remote:(id,s,status)=>{if(!callsController.active||!C.validUUID(id)||id===callsController.uid||!callsController.peers.has(id))return;const before=state.remoteStreams.get(id)?.status;if(status==="connected"&&before!==status)callNotice="";state.remoteStreams.set(id,{s,status});updateCallTile(id,s,status);updateCallControls();updateCallStatus();},
 remove:id=>{state.remoteStreams.delete(id);for(const el of callSurface()?.querySelectorAll(".call-person")||[]){if(el.dataset.peer!==id)continue;if(callConversation()?.kind==="group")el.remove();else resetCallTile(el);}if(callFocus===id)callFocus=null;updateCallLayout();updateCallStatus();},
 participants:()=>updateCallStatus(),
 error:e=>{callNotice=e.message||"Connecting…";updateCallStatus();},
 title:a=>titleFor(state.conversations.find(c=>c.id===a.conversation))
});
function callReturnSnapshot(){return {tab:state.tab,view:state.view==="call"?"":state.view,chat:state.chat,person:state.person,personReturn:state.personReturn,settingsPage:state.settingsPage};}
function restoreCallReturn(){
 const prev=state.callReturn||{};state.tab=prev.tab||"chats";state.view=prev.view||"";state.chat=prev.chat||null;
 if(state.view==="person"){state.person=prev.person||null;state.personReturn=prev.personReturn||null;if(!state.person)state.view="";}
 if(state.view==="settings")state.settingsPage=prev.settingsPage||"";
 if(state.view==="share"&&!state.attachment)state.view="";
 if(state.tab==="camera"&&!state.view){state.tab="chats";}
 if(state.view==="chat"&&(!state.chat||!state.conversations.some(c=>c.id===state.chat.id&&myMembership(c)?.status==="accepted"))){state.view="";state.chat=null;}
}
function minimizeCall(){
 if(!callsController.active||state.view!=="call")return;
 hideSheet();restoreCallReturn();render();if(state.view==="chat")void loadChat(true).catch(()=>{});hap("tick");
}
function expandCall(){
 if(!callsController.active||state.view==="call")return;
 state.callReturn=callReturnSnapshot();stopTyping();cancelVoice();stopCamera();hideSheet();if(viewer)closeViewer();document.activeElement?.blur?.();state.view="call";render();hap("tick");
}
function removeCallSurface(){
 const root=callSurface();if(root){for(const el of root.querySelectorAll("video,audio")){el.pause();el.srcObject=null;}root.remove();}
}
/* GIFs come from GIPHY. They're sent as animated WebP through normal chat media, so every client shows them. */
const GIPHY_KEY=RELAY_CONFIG.giphyKey||"";let gifSeq=0,gifTimer=null,gifList=[];
function gifSheet(){if(!state.chat)return;sheet("GIFs",'<label class="field gif-search">'+icon("search",true)+'<input id="gif-q" placeholder="Search GIPHY" autocomplete="off" enterkeyhint="search"></label><div id="gif-grid" class="gif-grid"><div class="muted" style="padding:14px 4px">Loading…</div></div><div class="gif-attr">Powered by GIPHY</div>',"gifs");void loadGifs("");}
async function loadGifs(q){const grid=$("gif-grid");if(!grid)return;if(!GIPHY_KEY){grid.innerHTML='<div class="muted" style="padding:14px 4px">GIFs aren’t set up yet.</div>';return;}const seq=++gifSeq;
 try{const u="https://api.giphy.com/v1/gifs/"+(q?"search":"trending")+"?api_key="+encodeURIComponent(GIPHY_KEY)+"&limit=30&rating=pg-13&bundle=messaging_non_clips"+(q?"&q="+encodeURIComponent(q):"");const r=await fetch(u);if(!r.ok)throw Error("GIPHY "+r.status);const j=await r.json();if(seq!==gifSeq||!$("gif-grid"))return;
  gifList=(j.data||[]).map(g=>({id:g.id,title:g.title||"GIF",prev:g.images?.fixed_width_small?.webp||g.images?.fixed_width?.webp||g.images?.fixed_width?.url,send:g.images?.fixed_height?.webp||g.images?.downsized?.url,w:+g.images?.fixed_width?.width||200,h:+g.images?.fixed_width?.height||200})).filter(g=>g.prev&&g.send);
  $("gif-grid").innerHTML=gifList.length?gifList.map((g,i)=>'<button class="gif-cell" data-action="gif-send" data-id="'+i+'" aria-label="'+esc(g.title)+'" style="aspect-ratio:'+g.w+'/'+g.h+'"><img src="'+esc(g.prev)+'" alt="" loading="lazy"></button>').join(""):'<div class="muted" style="padding:14px 4px">No GIFs found.</div>';
 }catch(e){if(seq===gifSeq&&$("gif-grid"))$("gif-grid").innerHTML='<div class="muted" style="padding:14px 4px">Couldn’t load GIFs. Check your connection.</div>';}}
async function sendGif(i){const g=gifList[+i],cid=state.chat?.id;if(!g||!cid)return;hideSheet();toast("Sending GIF…");const r=await fetch(g.send);if(!r.ok)throw Error("Couldn’t download that GIF.");const b=await r.blob();const type=/webp/.test(b.type)||/\.webp/.test(g.send)?"image/webp":b.type;await sendFile(new File([b],"gif."+(type==="image/webp"?"webp":"gif"),{type}),cid,false,true);hap("tick");}
document.addEventListener("input",e=>{if(e.target.id==="gif-q"){clearTimeout(gifTimer);const q=e.target.value.trim();gifTimer=setTimeout(()=>void loadGifs(q),350);}});
function callConversation(){return state.conversations.find(c=>c.id===callsController.active?.conversation);}
function callPeerId(c=callConversation()){return c?.kind==="direct"?state.members.find(m=>m.conversation_id===c.id&&m.user_id!==callsController.uid&&m.status==="accepted")?.user_id:null;}
function callIcon(g,off=false){return icon(g)+(off?'<span class="call-icon-slash" aria-hidden="true"></span>':"");}
function callControl(action,label,g,{on=false,off=false,end=false}={}){
 return '<button type="button" class="call-control'+(on?" on":"")+(end?" end":"")+'" data-action="'+action+'" aria-label="'+esc(label)+'"'+(end?"":' aria-pressed="'+Boolean(on)+'"')+'><span class="iconbtn">'+callIcon(g,off)+'</span><span class="call-control-label">'+esc(label)+'</span></button>';
}
const CALL_REACTS=["😂","❤️","🔥","😮","👏","💀","🫙","👁️"];
function callReactFloat(who,e){const root=callSurface();if(!root||!CALL_REACTS.includes(e))return;for(let i=0;i<5;i++){const x=document.createElement("span");x.className="call-react-float";x.textContent=e;x.style.left=(18+Math.random()*64)+"%";x.style.animationDelay=(i*.12)+"s";if(who!==uid())x.classList.add("theirs");root.appendChild(x);setTimeout(()=>x.remove(),2600);}}
function callControls(){const cam=!!callsController.cameraTrack;return (cam?callControl("call-flip","Flip","flip"):callControl("call-chat","Chat","chat"))+callControl("video-call-toggle","Camera","video",{on:!cam,off:!cam})+callControl("mute-call",callsController.muted?"Unmute":"Mute","mic",{on:callsController.muted,off:callsController.muted})+callControl("speaker-call","Speaker","speaker",{on:callsController.speaker})+callControl("leave-call","End","end",{end:true});}
let callTextsSig="",callTextsBusy=false;
async function updateCallTexts(){
 const box=$("call-texts"),a=callsController.active;if(!box||!a||callTextsBusy)return;
 callTextsBusy=true;
 try{const raw=await fetchChatRaw(a.conversation);const rows=await decodeTextRows(a.conversation,raw||[],{quiet:true});if(callsController.active?.id!==a.id)return;
  const hid=hiddenIds(),now=Date.now(),list=(rows||[]).filter(m=>m.kind==="text"&&m.body&&!m.textLocked&&!hid.has(m.id)&&now-Date.parse(m.created_at)<30000).slice(0,3).reverse();
  const sig=list.map(m=>m.id).join();if(sig===callTextsSig)return;callTextsSig=sig;
  box.innerHTML=list.map(m=>'<button type="button" data-action="call-chat"><b>'+esc(m.sender_id===uid()?"You":display(profile(m.sender_id)))+'</b> '+esc(m.body)+'</button>').join("");
 }catch{}finally{callTextsBusy=false;}
}
setInterval(()=>{if(uid()&&state.tab==="activity"&&!state.view&&!document.hidden)void refreshActivity();},15000);
setInterval(()=>{if(callsController.active&&state.view==="call"&&prefs.callStyle==="chat"&&!document.hidden)void updateCallTexts();},3000);
function callTile(id,label,local=false){return '<div class="call-tile call-person'+(local?" local-person":"")+'" data-peer="'+esc(id)+'" data-action="call-focus" data-id="'+esc(id)+'" role="button" tabindex="0" aria-label="Focus '+esc(label)+' camera"><div class="call-avatar-wrap">'+avatar(profile(id),"xl")+'</div><video playsinline autoplay muted></video>'+(local?"":'<audio autoplay playsinline></audio>')+'<span class="call-mute-indicator" hidden aria-label="Microphone muted">'+callIcon("mic",true)+'</span><div class="call-tile-caption"><b>'+esc(label)+'</b><span class="call-tile-state">'+(local?"You":"Connecting…")+'</span></div></div>';}
function ownerCallMenu(){if(!(state.isMod||state.isOwner)||!callsController.active)return;const peers=[...callsController.peers.keys()];sheet("Moderate call",'<p class="muted">Remove someone from this call without deleting them from the chat. '+(state.isOwner?'Mute someone once; they can unmute themselves.':'')+'</p>'+peers.map(id=>'<div class="user-row">'+avatar(profile(id),"s")+'<div class="grow"><b>'+esc(display(profile(id)))+'</b><small>'+(callsController.ownerMutes.has(id)?"Muted":"In call")+'</small></div>'+(state.isOwner?'<button class="btn secondary inline" data-action="owner-mute-peer" data-id="'+esc(id)+'">'+(callsController.ownerMutes.has(id)?"Allow mic":"Mute")+'</button>':"")+(!isOwnerUser(id)&&(state.isOwner||!isModUser(id))?'<button class="btn danger inline" data-action="mod-kick-call" data-id="'+esc(id)+'">Remove</button>':"")+'</div>').join("")+(!peers.length?'<p>No other participants yet.</p>':""),"call-owner-menu");}
function callScreen(){
 const c=callConversation(),group=c?.kind==="group",peer=callPeerId(c),ids=[...new Set(state.remoteStreams.keys())].filter(id=>C.validUUID(id)&&id!==callsController.uid&&callsController.peers.has(id)),mode=callsController.active?.mode||"voice",name=titleFor(c)||"Relay call",video=mode==="video"||!!callsController.videoTrack;
 const grid=group?callTile(callsController.uid,"You",true)+ids.map(id=>callTile(id,display(profile(id)))).join(""):(peer?callTile(peer,display(profile(peer))):"")+callTile(callsController.uid,"You",true);
 return '<div id="relay-call-surface" class="screen call-screen call-refresh '+(group?"group-call":video?"video-call":"voice-call")+'" data-call-id="'+esc(callsController.active?.id||"")+'" aria-label="Active call"><header class="relay-call-head">'+btn("call-minimize","Minimize call","back","call-head-btn")+'<div class="grow"><b>'+esc(name)+'</b><small id="call-mode-label">'+(group?"Group call":video?"Video call":"Voice call")+'</small></div>'+btn("call-menu","Call options","more","call-head-btn")+'</header><div class="call-mini-head"><span class="call-mini-live"><i></i><span id="mini-call-time">00:00</span></span><button type="button" data-action="call-expand" class="call-mini-expand" aria-label="Return to call">↗</button></div><div class="call-status-line"><span id="call-count" class="call-state-chip">Connecting</span><time id="call-time">00:00</time></div><div class="call-stage"><div id="call-grid" class="call-grid">'+grid+'</div></div><div class="call-mini-footer"><button class="call-mini-title" type="button" data-action="call-expand">'+esc(name)+'</button><button type="button" class="call-mini-end" data-action="leave-call" aria-label="End call">'+icon("end",true)+'</button></div><div id="call-texts" class="call-texts" aria-live="polite"></div><div class="call-feedback"><span id="call-status" role="status">Waiting for friends…</span><button class="call-reconnect" data-action="call-reconnect" hidden>Reconnect</button><button class="call-reconnect" data-action="call-enable-audio" hidden>Enable audio</button></div><div class="call-extras"><button class="call-flip" data-action="call-flip" hidden>'+icon("flip",true)+' Flip camera</button><button class="call-filter-pill" data-action="call-filters" hidden>✦ Effects</button><button class="call-share-pill" data-action="call-share" hidden>Share screen</button><button class="call-pip-pill" data-action="call-pip">PiP</button><button class="call-react-pill" data-action="call-react-menu">😂 React</button></div><div class="call-react-row" id="call-react-row" hidden>'+CALL_REACTS.map(e=>'<button type="button" data-action="call-react" data-id="'+e+'">'+e+'</button>').join("")+'</div><div class="call-controls" id="relay-call-controls">'+callControls()+'</div></div>';
}
function resetCallTile(tile){tile.classList.remove("video","call-connected","reconnecting");for(const media of tile.querySelectorAll("video,audio")){media.pause();media.srcObject=null;}const status=tile.querySelector(".call-tile-state");if(status)status.textContent="Waiting…";}
function syncCallMedia(element,tracks,muted){
 if(!element)return;
 const current=element.srcObject?.getTracks?.()||[];
 if(current.length!==tracks.length||tracks.some(t=>!current.includes(t))){
  element.srcObject=tracks.length?new MediaStream(tracks):null;
 }
 element.muted=muted;
 if(tracks.length&&element.paused)element.play().catch(()=>{if(!muted&&callsController.active){callAudioBlocked=true;updateCallStatus();}});
}
function updateCallTile(id,stream,status){
 const root=callSurface();if(!root||!callsController.active||!C.validUUID(id))return;
 const self=callsController.uid;
 if((id===self&&status!=="local")||(id!==self&&!callsController.peers.has(id)))return;
 const grid=root.querySelector("#call-grid");if(!grid)return;
 // One tile per account; prune any old duplicate nodes even after repeated track events.
 const matches=[...grid.querySelectorAll(".call-person")].filter(t=>t.dataset.peer===id);
 let tile=matches.find(t=>t.classList.contains("local-person")===(id===self));
 for(const old of matches)if(old!==tile){resetCallTile(old);old.remove();}
 if(!tile){grid.insertAdjacentHTML("beforeend",callTile(id,id===self?"You":display(profile(id)),id===self));tile=[...grid.querySelectorAll(".call-person")].find(t=>t.dataset.peer===id);}
 if(!tile)return;
 const local=id===callsController.uid,videoTracks=(stream?.getVideoTracks()||[]).filter(t=>t.readyState!=="ended"),audioTracks=(stream?.getAudioTracks()||[]).filter(t=>t.readyState!=="ended");
 const videoEl=tile.querySelector("video"),audioEl=tile.querySelector("audio"),inPiP=!local&&videoEl?.dataset.callPip==="true",ownerMuted=callsController.ownerMutes.has(id);
 syncCallMedia(videoEl,inPiP?[...videoTracks,...audioTracks]:videoTracks,!inPiP||ownerMuted);
 if(!local)syncCallMedia(audioEl,audioTracks,inPiP||ownerMuted);
 const isMuted=local?callsController.muted:callsController.ownerMutes.has(id)||stream?.micMuted===true;tile.classList.toggle("peer-muted",isMuted);const muteLabel=tile.querySelector(".call-mute-indicator");if(muteLabel){muteLabel.hidden=!isMuted;muteLabel.setAttribute("aria-label",callsController.ownerMutes.has(id)?"Muted by call moderator":"Microphone muted");}
 const showing=!stream?.camOff&&videoTracks.some(t=>t.enabled&&!t.muted);tile.classList.toggle("video",showing);tile.classList.toggle("screen-share",local?!!callsController.shareTrack:!!stream?.sharing);tile.classList.toggle("mirror",local&&callsController.facing==="user"&&!callsController.shareTrack);
 tile.classList.toggle("call-connected",status==="connected");tile.classList.toggle("reconnecting",["failed","disconnected"].includes(status));
 const label=tile.querySelector(".call-tile-state");if(label)label.textContent=local?(callsController.muted?"Muted":showing?(callsController.shareTrack?"Sharing screen":"Your camera"):"You"):status==="connected"?(showing?(stream?.sharing?"Sharing screen":"Video on"):"Camera off"):["failed","disconnected"].includes(status)?"Reconnecting…":"Connecting…";
 updateCallLayout();updateCallStatus();
}
function callLayoutSelection(ids,videoIds,localId,chosen,group,mini){
 const rem=ids.filter(id=>id!==localId);
 const defaultId=rem.find(id=>videoIds.includes(id))||rem[0]||ids[0]||null;
 const selected=ids.includes(chosen)?chosen:defaultId;
 return {primary:mini||!group?selected:ids.includes(chosen)?chosen:null,miniPrimary:selected};
}
function updateCallLayout(){
 const root=callSurface();if(!root)return;
 const seen=new Set();for(const t of root.querySelectorAll(".call-person")){const id=t.dataset.peer;if(!C.validUUID(id)||seen.has(id)||(id===callsController.uid&&!t.classList.contains("local-person"))){resetCallTile(t);t.remove();}else seen.add(id);}
 const group=root.classList.contains("group-call"),tiles=[...root.querySelectorAll(".call-person")],mini=root.classList.contains("call-minimized");
 const video=root.classList.contains("video-call")||group&&tiles.some(t=>t.classList.contains("video"));
 const ids=tiles.map(t=>t.dataset.peer),videoIds=tiles.filter(t=>t.classList.contains("video")).map(t=>t.dataset.peer);
 const {primary,miniPrimary}=callLayoutSelection(ids,videoIds,callsController.uid,callFocus,group,mini);
 root.classList.toggle("group-focused",group&&!!primary&&!mini);root.classList.toggle("mini-voice",mini&&!video);
 for(const tile of tiles){
  const id=tile.dataset.peer,main=id===primary;tile.classList.toggle("call-main-tile",main);tile.classList.toggle("call-small-tile",!main&&!!primary);tile.classList.toggle("mini-primary",id===miniPrimary);
  tile.tabIndex=mini?-1:0;tile.setAttribute("aria-pressed",String(main));
 }
}
function focusCallTile(id){
 if(!callsController.active)return;if(state.view!=="call"){expandCall();return;}
 const root=callSurface(),tile=root?.querySelector('[data-peer="'+id+'"]');if(!tile)return;
 if(!root.classList.contains("group-call")&&prefs.callStyle!=="card"&&(tile.classList.contains("call-main-tile")||root.classList.contains("voice-call")&&!tile.classList.contains("local-person"))){root.classList.toggle("ui-hidden");return;}
 if(root.classList.contains("group-call"))callFocus=callFocus===id?null:id;
 else if(root.classList.contains("video-call"))callFocus=id;
 updateCallLayout();hap("tick");
}
function updateCallControls(){
 const root=callSurface();if(!root||!callsController.active)return;
 const el=$("relay-call-controls"),markup=callControls();if(el&&el.dataset.markup!==markup){el.innerHTML=markup;el.dataset.markup=markup;}
 const flip=root.querySelector(".call-flip"),filter=root.querySelector(".call-filter-pill"),share=root.querySelector(".call-share-pill");
 if(share){share.hidden=false;share.textContent=callsController.shareTrack?"Stop sharing":"Share screen";share.setAttribute("title",navigator.mediaDevices?.getDisplayMedia?"Share your screen":"Screen sharing is not available on this device");share.classList.toggle("on",!!callsController.shareTrack);}
 if(flip)flip.hidden=!callsController.cameraTrack;if(filter){filter.hidden=!callsController.cameraTrack;filter.textContent=callsController.filter!=="none"?"✦ "+(CALL_EFFECTS.find(x=>x[0]===callsController.filter)?.[1]||"Effects"):"✦ Effects";}
 if(!root.classList.contains("group-call")){const v=callsController.active?.mode==="video"||!!callsController.videoTrack||[...state.remoteStreams.values()].some(x=>!x.s?.camOff&&x.s?.getVideoTracks().some(t=>t.enabled&&!t.muted));root.classList.toggle("video-call",v);root.classList.toggle("voice-call",!v);const label=$("call-mode-label");if(label)label.textContent=v?"Video call":"Voice call";}
 updateCallLayout();
}
function updateCallStatus(){
 const root=callSurface();if(!root||!callsController.active)return;
 const rem=[...state.remoteStreams].filter(([id])=>id!==callsController.uid&&callsController.peers.has(id)).map(([,v])=>v),connected=rem.filter(x=>x.status==="connected").length,failed=rem.some(x=>["failed","disconnected"].includes(x.status));
 const status=$("call-count");if(status){status.textContent=connected?(callConversation()?.kind==="group"?(connected+1)+" of "+(rem.length+1)+" connected":"Connected"):failed?"Reconnecting…":"Connecting…";status.classList.toggle("connected",connected>0);status.classList.toggle("reconnecting",failed&&connected===0);}
 const timer=$("call-time"),s=Math.max(0,Math.floor((Date.now()-callsController.startedAt)/1000)),time=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");if(timer)timer.textContent=time;
 const miniTimer=$("mini-call-time");if(miniTimer)miniTimer.textContent=failed?"Reconnecting":time;
 const feedback=$("call-status");if(feedback)feedback.textContent=callAudioBlocked?"Tap Enable audio if you can’t hear your friend.":failed?(connected?"Reconnecting other participants…":"Trying to restore the connection…"):callNotice||(!rem.length?"Waiting for friends…":connected?"":"Connecting media…");
 const retry=root.querySelector('[data-action="call-reconnect"]');if(retry)retry.hidden=!failed&&!rem.some(x=>x.status==="connecting")&&!callNotice;
 const audio=root.querySelector('[data-action="call-enable-audio"]');if(audio)audio.hidden=!callAudioBlocked&&!/audio interrupted|microphone disconnected/i.test(callNotice);
}
let callHiddenAt=0,callResumeAt=0;
const iosCallDevice=()=>!window.RelayNative&&(/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1));
function restoreCallAfterBackground(){
 if(!callsController.active||document.hidden)return;
 const now=Date.now();if(now-callResumeAt<600)return;callResumeAt=now;
 const duration=callHiddenAt?now-callHiddenAt:0;callHiddenAt=0;
 resumeCallAudio();
 // WebKit may keep a track marked live even though capture stopped while backgrounded.
 // Renew capture on foreground return, only if the caller had their microphone enabled.
 void callsController.resumeMedia(iosCallDevice()&&duration>1200).then(()=>resumeCallAudio(true));
}
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(callsController.active)callHiddenAt=Date.now();}else restoreCallAfterBackground();});
window.addEventListener("pageshow",restoreCallAfterBackground);
window.addEventListener("online",()=>{if(callsController.active){callsController.signalWake?.refresh();callsController.reconnect();restoreCallAfterBackground();}});
async function systemCallPiP(){
 const root=callSurface();if(!root||!callsController.active)return;
 const existing=root.querySelector('video[data-call-pip="true"]'),videos=[...root.querySelectorAll(".call-person.video:not(.local-person) video")],v=existing||videos.find(x=>x.readyState>=2&&x.videoWidth);
 if(!v){toast("A friend's camera or shared screen must be on for system PiP.");return;}
 const tile=v.closest(".call-person"),id=tile?.dataset.peer;
 const sync=()=>{const row=state.remoteStreams.get(id);if(row)updateCallTile(id,row.s,row.status);};
 const exit=()=>{delete v.dataset.callPip;sync();resumeCallAudio();};
 try{
  if(existing){if(v.webkitPresentationMode==="picture-in-picture"){v.webkitSetPresentationMode("inline");exit();return;}if(document.pictureInPictureElement===v){await document.exitPictureInPicture();exit();return;}exit();}
  const useWebkit=v.webkitSupportsPresentationMode?.("picture-in-picture")&&typeof v.webkitSetPresentationMode==="function";
  const useStandard=document.pictureInPictureEnabled&&typeof v.requestPictureInPicture==="function";
  if(!useWebkit&&!useStandard){toast("System PiP isn’t available for live calls on this device. Use Minimize inside Relay.");return;}
  v.dataset.callPip="true";sync();
  if(useWebkit){const change=()=>{if(v.webkitPresentationMode!=="picture-in-picture"){v.removeEventListener("webkitpresentationmodechanged",change);exit();}};v.addEventListener("webkitpresentationmodechanged",change);v.webkitSetPresentationMode("picture-in-picture");}
  else{v.addEventListener("leavepictureinpicture",exit,{once:true});await v.requestPictureInPicture();}
 }catch{exit();toast("This device did not allow call PiP. Use Minimize inside Relay.");}
}
function resumeCallAudio(rebind=false){
 callAudioBlocked=false;const root=callSurface();
 for(const tile of root?.querySelectorAll(".call-person:not(.local-person)")||[]){
  const v=tile.querySelector('video[data-call-pip="true"]'),el=v||tile.querySelector("audio");if(!el?.srcObject)continue;
  if(rebind&&(!v||el.paused)){const tracks=el.srcObject.getTracks();el.srcObject=new MediaStream(tracks);}
  el.play().catch(()=>{callAudioBlocked=true;updateCallStatus();});
 }updateCallStatus();
}
function clampCallPosition(x,y,w,h,viewport){
 const margin=12;const minX=viewport.left+margin,minY=viewport.top+margin;
 return {x:Math.min(Math.max(x,minX),Math.max(minX,viewport.left+viewport.width-w-margin)),y:Math.min(Math.max(y,minY),Math.max(minY,viewport.top+viewport.height-h-margin))};
}
function positionMiniCall(){
 const root=callSurface();if(!root?.classList.contains("call-minimized"))return;
 const v=window.visualViewport,viewport={left:v?.offsetLeft||0,top:v?.offsetTop||0,width:v?.width||innerWidth,height:v?.height||innerHeight};
 const w=root.offsetWidth,h=root.offsetHeight;
 const p=clampCallPosition(callPosition?.x??(viewport.left+viewport.width-w-14),callPosition?.y??(viewport.top+94),w,h,viewport);
 root.style.left=p.x+"px";root.style.top=p.y+"px";
}
function wireCallDrag(root){
 root.addEventListener("pointerdown",e=>{
  if(!root.classList.contains("call-minimized")||e.button!==0||e.target.closest("button"))return;
  const box=root.getBoundingClientRect();callDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.left,top:box.top,moved:false};root.setPointerCapture?.(e.pointerId);
 });
 root.addEventListener("pointermove",e=>{
  const d=callDrag;if(!d||d.id!==e.pointerId)return;
  const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<7)return;
  d.moved=true;root.classList.add("dragging");callPosition={x:d.left+dx,y:d.top+dy};positionMiniCall();e.preventDefault();
 });
 const finish=(e,cancel=false)=>{
  const d=callDrag;if(!d||d.id!==e.pointerId)return;callDrag=null;root.classList.remove("dragging");
  if(d.moved){callPosition={x:parseFloat(root.style.left),y:parseFloat(root.style.top)};callSuppressClick=Date.now()+350;}
  else if(!cancel){expandCall();callSuppressClick=Date.now()+350;}
 };
 root.addEventListener("pointerup",e=>finish(e));root.addEventListener("pointercancel",e=>finish(e,true));root.addEventListener("lostpointercapture",e=>finish(e,true));
 root.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches(".call-person")){e.preventDefault();focusCallTile(e.target.dataset.peer);}});
}
function syncCallSurface(){
 if(!callsController.active||!state.me){removeCallSurface();return;}
 let root=callSurface();if(root?.dataset.callId!==callsController.active.id){
  removeCallSurface();document.body.insertAdjacentHTML("beforeend",callScreen());root=callSurface();wireCallDrag(root);
 }
 const mini=state.view!=="call";
 root.classList.toggle("call-minimized",mini);root.classList.toggle("call-full",!mini);
 if(!mini){root.style.removeProperty("left");root.style.removeProperty("top");}
 if(state.localCallStream)updateCallTile(callsController.uid,state.localCallStream,"local");
 for(const [id,o]of state.remoteStreams)updateCallTile(id,o.s,o.status);
 updateCallControls();updateCallStatus();if(mini)positionMiniCall();
}
function callFilterSheet(){
 if(!callsController.cameraTrack){toast("Turn on your camera to try effects.");return;}
 sheet("Camera effects",'<p class="muted call-effect-hint">Costume effects are visible to everyone on the call. On devices without face tracking, center your face in the frame.</p><div class="call-effects-grid">'+CALL_EFFECTS.map(([id,label,glyph])=>'<button class="call-effect'+(callsController.filter===id?" selected":"")+'" data-action="call-set-filter" data-id="'+id+'" aria-pressed="'+(callsController.filter===id)+'"><span>'+glyph+'</span><b>'+label+'</b></button>').join("")+'</div>',"call-filters");
}
window.addEventListener("resize",positionMiniCall,{passive:true});
window.visualViewport?.addEventListener("resize",positionMiniCall,{passive:true});
window.visualViewport?.addEventListener("scroll",positionMiniCall,{passive:true});
function incomingCallSheet(c){
 if(!c||callsController.active)return;const conv=state.conversations.find(x=>x.id===c.conversation_id),name=titleFor(conv)||display(profile(c.creator));incomingShown=c.id;state.modal="ring";syncNativeBack();
 overlay.innerHTML='<div class="relay-ring" role="dialog" aria-modal="true" aria-label="Incoming call"><button class="ring-close iconbtn" data-action="close-modal" aria-label="Minimize incoming call">'+icon("back")+'</button><div class="ring-brand">'+relayMark()+'<b>Relay</b></div><div class="ring-main"><div class="ring-avatar">'+avatar(profile(c.creator),"xl")+'</div><h1>'+esc(name)+'</h1><p>Incoming '+esc(c.mode)+' call</p><span class="call-state-chip reconnecting">Ringing</span></div><div class="ring-controls"><button class="ring-action decline" data-action="decline-call" data-id="'+esc(c.id)+'"><span>'+icon("end")+'</span>Decline</button><button class="ring-action answer" data-action="join-call" data-id="'+esc(c.id)+'"><span>'+icon("phone")+'</span>Answer</button></div></div>';
}

function screenKey(){return state.view==="chat"?"chat:"+state.chat?.id:state.view==="person"?"person:"+state.person?.id:state.view||state.tab;}
function animateScreen(prev,next){
 const el=app.firstElementChild;if(!prev||!el||reduceMotion()||typeof el.animate!=="function")return;
 const tabs=["chats","moments","camera","friends","profile"],isTab=tabs.includes(prev)&&tabs.includes(next);
 if(isTab){
  const direction=tabs.indexOf(next)>tabs.indexOf(prev)?1:-1;
  const nodes=[...el.children].filter(n=>!/tabbar|camera-preview|cam-top|tool-rail|cam-bottom/.test(n.className||""));
  for(const n of nodes)n.animate([{opacity:.35,transform:"translateX("+(direction*18)+"px)"},{opacity:1,transform:"none"}],{duration:235,easing:"cubic-bezier(.16,1,.3,1)"});
  if(next==="camera")el.querySelector(".camera-preview")?.animate([{opacity:0},{opacity:1}],{duration:220});
 }else{
  const direction=next.startsWith("chat:")||["share","settings","avatar","gemma"].includes(next)?18:-12;const frames=[{opacity:.4,transform:"translateX("+direction+"px)"},{opacity:1,transform:"none"}];
  el.animate(frames,{duration:225,easing:"cubic-bezier(.16,1,.3,1)"});
 }
}
const reduceMotion=()=>!prefs.motion||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
function flyToInbox(url){if(url)URL.revokeObjectURL(url);}
function syncNativeBack(){try{window.RelayNative?.setCanGoBack?.(!!(state.modal||state.view||viewer||state.tab!=="chats"||(!state.me&&state.authStage==="form")),!reduceMotion());}catch{}}
function render(){if(songFor&&songFor!==uid()&&!(state.view==="person"&&state.person?.id===songFor))stopSong();
 syncNativeBack();
 if(state.view!=="chat"){hideMentionPicker();stopTyping();keyboardPinTimers.forEach(clearTimeout);keyboardPinTimers=[];keyboardPinUntil=0;document.documentElement.style.removeProperty("--chat-viewport-height");}
 if(!state.me){authScreen();syncDock();removeCallSurface();return;}
 if(mustUpdate()){if(state.modal)hideSheet();state.updateReturn={view:state.view,chat:state.chat};state.updateStage=state.updateStage&&state.updateStage!=="error"?state.updateStage:(window.RelayNative?.canInstallUpdates?.()===false?"permission":"ready");stopCamera();state.view="update";}
 const key=screenKey(),prevKey=state.screenKey;state.screenKey=key;
 renderInner();
 syncDock();syncCallSurface();
 if(key!==prevKey)animateScreen(prevKey,key);
 requestAnimationFrame(ownerBurst);
}
// One persistent dock outside the animated screen: only its contents change, so it never jumps between tabs.
function syncDock(){
 const fresh=app.querySelector(".tabbar");let dock=document.getElementById("relay-dock");
 if(!fresh){if(dock)dock.hidden=true;return;}
 fresh.remove();
 if(!dock){dock=document.createElement("nav");dock.id="relay-dock";document.body.appendChild(dock);}
 if(dock.className!==fresh.className)dock.className=fresh.className;
 const label=fresh.getAttribute("aria-label")||"";if(dock.getAttribute("aria-label")!==label)dock.setAttribute("aria-label",label);
 if(dock.innerHTML!==fresh.innerHTML)dock.innerHTML=fresh.innerHTML;
 dock.hidden=false;
}
function renderInner(){
 if(state.view||state.tab!=="clips")stopClips();
 if(!state.view&&state.tab==="clips"){if(callsController.active)for(const v of app.querySelectorAll(".clip-media video"))v.muted=true;const key=JSON.stringify(clipFeedRows(state.posts,uid()).map(p=>[p.id,p.body,p.created_at]));if(key!==clipRenderKey||!$("clips-feed")){stopClips();clipRenderKey=key;app.innerHTML=clipsScreen();wireClips();}else{app.querySelector(".clips-screen")?.insertAdjacentHTML("beforeend",nav());refreshClipLikes();}return;}
 if(state.view==="chat"){hideMentionPicker();app.innerHTML=chatScreen();signMessages($("message-list"));syncChatViewport();updateCallBanner();const list=$("message-list");hydrate().then(()=>{if(list?.isConnected)scrollChatBottom();});requestAnimationFrame(scrollChatBottom);}
 else if(state.view==="bob"){app.innerHTML=bobScreen();const list=$("bob-list");if(list)list.scrollTop=list.scrollHeight;}
 else if(state.view==="gemma"){app.innerHTML=gemmaScreen();const list=$("gemma-list");if(list)list.scrollTop=list.scrollHeight;}
 else if(state.view==="avatar")app.innerHTML=avatarScreen();
 else if(state.view==="update")app.innerHTML=updateScreen();
 else if(state.view==="person"){app.innerHTML=personScreen();hydrate();}
 else if(state.view==="settings")app.innerHTML=settingsScreen();
 else if(state.view==="share"){app.innerHTML=shareScreen();if(preparingShot)$("shot-preview")?.appendChild(preparingShot.canvas);}
 else if(state.view==="call"){if(!app.querySelector(".call-placeholder"))app.innerHTML='<div class="screen call-screen call-placeholder" aria-hidden="true"></div>';}
 else if(state.tab==="camera"){app.innerHTML=cameraScreen();wireShutter();wireCameraGestures();if(state.mediaStream)attachCameraStream(state.mediaStream);else void startCamera();}
 else{app.innerHTML=state.tab==="activity"?activityScreen():state.tab==="friends"?friendsScreen():state.tab==="moments"?momentsScreen():state.tab==="profile"?profileScreen():chatHome();hydrate();if(state.tab==="profile"&&state.myPhotos==null&&!state.loadingPhotos){state.loadingPhotos=true;loadMyPhotos().finally(()=>{state.loadingPhotos=false;});}}
}
function selectTab(tab){if(callsController.active&&tab==="camera"){toast("Your camera is in use by the call.");return;}const changed=tab!==state.tab||!!state.view;stopTyping();if(changed){document.activeElement?.blur?.();hap("tick");}cancelVoice();hideSheet();if(tab!=="camera")stopCamera();if(state.attachment||preparingShot)clearAttachment();state.quickTarget=null;state.view="";state.tab=tab;render();if(tab==="activity"){activityAt=0;void refreshActivity();}if(changed){const sc=document.scrollingElement;if(sc)sc.scrollTop=0;}}
function stopSession(){resetBob();homeReady=false;homeIssue="";homeAt=0;activityComments=[];activityAt=0;changingClips.clear();sharedClipId=null;stopClips();clipMuted=true;state.isOwner=false;state.ownerId=null;state.isMod=false;state.mods=new Set();modsAt=0;window.__relayOwner=false;applyPrefs();clearInterval(chatPoll);homeJob=null;chatLoadJob=null;chatLoadCid=null;chatRawSignature="";chatAuxAt=0;textDirectoryCache.clear();textDirectoryInflight.clear();chatSnapshots.clear();chatRawRequests.clear();preloadEpoch++;preloadOwner=null;preloadRequested=[];preloadRunning=false;pendingTextRows.clear();clearInterval(gemmaTimer);gemmaTimer=null;gemmaRows=[];gemmaRequest=null;gemmaRecent=false;gemmaSnapshot="";window.RelayNative?.clearGemmaResult?.();webPushRegistered=false;pushEndpoint="";textDevice=null;textDeviceJob=null;textDeviceUser=null;textPolicy=null;pendingTrust=null;legacyHistory=false;replyDraft=null;messageReactions=[];pinnedMessage=null;sharedWall=null;wallSeq++;stopTyping();clearInterval(typingInterval);noticeIds.clear();mentionNoticeIds.clear();mentionInbox.clear();noticeReady=false;typingNoticeSeen.clear();typingNoticeAt=0;state.myPhotos=null;state.person=null;cancelVoice();clearInterval(state.poll);stopCamera();clearAttachment();state.me=null;state.chat=null;state.profiles.clear();state.friendships=[];state.blocks=[];state.conversations=[];state.members=[];state.posts=[];state.reactions=[];state.calls=[];state.callMembers=[];state.opens=[];state.views=[];state.latest.clear();state.unread.clear();state.unopened.clear();state.sparks.clear();state.messages=[];state.lastHomeKey="";state.view="";state.tab=launchTab();state.authStage="welcome";hideSheet();if(callsController.active)void callsController.leave(false);}
function startupShell(error=""){app.innerHTML='<div class="screen home"><header class="topbar"><h1>Chats</h1></header><div class="content">'+(error?'<div class="empty"><b>Could not load chats</b><p>'+esc(error)+'</p><button class="btn" data-action="retry-startup">Retry</button><button class="text-action" data-action="startup-signout">Sign out</button></div>':'<div class="startup-loading" role="status"><span class="camera-spinner"></span><span>Loading chats…</span></div>')+'</div></div>';}
async function boot(){if(oauthBoot())return;if(api.restore()||api.session){bootLoading=true;startupShell();try{await afterSignIn();if(!state.me)return;return;}catch(e){bootLoading=false;if(state.me){poll();toast(e.message);return;}if(!api.session){authScreen();return;}startupShell(e.message);return;}}authScreen();}
function back(){stopTyping();cancelVoice();if(viewer){closeViewer();syncNativeBack();return true;}if(state.modal){hideSheet();return true;}if(state.view==="settings"&&state.settingsPage){state.settingsPage="";render();window.scrollTo(0,0);return true;}if(state.view==="call"){minimizeCall();return true;}if(state.view==="avatar"){state.view=state.avatarReturn||"";state.avatarReturn=null;render();return true;}if(state.view==="update"){hap("tick");return true;}if(state.view==="person"){state.view=state.personReturn?.view||"";state.chat=state.personReturn?.chat||state.chat;state.personReturn=null;state.person=null;render();return true;}if(state.view==="share"){clearAttachment();state.view="";state.tab="camera";render();return true;}if(!state.me&&state.authStage==="form"){state.authStage="welcome";authScreen();return true;}if(state.view){state.view="";state.chat=null;render();return true;}if(state.tab!=="chats"){selectTab("chats");return true;}return false;}
window.RelayBack=back;
async function handleNativeChat(){
 try{if(!uid())return;const cid=window.RelayNative?.takePendingChat?.();if(!cid||!C.validUUID(cid))return;await loadHome();await openChat(cid);}catch(e){err(e);}
}
window.RelayOpenChat=()=>{void handleNativeChat();};
function updateBanner(){const u=state.update;if(!u)return"";return '<button class="update-card" data-action="open-update"><span class="up-ic">'+icon("check")+'</span><span class="grow"><b>Update available</b><small>Relay build '+u.build+' · tap to install</small></span>'+icon("chev",true)+'</button>';}
function refreshUpdateBanner(){if(state.view==="update"){render();return;}const el=document.querySelector(".update-slot");if(el)el.innerHTML=updateBanner();}
function openUpdate(){if(callsController.active)return;if(state.view!=="update")state.updateReturn={view:state.view,chat:state.chat};state.updateStage=state.updateStage&&state.updateStage!=="error"?state.updateStage:(window.RelayNative?.canInstallUpdates?.()===false?"permission":"ready");stopCamera();state.view="update";render();}
function updateScreen(){const u=state.update||{},st=state.updateStage||"ready",pct=state.updatePct||0,mb=u.size?(u.size/1048576).toFixed(1)+" MB":"";
 const notes=String(u.notes||"").trim().slice(0,700);
 const main={ready:'<button class="btn big grad" data-action="install-update">'+icon("check",true)+' Install update</button>',
  permission:'<div class="perm-card"><b>One quick step</b><p>Android needs you to allow Relay to install updates. Turn on <i>Allow from this source</i>, then come back here.</p></div><button class="btn big white" data-action="allow-installs">Allow installs</button>',
  downloading:'<div class="up-progress"><i style="width:'+pct+'%"></i></div><div class="up-status">Downloading… '+pct+'%</div>',
  installing:'<div class="up-progress done"><i style="width:100%"></i></div><div class="up-status">Confirm the install on the Android prompt</div><button class="btn big secondary" data-action="install-update">Show the prompt again</button>',
  error:'<div class="perm-card err"><b>That didn’t work</b><p>'+esc(state.updateError||"Something went wrong.")+'</p></div><button class="btn big grad" data-action="install-update">Try again</button>'}[st];
 return '<div class="screen full update-screen"><div class="aurora"></div><header class="topbar"></header><div class="up-hero"><span class="up-logo"></span><h1>Update required</h1><p>Relay build <b>'+esc(u.build||"")+'</b>'+(u.current?' · you have build '+esc(u.current):"")+(mb?' · '+mb:"")+'</p></div>'+(notes?'<div class="up-notes"><div class="lbl">What’s new</div><p>'+esc(notes)+'</p></div>':"")+'<div class="up-actions">'+main+(st==="error"&&window.RelayNative?.openReleasePage?'<button class="linkbtn dim" data-action="update-browser">Download it in the browser instead</button>':"")+'<p class="up-why">This update is required to keep using Relay.</p></div></div>';}
function mustUpdate(){return !!(state.me&&state.update&&window.RelayNative&&state.view!=="update"&&state.view!=="call"&&!callsController.active);}
window.RelayUpdateAvailable=u=>{state.update=u;state.openUpdateWanted=false;state.manualUpdateCheck=false;if(state.view==="update"){render();return;}if(state.modal)hideSheet();if(viewer)closeViewer();if(mustUpdate())openUpdate();else refreshUpdateBanner();};
window.RelayOpenUpdate=()=>{if(state.update)openUpdate();else state.openUpdateWanted=true;};
window.RelayUpdateProgress=p=>{state.updatePct=p;state.updateStage=p>=100?"installing":"downloading";if(state.view==="update")render();if(p>=100)hap("confirm");};
window.RelayUpdatePermission=ok=>{state.updateStage=ok?"ready":"permission";if(ok){hap("confirm");toast("Installs allowed. Tap Install update.");}if(state.update&&state.view!=="update")openUpdate();else if(state.view==="update")render();};
window.RelayUpdateNone=b=>{state.manualUpdateCheck=false;state.openUpdateWanted=false;hap("tick");toast("You’re on the latest version (build "+b+").");};
window.RelayUpdateError=m=>{state.updatePct=null;if(state.view==="update"||state.updateStage==="downloading"||state.updateStage==="installing"){state.updateStage="error";state.updateError=m;if(state.view==="update")render();else err(new Error(m));}else{state.manualUpdateCheck=false;err(new Error(m));}};
function friendButtons(id){const f=state.friendships.find(x=>x.requester===id||x.recipient===id);if(!f)return '<button class="btn big grad" data-action="request-friend" data-id="'+id+'">'+icon("personplus",true)+' Add friend</button>';if(f.status==="accepted")return '<div class="row two"><button class="btn big white" data-action="direct-friend" data-id="'+id+'">'+icon("chat",true)+' Chat</button><button class="btn big grad" data-action="flick-friend" data-id="'+id+'">'+icon("camera",true)+' Send Flick</button></div>';if(f.recipient===uid())return '<div class="row two"><button class="btn big grad" data-action="accept-friend" data-id="'+f.id+'">Accept</button><button class="btn big secondary" data-action="decline-friend" data-id="'+f.id+'">Decline</button></div>';return '<button class="btn big secondary" disabled>Request sent</button>';}
function photoGrid(photos,mine){return '<div class="pgrid">'+(mine?'<button class="ptile add" data-action="add-photo">'+icon("plus")+'<span>Add photo</span></button>':"")+photos.map(x=>'<button class="ptile" data-action="'+(mine?"my-photo":"view-photo")+'" data-id="'+esc(x.id)+'">'+mediaTag(x.media_path,"image","pt-media")+'</button>').join("")+'</div>';}
async function openPerson(id){if(id===uid()){hideSheet();selectTab("profile");return;}void loadSong(id);if(state.view!=="person")state.personReturn={view:state.view,chat:state.chat};const base=profile(id);hideSheet();state.person={...(base||{id}),id,photos:null,loading:true};state.view="person";render();
 try{const r=await api.rpc("get_profile",{p_user:id});if(state.person?.id!==id)return;if(r){state.profiles.set(id,{...(state.profiles.get(id)||{}),id:r.id,username:r.username,display_name:r.display_name,avatar:r.avatar});state.person={...r,loading:false};}else state.person={...state.person,photos:[],loading:false};}
 catch(e){if(state.person?.id!==id)return;state.person={...state.person,photos:[],loading:false,legacy:true};}
 if(state.view==="person")render();
 void loadSavedWith(id);}
function directChatWith(id){return state.conversations.find(c=>c.kind==="direct"&&state.members.some(m=>m.conversation_id===c.id&&m.user_id===id));}
async function loadSavedWith(id){const c=directChatWith(id);if(!c){if(state.person?.id===id){state.person.saved=[];if(state.view==="person")render();}return;}
 let rows=[];try{rows=await api.get("messages",{select:"id,conversation_id,sender_id,kind,media_path,body,created_at,flick",conversation_id:"eq."+c.id,kind:"in.(image,video)",order:"created_at.desc",limit:"60"})||[];}catch{try{rows=await api.get("messages",{select:"id,conversation_id,sender_id,kind,media_path,body,created_at",conversation_id:"eq."+c.id,kind:"in.(image,video)",order:"created_at.desc",limit:"60"})||[];}catch{rows=[];}}
 const hid=hiddenIds();rows=rows.filter(m=>!m.flick&&m.media_path&&!hid.has(m.id));
 if(state.person?.id!==id)return;state.person.saved=rows;state.person.savedCid=c.id;if(state.view==="person"){const y=scrollY;render();window.scrollTo(0,y);}}
function savedGrid(p){const rows=p.saved||[];if(!rows.length)return '<div class="empty-photos">'+icon("pin")+'<span>Nothing saved yet. Open a Flick from '+esc(display(p))+' and tap Save in chat.</span></div>';
 return '<div class="saved-grid">'+rows.slice(0,24).map(m=>'<button class="stile" data-action="view-saved" data-id="'+esc(m.id)+'">'+mediaTag(m.media_path,m.kind==="video"?"video":"image","pt-media")+(m.kind==="video"?'<span class="st-play">▶</span>':"")+(m.body===SAVED_TAG?'<span class="st-bolt">⚡</span>':"")+'</button>').join("")+'</div>';}
function otherIn(c){return state.members.find(m=>m.conversation_id===c.id&&m.user_id!==uid())?.user_id;}
function modFx(){return '<div class="mod-fx" aria-hidden="true">'+Array.from({length:6},(_,i)=>'<i style="--x:'+((i*37)%100)+'%;--d:'+(3+(i%5))+'s;--delay:'+(i*.37).toFixed(2)+'s;--s:'+(6+(i%4)*3)+'px"></i>').join("")+'</div>';}
/* @bob's profile is weird on purpose, for everyone who views it. */
const isBobUser=p=>String(p?.username||"").toLowerCase()==="bob";
const BOB_LORE=[["Occupation","Professional human. Part-time drawer."],["Hometown","The third aisle of a Staples, 1993 to present"],["Height","Yes"],["Teeth","32 + the other ones"],["Hobbies","Breathing (advanced), having elbows, holding soup"],["Collection","47 jars of buttons. 48 if you count Gerald"],["Favorite food","Bread, eaten with my mouth hole"],["Last seen","Tomorrow"],["Relationship status","Married to a shopping cart (we licked it, so it counts)"],["Fears","Spoons that are too spoony. Wednesdays."],["Bathroom","Prefers stores that are high in the drawer"],["Pronouns","he / him / it / ham"]];
const BOB_FACTS=["Bob has never blinked on camera.","Bob’s knees whisper at night. They are mostly kind.","Bob keeps soup in his sock drawer for emergencies.","Bob once stared at a pigeon until it apologized.","Bob is a regular human man who enjoys human activities.","Bob does not have a basement. Please stop asking about the basement.","Gerald is fine. Gerald is in a better jar now."];
function bobFx(p,mine){if(!isBobUser(p))return "";return '<div class="bob-fx"><div class="bob-marquee"><span>we are friends now · this is permanent · we are friends now · this is permanent · we are friends now · this is permanent · </span></div>'
 +'<div class="bob-badges"><span>✓ Verified human</span><span>🫙 47 jars</span><span>🦴 Has elbows</span><span>🐦 Pigeon certified</span><span>👅 Licked a cart</span></div>'
 +'<div class="pf-sec"><b>About Bob</b><small>official</small></div><div class="bob-lore">'+BOB_LORE.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("")+'</div>'
 +'<div class="pf-sec"><b>Bob facts</b><small>true</small></div><div class="bob-facts">'+BOB_FACTS.map(f=>'<p>'+esc(f)+'</p>').join("")+'</div>'
 +'<div class="bob-gerald"><b>In loving memory of Gerald</b><small>Born: Tuesday · Died: also Tuesday · Was a button</small></div>'
 +'<div class="bob-mirror">ƃuᴉɥʇǝɯos ʇnoqɐ ʞuᴉɥʇ ʇ,uop</div><div class="bob-ticker2"><span>🧀 cheese uncle wallpaper · 🫙 jars: 47 · 👁️ 👁️ · mayonnaise forever · the ceiling is damp · 🧀 cheese uncle wallpaper · </span></div>'
 +'<div class="bob-float" aria-hidden="true"><i>👁️</i><i>🫙</i><i>🧀</i><i>🦷</i><i>👁️</i><i>🥄</i></div></div>';}
// Chatting with @bob: he becomes the wallpaper, and googly eyes follow your finger.
function bobChatFx(p){let tiles="";for(let i=0;i<24;i++)tiles+='<span style="--d:'+(i%5)+'">'+avatar(p,"m")+'</span>';
 return '<div class="bob-wall" aria-hidden="true">'+tiles+'</div><div class="bob-eyes" aria-hidden="true"><i><b></b></i><i><b></b></i></div>';}
function bobEyesFollow(x,y){const eyes=document.querySelectorAll(".bob-eyes i");for(const e of eyes){const r=e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,a=Math.atan2(y-cy,x-cx),d=Math.min(r.width/4,Math.hypot(x-cx,y-cy)/12);const b=e.firstChild;if(b)b.style.transform="translate("+(Math.cos(a)*d)+"px,"+(Math.sin(a)*d)+"px)";}}
const BOB_CHAOS=["bc-mirror","bc-flip","bc-scatter","bc-top","bc-wobble","bc-squish","bc-sideways","bc-tiny"];

const BOB_PLACEHOLDERS=["bob likes your typing sounds…","say something to bob…","bob is holding soup…","type slower. bob is reading…","🧀 cheese uncle wallpaper…","Message bob… or else","the walls are listening (they are soft)…"];
document.addEventListener("input",e=>{if(e.target.id!=="message-input")return;const root=document.querySelector(".bob-chat");if(!root)return;const r=Math.random();
 if(r<.18){const f=e.target.closest("form");f?.classList.remove("bob-shake");void f?.offsetWidth;f?.classList.add("bob-shake");}
 if(r>.82){const em=["👁️","🫙","🧀","🦷","🥄","🐦","🍞"][Math.floor(Math.random()*7)],x=document.createElement("span");x.className="bob-pop";x.textContent=em;x.style.left=(10+Math.random()*80)+"%";root.appendChild(x);setTimeout(()=>x.remove(),1600);}
 if(r>.6&&r<.66)e.target.placeholder=BOB_PLACEHOLDERS[Math.floor(Math.random()*BOB_PLACEHOLDERS.length)];
 
});
document.addEventListener("pointerdown",e=>{if(document.querySelector(".bob-chat"))bobEyesFollow(e.clientX,e.clientY);},{passive:true});
document.addEventListener("pointermove",e=>{if(document.querySelector(".bob-chat"))bobEyesFollow(e.clientX,e.clientY);},{passive:true});
setInterval(()=>{if(!document.querySelector(".bob-chat")||document.hidden)return;const r=Math.random();if(r<.35)bobEyesFollow(Math.random()*innerWidth,Math.random()*innerHeight);const root=document.querySelector(".bob-chat");if(root&&r>.85){root.classList.add("bob-flicker");setTimeout(()=>root.classList.remove("bob-flicker"),420);}},2200);
/* Chat extras: games, location, disappearing messages. Stored as normal (encrypted) texts with a ⟦tag|…⟧ body. */
const BALL=["it is certain","ask again later","absolutely not","the jar says yes","my sources say no","without a doubt","don't count on it","signs point to yes","very doubtful","yes, but only on tuesday"];
const WYR=[["have no elbows","have six elbows"],["eat soup with a fork forever","eat cereal with a knife forever"],["only whisper","only yell"],["have a pet pigeon that judges you","a pet goose that screams at strangers"],["never use your phone again","never eat your favorite food again"],["be able to fly but only 2 feet off the ground","be invisible but only when nobody is looking"],["live in a giant jar","live in a giant sock"],["have spaghetti for hair","sweat maple syrup"],["fight one horse-sized duck","100 duck-sized horses"],["always be 10 minutes late","always be 2 hours early"]];
const TTT_LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function hashStr(t){let h=0;for(const ch of String(t))h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h);}
function tttWinner(b){for(const [a,c,d] of TTT_LINES)if(b[a]!=="."&&b[a]===b[c]&&b[a]===b[d])return b[a];return b.includes(".")?"":"draw";}
function latestOf(cid,tag){for(let i=state.messages.length-1;i>=0;i--){const m=state.messages[i];if(m.conversation_id===cid&&String(m.body||"").startsWith("⟦"+tag+"|"))return m;}return null;}
function specialText(m){const parts=String(m.body).slice(1,-1).split("|"),tag=parts[0];
 if(tag==="ttt"){const b=(parts[1]||"").padEnd(9,".").slice(0,9),turn=parts[2]==="O"?"O":"X",xId=parts[3],oId=parts[4]||"";const win=tttWinner(b),isLatest=latestOf(m.conversation_id,"ttt")?.id===m.id;const me=uid(),myMark=me===xId?"X":(me===oId||(!oId&&me!==xId))?"O":"";
  const canMove=isLatest&&!win&&myMark===turn;const nm=id=>id?display(profile(id))||"?":"anyone";
  return '<div class="ttt"><b>🎮 Tic-tac-toe</b><div class="ttt-grid">'+[...b].map((c,i)=>'<button type="button" class="ttt-cell" '+(canMove&&c==="."?'data-action="ttt-move" data-id="'+esc(m.id+"|"+i)+'"':'disabled')+'>'+(c==="."?"":c)+'</button>').join("")+'</div><small>'+(win==="draw"?"Draw!":win?esc(nm(win==="X"?xId:oId))+" wins 🎉":isLatest?(canMove?"Your turn ("+turn+")":esc(nm(turn==="X"?xId:oId))+"’s turn ("+turn+")"):"older move")+'</small></div>';}
 if(tag==="8ball"){const q=parts.slice(1).join("|");return '<div class="ball8"><b>🎱 '+esc(q||"Magic 8-ball")+'</b><span>'+esc(BALL[hashStr(m.id)%BALL.length])+'</span></div>';}
 if(tag==="wyr"){const i=(+parts[1]||0)%WYR.length,[x,y]=WYR[i];return '<div class="wyr"><b>🤔 Would you rather…</b><button type="button" data-action="wyr-pick" data-id="'+i+'|A">'+esc(x)+'</button><button type="button" data-action="wyr-pick" data-id="'+i+'|B">'+esc(y)+'</button></div>';}
 if(tag==="wyrpick"){const i=(+parts[1]||0)%WYR.length,pick=WYR[i][parts[2]==="B"?1:0];return '<div class="wyr-pick">picked: <b>'+esc(pick)+'</b></div>';}
 if(tag==="loc"){const lat=+parts[1],lng=+parts[2];if(!isFinite(lat)||!isFinite(lng))return "";const z=15,n=2**z,fx=(lng+180)/360*n,fy=(1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2*n,tx=Math.floor(fx),ty=Math.floor(fy);
  let tiles="";for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)tiles+='<img alt="" loading="lazy" src="https://tile.openstreetmap.org/'+z+'/'+(tx+dx)+'/'+(ty+dy)+'.png">';
  const px=(fx-tx+1)/3*100,py=(fy-ty+1)/3*100;return '<div class="loc-card"><div class="loc-map">'+tiles+'<i style="left:'+px+'%;top:'+py+'%">📍</i></div><small>📍 Shared location · © OpenStreetMap</small></div>';}
 if(tag==="disappear")return '<div class="sys-pill">⏳ Disappearing messages turned '+(parts[1]==="on"?"on: messages vanish after they’re read":"off")+'</div>';
 return "";}
function disappearOn(cid){return latestOf(cid,"disappear")?.body==="⟦disappear|on⟧";}
// Delete my own texts once everyone has read them, while disappearing messages are on.
async function sweepDisappearing(cid){if(!cid||!disappearOn(cid))return;const peers=state.members.filter(x=>x.conversation_id===cid&&x.user_id!==uid()&&x.status==="accepted");if(!peers.length)return;
 const gone=state.messages.filter(m=>m.conversation_id===cid&&m.sender_id===uid()&&!String(m.body||"").startsWith("⟦disappear|")&&Date.now()-Date.parse(m.created_at)>8000&&peers.every(p=>p.last_read_at&&new Date(p.last_read_at)>=new Date(m.created_at)));
 for(const m of gone.slice(0,20)){try{await api.delete("messages",{id:"eq."+m.id,sender_id:"eq."+uid()});}catch{}}}
setInterval(()=>{if(state.view==="chat"&&state.chat&&!document.hidden)void sweepDisappearing(state.chat.id);},10000);
function chatExtras(c){return '<div class="chat-extras"><button type="button" data-action="game-ttt">🎮<span>Tic-tac-toe</span></button><button type="button" data-action="game-8ball">🎱<span>8-ball</span></button><button type="button" data-action="game-wyr">🤔<span>Would you rather</span></button><button type="button" data-action="send-location">📍<span>Location</span></button><button type="button" data-action="toggle-disappear">⏳<span>'+(disappearOn(c.id)?"Disappearing: on":"Disappearing: off")+'</span></button></div>';}
async function sendSpecial(body){const cid=state.chat?.id;if(!cid)return;hideSheet();await sendMessage(body,"text",null,cid,false);}
/* Profile songs */
let songAudio=null,songFor=null;
function stopSong(){try{songAudio?.pause();}catch{}songAudio=null;songFor=null;document.querySelectorAll(".song-pill").forEach(b=>b.classList.remove("playing"));}
async function playSong(path,owner){if(songFor===owner&&songAudio){if(songAudio.paused){await songAudio.play().catch(()=>{});document.querySelector(".song-pill")?.classList.add("playing");}else{songAudio.pause();document.querySelector(".song-pill")?.classList.remove("playing");}return;}
 stopSong();songFor=owner;try{const url=await api.mediaUrl(path);if(songFor!==owner)return;songAudio=new Audio(url);songAudio.loop=true;songAudio.volume=.7;await songAudio.play();document.querySelector(".song-pill")?.classList.add("playing");}catch{songFor=null;}}
function songPill(p,mine){if(!p?.song_path)return mine?'<button type="button" class="song-pill add" data-action="song-pick">🎵 Add a profile song</button>':"";return '<button type="button" class="song-pill" data-action="song-play" data-id="'+esc(p.id)+'"><span class="eq"><i></i><i></i><i></i></span>🎵 '+esc(p.song_title||"Profile song")+'</button>'+(mine?'<button type="button" class="song-x" data-action="song-remove" aria-label="Remove profile song">✕</button>':"");}
async function loadSong(id){try{const r=await api.get("profiles",{select:"song_path,song_title",id:"eq."+id,limit:"1"});const row=r?.[0];if(!row)return;const tgt=id===uid()?state.me:state.person?.id===id?state.person:null;if(!tgt)return;const had=tgt.song_path;tgt.song_path=row.song_path;tgt.song_title=row.song_title;if(had!==row.song_path)render();if(id!==uid()&&row.song_path&&state.view==="person"&&state.person?.id===id&&songFor!==id)void playSong(row.song_path,id);}catch{}}
function personScreen(){const p=state.person||{},photos=p.photos||[],f=state.friendships.find(x=>(x.requester===p.id||x.recipient===p.id)&&x.status==="accepted"),c=directChatWith(p.id),sp=c?state.sparks.get(c.id):null;
 const top=sp&&[...state.sparks.values()].every(x=>x.days<=sp.days);const saved=p.saved||[];
 const since=f?.created_at?new Date(f.created_at):null,yrs=since?Math.max(0,(Date.now()-since)/31557600000):0;
 const sinceTxt=!since?"—":yrs>=1?Math.floor(yrs)+"y":Math.max(1,Math.round(yrs*12))+"mo";
 const actions=f&&c?'<div class="pf-actions"><button class="pf-btn grad" data-action="quick-camera" data-id="'+c.id+'">Flick</button><button class="pf-btn white" data-action="open-chat" data-id="'+c.id+'">Chat</button><button class="pf-ic" data-action="person-call" data-id="'+c.id+'" aria-label="Call">'+icon("phone",true)+'</button></div>':'<div class="person-actions">'+friendButtons(p.id)+'</div>';
 return '<div class="screen full person pf3'+(isBobUser(p)?" is-bob":"")+(isModUser(p.id)?" is-mod":"")+(isOwnerUser(p.id)?" is-owner":"")+'"><div class="pf-glow"></div>'+(isOwnerUser(p.id)?ownerFx():"")+""+'<header class="topbar clear">'+btn("back","Back","back","gbtn")+'<span class="grow"></span>'+btn("friend-options","More","more","gbtn",p.id)+'</header><div class="content">'
 +'<div class="pf-hero"><div class="pf-text"><div class="pf-kicker">'+(top?"YOUR #1 FRIEND":f?"FRIEND":"@"+esc(p.username||""))+'</div><h1><span class="nm">'+esc(display(p))+'</span>'+friendEmoji(c)+'</h1>'+(isOwnerUser(p.id)?'<div class="owner-line">'+ownerBadge(p.id)+'<span>Founder of Relay</span></div>':"")+(isModUser(p.id)?'<div class="mod-ribbon">'+icon("shield",true)+' Relay moderator</div>':"")+'<div class="pf-handle">@'+esc(p.username||"")+'</div>'+(p.bio?'<p class="pf-bio">'+esc(p.bio)+'</p>':"")+'<div class="song-row">'+songPill(p,false)+'</div></div><div class="pf-art"><span class="pf-tile"></span>'+(isOwnerUser(p.id)?ownerOrbit():isModUser(p.id)?moderatorOrbit():"")+'<span class="pf-av">'+avatar(p,"xl")+'</span>'+petBuddy(p,"l")+'</div></div>'
 +(isBobUser(p)?'<div class="pf-stats bob-stats"><div><b>∞</b><small>day Spark 🫙</small></div><div><b>-3</b><small>friends</small></div><div><b>1743</b><small>years human</small></div></div><div class="bob-name-col" aria-hidden="true">B<br>O<br>B<br>B<br>O<br>B</div>':'')
 +'<div class="pf-stats'+(isBobUser(p)?' bob-hide':'')+'"><div><b class="'+(sp?"amber":"")+'">'+(sp?sp.days:0)+'</b><small>day Spark ⚡</small></div><div><b>'+(typeof p.friends==="number"?p.friends:"—")+'</b><small>friends</small></div><div><b>'+sinceTxt+'</b><small>friends with you</small></div></div>'
 +actions
 +bobFx(p)
 +(f?'<div class="pf-sec"><b>Saved in chat</b><small>'+(saved.length||"")+'</small></div>'+(p.saved?savedMosaic(p):'<div class="muted" style="padding:10px 4px">Loading…</div>'):"")
 +'<div class="pf-sec"><b>Photos</b><small>'+(photos.length||"")+'</small></div>'+(p.loading?'<div class="muted" style="padding:10px 4px">Loading…</div>':photos.length?photoGrid(photos,false):'<div class="empty-photos">'+icon("image")+'<span>'+esc(display(p))+' hasn’t posted any photos yet.</span></div>')+'</div></div>';}
function savedMosaic(p){const rows=(p.saved||[]).slice(0,5);if(!rows.length)return savedGrid(p);return '<div class="pf-mosaic n'+rows.length+'">'+rows.map((m,i)=>'<button class="stile" data-action="view-saved" data-id="'+esc(m.id)+'">'+mediaTag(m.media_path,m.kind==="video"?"video":"image","pt-media")+(m.kind==="video"?'<span class="st-play">▶</span>':"")+(m.body===SAVED_TAG?'<span class="st-flick">⚡ Flick</span>':"")+'</button>').join("")+'</div>';}
function viewPhoto(id){const list=state.view==="person"?state.person?.photos||[]:state.myPhotos||[];const x=list.find(p=>p.id===id);if(!x)return;const who=state.view==="person"?state.person:state.me;showViewer({path:x.media_path,kind:"image",who,sub:esc(time(x.created_at))+" · Profile photo",ring:60000});}
async function loadMyPhotos(){try{state.myPhotos=await api.get("profile_photos",{select:"id,media_path,created_at",user_id:"eq."+uid(),order:"created_at.desc",limit:"30"})||[];state.photosUnavailable=false;}catch{state.myPhotos=[];state.photosUnavailable=true;}if(state.tab==="profile"&&!state.view)render();}
async function addProfilePhoto(f){if(!C.fileMime(f).startsWith("image/"))throw new Error("Pick a photo for your profile.");toast("Uploading…");const m=await api.upload(f,"profile/"+uid());try{await api.insert("profile_photos",{user_id:uid(),media_path:m.path});}catch(e){throw new Error(/infinite recursion/i.test(String(e.message))?"Profile photo permissions are updating. Try again.":e.message);}hap("confirm");toast("Added to your profile");await loadMyPhotos();}
function myPhotoSheet(id){sheet("Profile photo",'<button class="settings-row" data-action="view-photo" data-id="'+esc(id)+'">'+icon("image")+'<span class="grow">View</span></button><button class="settings-row" data-action="delete-photo" data-id="'+esc(id)+'">'+icon("trash")+'<span class="grow">Remove from profile</span></button>',"photo");}
function renderStudio(){const y=scrollY,c=app.querySelector(".studio-tabs2")?.scrollLeft||0;render();scrollTo(0,y);const t=app.querySelector(".studio-tabs2");if(t)t.scrollLeft=c;}
let searchTimer=null,searchSeq=0;
function personRow(p){state.profiles.set(p.id,p);const f=state.friendships.find(x=>x.requester===p.id||x.recipient===p.id);const action=!f?'<button class="btn inline" data-action="request-friend" data-id="'+p.id+'">Add</button>':f.status==="accepted"?'<button class="btn inline secondary" data-action="direct-friend" data-id="'+p.id+'">Chat</button>':f.recipient===uid()?'<button class="btn inline" data-action="accept-friend" data-id="'+f.id+'">Accept</button>':'<span class="chip">Requested</span>';return '<div class="person-row"><button class="person-main" data-action="friend-profile" data-id="'+p.id+'">'+avatar(p)+'<span class="grow"><b>'+esc(display(p))+modBadge(p.id)+'</b><small>@'+esc(p.username)+(f?.status==="accepted"?" · Friend":"")+'</small></span></button>'+action+'</div>';}
async function peopleSearch(q,now=false){state.peopleQ=q;const node=$("friend-result");if(!node)return;q=q.trim();if(q.replace(/^@/,"").length<2){node.innerHTML="";return;}const seq=++searchSeq;node.innerHTML='<div class="muted" style="padding:10px 4px">Searching…</div>';
 let rows;try{rows=await api.rpc("search_profiles",{p_query:q});}catch(e){if(/search_profiles|schema cache|PGRST202|\(404\)/i.test(String(e.message))){const u=q.toLowerCase().replace(/^@/,"");rows=C.validName(u)?await api.rpc("lookup_profile",{p_username:u}):[];}else throw e;}
 if(seq!==searchSeq||!$("friend-result"))return;node.innerHTML=(rows||[]).length?'<div class="results">'+rows.map(personRow).join("")+'</div>':'<div class="notice" style="margin-top:10px">No one found for “'+esc(q)+'”.</div>';}
document.addEventListener("input",e=>{if(e.target.id!=="people-q")return;clearTimeout(searchTimer);const v=e.target.value;searchTimer=setTimeout(()=>peopleSearch(v).catch(err),300);});
function wireShutter(){const sh=app.querySelector(".shutter-big");if(!sh)return;let timer=null,held=false,pressed=false;
 const reset=()=>{clearTimeout(timer);timer=null;sh.classList.remove("down");};
 sh.addEventListener("pointerdown",e=>{if(sh.disabled||cameraCaptureBusy||!state.mediaStream||pressed)return;e.preventDefault();sh.setPointerCapture?.(e.pointerId);pressed=true;held=false;cameraHold=true;sh.classList.add("down");timer=setTimeout(()=>{if(!pressed)return;held=true;hap("long");state.recordMode="video";sh.classList.add("recording");const h=$("cam-hint");if(h)h.textContent="Recording… release to finish";capture().catch(e=>{sh.classList.remove("recording");if(h)h.textContent="Tap for photo · hold for video";err(e);});},320);});
 const up=()=>{if(!pressed)return;pressed=false;cameraHold=false;reset();if(held){held=false;sh.classList.remove("recording");if(state.recorder?.state==="recording")state.recorder.stop();const h=$("cam-hint");if(h)h.textContent="Tap for photo · hold for video";}else if(state.mediaStream&&!sh.disabled){hap("confirm");state.recordMode="photo";app.querySelector(".camera-preview")?.classList.add("flash");capture().catch(err);}};
 sh.addEventListener("pointerup",up);sh.addEventListener("pointercancel",()=>{pressed=false;cameraHold=false;reset();if(held&&state.recorder?.state==="recording")state.recorder.stop();held=false;sh.classList.remove("recording");});
 sh.addEventListener("click",e=>{if(e.detail===0&&!sh.disabled&&!pressed){state.recordMode="photo";capture().catch(err);}});
}
let lastTap={x:innerWidth/2,y:innerHeight/2};document.addEventListener("pointerdown",e=>{lastTap={x:e.clientX,y:e.clientY};},true);
let viewer=null;
function closeViewer(){if(!viewer)return;const v=viewer;viewer=null;syncNativeBack();clearTimeout(v.timer);v.el.querySelector("video")?.pause();const done=()=>{v.el.remove();v.onClose?.();};if(reduceMotion())done();else v.el.animate([{opacity:1},{opacity:0}],{duration:140,easing:"ease-in"}).onfinish=done;}
const SAVED_TAG="⚡ Saved from a Flick";
async function showViewer({path,kind,body,who,sub,ring,onOpen,onClose,reply,save,persistent=false}){
 closeViewer();const el=document.createElement("div");el.className="viewer";el.innerHTML='<div class="viewer-media"><div class="media-placeholder">Loading…</div></div>'+(body?'<div class="viewer-caption">'+esc(body)+'</div>':"")+'<div class="viewer-top"><span class="vring"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" class="vr-bg"/><circle cx="26" cy="26" r="24" class="vr-fg"/></svg>'+avatar(who,"s")+'</span><span class="grow"><b>'+esc(display(who))+'</b><small>'+sub+'</small></span>'+(save?'<button class="v-save" data-viewer="save" aria-label="Save in chat">'+icon("pin",true)+'<span>Save in chat</span></button>':"")+'<button class="iconbtn glassbtn" data-viewer="close" aria-label="Close">'+icon("x")+'</button></div>'+(reply?'<div class="viewer-react">'+["😂","😍","😮","😢","❤️"].map(e=>'<button data-viewer="react" data-emoji="'+e+'">'+e+'</button>').join("")+'</div><form class="viewer-reply"><input maxlength="1000" placeholder="Reply to '+esc(display(who))+'…"><button class="iconbtn primary round" data-viewer="flick" type="button" aria-label="Flick back">'+icon("camera")+'</button></form>':"")+'';
 document.body.appendChild(el);viewer={el,onClose};syncNativeBack();
 if(!reduceMotion())el.animate([{opacity:0,transform:"scale(.98)"},{opacity:1,transform:"none"}],{duration:160,easing:"ease-out"});
 const me=viewer;
 el.addEventListener("click",async e=>{const t=e.target.closest("[data-viewer]");if(!t){if(persistent&&e.target.closest("video")){const v=e.target.closest("video");if(v.paused)v.play().catch(()=>{});else v.pause();return;}if(!e.target.closest("form"))closeViewer();return;}const a=t.dataset.viewer;if(a==="close")closeViewer();else if(a==="react"){hap("tick");t.animate([{transform:"scale(1)"},{transform:"scale(1.25)"},{transform:"scale(1)"}],{duration:220});try{await reply?.(t.dataset.emoji);toast("Sent "+t.dataset.emoji);}catch(x){err(x);}}else if(a==="flick"){closeViewer();reply?.flick?.();}else if(a==="save"){if(!me.url||t.disabled)return;t.disabled=true;t.classList.add("busy");hap("tick");try{await save(me.url);t.classList.remove("busy");t.classList.add("done");t.querySelector("span").textContent="Saved";hap("confirm");}catch(x){t.disabled=false;t.classList.remove("busy");err(x);}}});
 el.querySelector(".viewer-reply")?.addEventListener("submit",async e=>{e.preventDefault();const i=e.target.querySelector("input"),v=i.value.trim();if(!v)return;i.value="";try{await reply(v);toast("Sent");closeViewer();}catch(x){err(x);}});
 const startRing=ms=>{if(persistent)return;const fg=el.querySelector(".vr-fg");if(fg&&!reduceMotion())fg.animate([{strokeDashoffset:0},{strokeDashoffset:151}],{duration:ms,easing:"linear",fill:"forwards"});me.timer=setTimeout(()=>{if(viewer===me&&!el.querySelector(".viewer-reply input:focus"))closeViewer();},ms);};
 try{const url=path?await api.mediaUrl(path):null;if(viewer!==me)return;const box=el.querySelector(".viewer-media");
  me.url=url;
  if(!url){box.innerHTML='<div class="viewer-textcard">'+esc(body||"")+'</div>';el.querySelector(".viewer-caption")?.remove();startRing(ring||6000);}
  else if(kind==="video"){const v=document.createElement("video");v.src=url;v.playsInline=true;v.autoplay=true;v.controls=false;box.replaceChildren(v);
  const ctl=document.createElement("div");ctl.className="relay-video-controls";ctl.innerHTML='<button type="button" data-video-control="play" aria-label="Pause video">Ⅱ</button><input type="range" min="0" max="1000" value="0" aria-label="Video position"><span class="video-time">0:00</span><button type="button" data-video-control="mute" aria-label="Mute video">'+icon("speaker")+'</button>';el.appendChild(ctl);
  const scrub=ctl.querySelector("input"),elapsed=ctl.querySelector(".video-time"),play=ctl.querySelector('[data-video-control="play"]'),mute=ctl.querySelector('[data-video-control="mute"]');
  ctl.addEventListener("click",e=>e.stopPropagation());ctl.addEventListener("pointerdown",e=>e.stopPropagation());
  play.onclick=()=>{if(v.paused)v.play().catch(()=>{});else v.pause();};
  mute.onclick=()=>{v.muted=!v.muted;mute.setAttribute("aria-label",v.muted?"Unmute video":"Mute video");mute.classList.toggle("muted-video",v.muted);};
  scrub.oninput=()=>{if(Number.isFinite(v.duration)&&v.duration>0)v.currentTime=Number(scrub.value)/1000*v.duration;};
  v.addEventListener("play",()=>{play.textContent="Ⅱ";play.setAttribute("aria-label","Pause video");});
  v.addEventListener("pause",()=>{play.textContent="▶";play.setAttribute("aria-label","Play video");});
  v.addEventListener("timeupdate",()=>{const t=Math.floor(v.currentTime);elapsed.textContent=Math.floor(t/60)+":"+String(t%60).padStart(2,"0");if(Number.isFinite(v.duration)&&v.duration>0)scrub.value=String(Math.round(v.currentTime/v.duration*1000));});
  v.onloadedmetadata=()=>{if(viewer===me){startRing(Math.min(60000,(v.duration||10)*1000));Promise.resolve(onOpen?.()).catch(err);}};v.onerror=()=>{if(viewer===me){toast("Could not load video. Try again.");closeViewer();}};v.play().catch(()=>{});return;}
  else{const i=document.createElement("img");i.alt="";i.onload=()=>{if(viewer===me){startRing(ring||10000);Promise.resolve(onOpen?.()).catch(err);}};i.onerror=()=>{if(viewer===me){toast("Could not load photo. Try again.");closeViewer();}};i.src=url;box.replaceChildren(i);return;}
  await onOpen?.();}catch(x){err(x);closeViewer();}
}
async function openFlick(id){const m=state.messages.find(x=>x.id===id);if(!m)throw new Error("That Flick is gone.");const c=state.chat;
 const reply=async text=>{await sendMessage(text,"text",null,m.conversation_id);};reply.flick=()=>{state.quickTarget=m.conversation_id;state.view="";state.tab="camera";render();};
 await showViewer({path:m.media_path,kind:m.kind,body:m.body,who:profile(m.sender_id),sub:esc(time(m.created_at))+" · View once",reply,
  onOpen:async()=>{await api.rpc("open_flick",{p_message:m.id});if(!openedBy(m.id,uid()))state.opens.push({message_id:m.id,user_id:uid(),opened_at:new Date().toISOString()});if(!state.messages.some(x=>x.conversation_id===m.conversation_id&&x.flick&&x.sender_id!==uid()&&!openedBy(x.id,uid())))state.unopened.delete(m.conversation_id);state.lastHomeKey="";},
  save:m.kind==="image"||m.kind==="video"?async url=>{const blob=await api.http("/storage/v1/object/authenticated/relay-media/"+C.storagePath(m.media_path),{binary:true});const type=blob.type||(m.kind==="video"?"video/mp4":"image/jpeg");const file=new File([blob],"flick."+(m.kind==="video"?"mp4":"jpg"),{type});const media=await api.upload(file,"chat/"+m.conversation_id+"/"+uid());await sendMessage(SAVED_TAG,media.kind,media.path,m.conversation_id);}:null,
  onClose:()=>{if(state.chat?.id===c?.id&&state.view==="chat")loadChat(true).catch(()=>{});void loadHome(true).catch(()=>{});}});}
async function viewMoment(id){const p=state.posts.find(x=>x.id===id);if(!p)throw new Error("This Story expired.");const mine=p.author_id===uid();
 const reply=mine?null:async text=>{const cid=await api.rpc("create_chat",{p_users:[p.author_id],p_name:""});await sendMessage(text,"text",null,cid);};
 if(reply)reply.flick=async()=>{const cid=await api.rpc("create_chat",{p_users:[p.author_id],p_name:""});await loadHome();state.quickTarget=cid;state.view="";state.tab="camera";render();};
 await showViewer({path:p.media_path,kind:p.media_kind,body:p.body,who:profile(p.author_id),sub:esc(time(p.created_at))+" · Story",ring:6000,reply,
  onOpen:()=>{markLocalSeen(p.id);if(!mine)api.rpc("view_post",{p_post:p.id}).catch(()=>{});},
  onClose:()=>{if(state.tab==="moments"&&!state.view){const next=newMomentList().find(x=>x.id!==p.id);render();if(next&&!mine)setTimeout(()=>viewMoment(next.id).catch(err),120);}}});}
async function handleNativeCall(){
 let p;try{p=JSON.parse(window.RelayNative?.takePendingCall?.()||"null");}catch{p=null;}
 if(!p?.id||!uid())return;
 if(callsController.active){if(callsController.active.id===p.id){expandCall();}return;}
 await loadHome(true);
 const c=state.calls.find(x=>x.id===p.id);
 if(!c){toast("That call has ended.");render();return;}
 if(p.action==="accept"){hideSheet();try{await callsController.join(c.id,c.conversation_id,c.mode,true);}catch(e){err(e);}return;}
 render();incomingCallSheet(c);
}
window.RelayIncoming=()=>{void handleNativeCall();};
window.RelayHangup=()=>{if(callsController.active)void callsController.leave();};
function openPicker(mode){state.pickMode=mode==="clip"?"post":mode;const el=$("picker");el.accept=mode==="clip"?"video/*":"image/*,video/*,audio/*";el.value="";el.click();}
$("picker").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{if(state.pickMode==="chat")await sendFile(f);else if(state.pickMode==="profile"){await addProfilePhoto(f);}else if(state.pickMode==="post"){state.attachment=f;const p=$("post-attach-preview");if(p)p.innerHTML=attachmentHtml(f);}else showShare(f);}catch(x){err(x);}});
function reportSheet(kind,id){sheet("Report "+kind,'<form id="report-form"><input type="hidden" name="kind" value="'+esc(kind)+'"><input type="hidden" name="id" value="'+esc(id)+'"><p class="report-text">Describe the issue without sharing unnecessary personal information. Reports go to the Relay project’s moderation queue.</p><label class="field"><textarea name="reason" maxlength="1000" required minlength="3" placeholder="What happened?"></textarea></label><button class="btn full" type="submit" style="margin-top:14px">Submit report</button></form>',"report");}
function friendOptions(id){const p=profile(id);if(!p)return;const f=state.friendships.find(x=>x.requester===id||x.recipient===id);sheet(display(p),'<div class="row">'+avatar(p,"l")+'<div class="grow"><b>'+esc(display(p))+'</b><div class="muted">@'+esc(p.username)+'</div></div></div>'+ (state.isOwner&&id!==uid()&&!isOwnerUser(id)?'<button class="settings-row mod-role-action" data-action="mod-toggle-role" data-id="'+esc(id+"|"+(isModUser(id)?"off":"on"))+'">'+icon("shield")+' <span class="grow">'+(isModUser(id)?"Remove moderator":"Make moderator")+'</span></button>':"")+(state.isMod&&id!==uid()&&!isModUser(id)?'<button class="settings-row danger-row" data-action="mod-ban" data-id="'+esc(id)+'">'+icon("shield")+' Ban (moderator)</button>':"")+(f?.status==="accepted"?'<button class="btn full" data-action="direct-friend" data-id="'+id+'" style="margin-top:16px">Message</button>':"")+((state.isOwner||isBobAccount())&&f?.status==="accepted"&&!isBobUser(p)?'<button class="settings-row" data-action="bob-ai-call" data-id="'+id+'">'+icon("phone")+'<span class="grow">Bob AI call 👻</span></button>':"")+'<button class="settings-row" data-action="report-user" data-id="'+id+'">'+icon("flag")+'<span class="grow">Report account</span></button><button class="settings-row" data-action="block-user" data-id="'+id+'">'+icon("block")+'<span class="grow">Block account</span></button>'+(f?'<button class="settings-row" data-action="remove-friend" data-id="'+f.id+'">'+icon("x")+'<span class="grow">Remove friend</span></button>':""),"friend-profile");}
async function refreshAndRender(){await loadHome(true);render();}
document.addEventListener("change",e=>{if(e.target.matches("[data-share]")){if(e.target.checked)state.shareTargets.add(e.target.dataset.share);else state.shareTargets.delete(e.target.dataset.share);}if(e.target.id==="share-moment")state.shareMoment=e.target.checked;if(e.target.matches("[data-share],#share-moment"))hap("tick");if(state.view==="share"&&(e.target.matches("[data-share]")||e.target.id==="share-moment")){const sc=app.querySelector(".share-sheet")?.scrollTop||0;render();const sh=app.querySelector(".share-sheet");if(sh)sh.scrollTop=sc;}});
document.addEventListener("submit",e=>{
 const form=e.target;if(!["auth-form","friend-search","new-chat-form","message-form","post-form","comment-form","edit-profile-form","report-form","search-chat-form","nick-form","add-members-form","mod-ban-form","mod-find-form","claim-form","username-form","delete-account-form","rename-group-form","gemma-form","bob-form"].includes(form.id))return;
 e.preventDefault();const data=new FormData(form);if(form.id==="bob-form"){const q=String(data.get("question")||"").trim();if(bobEnabled&&q){bobRows.push({mine:true,text:q});bobMessage();render();$("bob-input")?.focus();}return;}const submit=form.querySelector('[type="submit"]');if(form.id==="message-form"){const text=String(data.get("message")||"").trim();if(text&&!legacyHistory){hap("tap");stopTyping();queueText(text);}return;}busy(submit,async()=>{
  if(form.id==="auth-form"){
   const username=String(data.get("username")).toLowerCase().trim(),password=String(data.get("password"));
   if(!C.validName(username))throw new Error("Username: 3–24 letters, numbers or underscores.");
   if(state.authMode==="register"){await api.register({username,password,display_name:String(data.get("display_name")).trim(),age_confirmed:data.get("age")!==null});}
   else await api.login(username,password);
   try{await loadHome(true);if(!state.view)render();poll();void handleNativeCall();void handleNativeChat();}catch(e){if(!state.me){if(!api.session)api.clear();else{startupShell(e.message);return;}}else poll();throw e;}
  }
  else if(form.id==="gemma-form"){const q=String(data.get("question")||"").trim();if(!q||gemmaRequest||gemmaState.busy)return;const id=crypto.randomUUID();if(!window.RelayNative?.askGemma?.(id,q))throw new Error("Gemma is not ready. Try again.");gemmaRequest=id;gemmaRows.push({mine:true,text:q});gemmaRecent=true;gemmaState=getGemmaStatus();render();}
  else if(form.id==="friend-search"){await peopleSearch(String(data.get("username")),true);}
  else if(form.id==="new-chat-form"){const ids=data.getAll("friend");if(!ids.length)throw new Error("Choose at least one friend.");const id=await api.rpc("create_chat",{p_users:ids,p_name:String(data.get("name"))});hideSheet();await loadHome();await openChat(id);}
  else if(form.id==="mod-ban-form"){const id=String(data.get("uid"));await api.rpc("mod_ban",{p_user:id,p_reason:String(data.get("reason")||"").trim()});hideSheet();hap("confirm");toast("Banned");state.modData=null;if(state.view==="settings")await loadModData();}
  else if(form.id==="mod-find-form"){state.modQuery=String(data.get("q")||"").trim();const found=await api.rpc("mod_find",{p_query:state.modQuery});state.modData={...(state.modData||{}),found:found||[]};render();}
  else if(form.id==="add-members-form"){const ids=data.getAll("friend"),cid=String(data.get("cid"));if(!ids.length)throw new Error("Pick at least one friend.");try{await api.rpc("add_group_members",{p_conversation:cid,p_users:ids});}catch(e){if(/add_group_members|could not find the function|PGRST202/i.test(e.message))throw new Error("Adding people to an existing group isn’t switched on yet. For now, start a new group with everyone.");throw e;}hideSheet();await loadHome(true);if(state.chat?.id===cid){state.chat=state.conversations.find(x=>x.id===cid)||state.chat;}hap("confirm");toast(ids.length===1?"Added to the group":"Added "+ids.length+" people");if(state.view==="chat")refreshChatHead();}
  else if(form.id==="claim-form"){const username=String(data.get("username")).toLowerCase().trim();if(!C.validName(username))throw new Error("Username: 3–24 letters, numbers or underscores.");await api.account({action:"claim",username,display_name:String(data.get("display_name")).trim(),age_confirmed:data.get("age")!==null});await api.refresh();await afterSignIn();}
  else if(form.id==="username-form"){const username=String(data.get("username")).toLowerCase().trim();if(!C.validName(username))throw new Error("Username: 3–24 letters, numbers or underscores.");await api.account({action:"rename",username});await api.refresh().catch(()=>{});state.me={...state.me,username};hideSheet();hap("confirm");toast("You’re now @"+username);render();}
  else if(form.id==="delete-account-form"){if(String(data.get("confirm")).toLowerCase().trim()!==state.me.username)throw new Error("Type your username exactly to confirm.");await api.account({action:"delete",confirm:state.me.username});hideSheet();if(callsController.active)await callsController.leave();await removeWebPush().catch(()=>{});api.clear();stopSession();try{localStorage.removeItem("relay-prefs");}catch{}state.authStage="welcome";authScreen();toast("Your account was deleted.");}
  else if(form.id==="nick-form"){const cid=String(data.get("cid"));setChatPref(cid,"nick",String(data.get("nick")||"").trim());hap("confirm");hideSheet();refreshChatHead();if(!state.view)render();toast("Nickname saved");}
  else if(form.id==="rename-group-form"){const c=state.chat;await api.rpc("rename_relay_group",{p_conversation:c.id,p_name:String(data.get("name")).trim()});await loadHome(true);state.chat=state.conversations.find(x=>x.id===c.id)||c;hideSheet();refreshChatHead();}
  else if(form.id==="post-form"){await postMedia(String(data.get("body")),String(data.get("kind")),state.attachment);clearAttachment();hideSheet();state.view="";state.tab=String(data.get("kind"))==="clip"?"clips":"moments";await refreshAndRender();}
  else if(form.id==="comment-form"){await api.insert("comments",{post_id:state.activePost.id,author_id:uid(),body:String(data.get("body")).trim()});await openPost(state.activePost.id,state.clipCommentsOnly);}
  else if(form.id==="edit-profile-form"){const bio=String(data.get("bio")||"").trim();try{await api.patch("profiles",{id:"eq."+uid()},{display_name:String(data.get("display_name")).trim(),bio});}catch(e){if(!/bio/i.test(String(e.message)))throw e;await api.patch("profiles",{id:"eq."+uid()},{display_name:String(data.get("display_name")).trim()});toast("Bios need the latest database update (migration 0008).");}hideSheet();await refreshAndRender();}
  else if(form.id==="report-form"){await api.insert("reports",{reporter:uid(),target_kind:String(data.get("kind")),target_id:String(data.get("id")),reason:String(data.get("reason")).trim()});hideSheet();toast("Report submitted.");}
  else if(form.id==="search-chat-form"){const q=String(data.get("q")).toLowerCase();const items=allowedChats().filter(c=>titleFor(c).toLowerCase().includes(q));$("chat-search-results").innerHTML=items.map(chatRow).join("")||'<div class="muted">No match.</div>';}
 });
});
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-action]");if(!b)return;const a=b.dataset.action,id=b.dataset.id;
 if(a==="select-mention"){selectMention(id);return;}
 if(a==="call-focus"){if(Date.now()>=callSuppressClick)focusCallTile(id);return;}
 if(a==="gif-picker"){gifSheet();return;}if(a==="chat-extras"){if(state.chat)sheet("Games & more",chatExtras(state.chat),"extras");return;}
 if(a==="song-play"){const p=id===uid()?state.me:state.person;if(p?.song_path)void playSong(p.song_path,id);return;}
 if(a==="song-pick"||a==="song-change"){const inp=document.createElement("input");inp.type="file";inp.accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/webm,.mp3,.m4a";inp.onchange=async()=>{const f=inp.files?.[0];if(!f)return;if(f.size>12*1024*1024){toast("Pick a song under 12 MB.");return;}try{toast("Uploading song…");const media=await api.upload(f,"post/"+uid());if(media.kind!=="audio")throw Error("That isn’t an audio file.");const title=f.name.replace(/\.[^.]+$/,"").slice(0,80);await api.patch("profiles",{id:"eq."+uid()},{song_path:media.path,song_title:title});state.me.song_path=media.path;state.me.song_title=title;render();toast("Profile song set 🎵");}catch(e){err(e);}};inp.click();return;}
 if(a==="song-remove"){void api.patch("profiles",{id:"eq."+uid()},{song_path:null,song_title:""}).then(()=>{state.me.song_path=null;state.me.song_title="";stopSong();render();}).catch(err);return;}
 if(a==="game-ttt"){const c=state.chat;if(!c)return;const other=c.kind==="direct"?state.members.find(m=>m.conversation_id===c.id&&m.user_id!==uid())?.user_id||"":"";void sendSpecial("⟦ttt|.........|X|"+uid()+"|"+other+"⟧").catch(err);return;}
 if(a==="ttt-move"){const [mid,i]=id.split("|"),m=state.messages.find(x=>x.id===mid);if(!m)return;const p=String(m.body).slice(1,-1).split("|"),b=[...(p[1]||".........")],turn=p[2]==="O"?"O":"X";let xId=p[3],oId=p[4]||"";if(turn==="O"&&!oId)oId=uid();if(b[+i]!==".")return;b[+i]=turn;void sendSpecial("⟦ttt|"+b.join("")+"|"+(turn==="X"?"O":"X")+"|"+xId+"|"+oId+"⟧").catch(err);return;}
 if(a==="game-8ball"){const q=prompt("Ask the magic 8-ball:");if(q&&q.trim())void sendSpecial("⟦8ball|"+q.trim().replace(/[|⟦⟧]/g,"").slice(0,120)+"⟧").catch(err);return;}
 if(a==="game-wyr"){void sendSpecial("⟦wyr|"+Math.floor(Math.random()*WYR.length)+"⟧").catch(err);return;}
 if(a==="wyr-pick"){const [i,ab]=id.split("|");void sendSpecial("⟦wyrpick|"+(+i)+"|"+(ab==="B"?"B":"A")+"⟧").catch(err);return;}
 if(a==="toggle-disappear"){const c=state.chat;if(!c)return;void sendSpecial("⟦disappear|"+(disappearOn(c.id)?"off":"on")+"⟧").catch(err);return;}
 if(a==="send-location"){if(!navigator.geolocation){toast("Location isn’t available here.");return;}toast("Getting your location…");const cid=state.chat?.id;navigator.geolocation.getCurrentPosition(pos=>{if(!cid)return;hideSheet();void sendMessage("⟦loc|"+pos.coords.latitude.toFixed(5)+"|"+pos.coords.longitude.toFixed(5)+"⟧","text",null,cid,false).catch(err);},()=>toast("Location permission is off for Relay."),{enableHighAccuracy:true,timeout:15000});return;}if(a==="call-react-menu"){const r=$("call-react-row");if(r)r.hidden=!r.hidden;return;}if(a==="call-react"){callsController.sendReact(id);hap("tick");return;}if(a==="call-minimize"){minimizeCall();return;}if(a==="call-expand"){expandCall();return;}
 if(a==="call-filters"){callFilterSheet();return;}if(a==="call-set-filter"){busy(b,async()=>{await callsController.setFilter(id);hideSheet();updateCallControls();});return;}
 if(callsController.active&&["quick-camera","flick-friend","start-voice","start-video","person-call","join-call"].includes(a)){if(["start-voice","start-video","person-call","join-call"].includes(a)){expandCall();}else toast("Camera is in use by the active call.");return;}
 if(["open-chat","open-flick","view-moment","quick-camera","new-chat","filter","moment-filter","start-voice","start-video","join-call","toggle-ringer","friend-profile","chat-search"].includes(a))hap(a==="open-flick"||a==="view-moment"?"tap":"tick");
 if(a==="send-share"||a==="accept-friend"||a==="request-friend")hap("confirm");if(a==="leave-call"||a==="decline-call")hap("long");
 if(a==="retry-home"){void loadHome(true).then(render).catch(e=>toast(e.message));return;}if(a==="retry-startup"){void boot();return;}if(a==="startup-signout"){api.clear();stopSession();authScreen();return;}if(a==="retry-message"){const m=pendingTextRows.get(id);if(m?.localStatus==="failed")void deliverQueuedText(m);return;}
 if(a==="bob-lucas"){bobStore("lucas",bobLucasOn()?"0":"1");toast(bobLucasOn()?"Lucas texts on":"Lucas texts off");render();return;}if(a==="bob-crush"){bobStore("crush",bobCrushOn()?"0":"1");toast(bobCrushOn()?"Crush texts on":"Crush texts off");render();return;}if(a==="bob-calls"){bobStore("calls",bobCallsOn()?"0":"1");toast(bobCallsOn()?"Bob calls on":"Bob calls off");render();return;}if(a==="bob-ai-call"){const p=profile(id);if(isBobAccount()){const c=directChatWith(id);if(c){toast("Bob is calling "+display(p)+"…");void bobCall(c.id,id);}return;}const bob=[...state.profiles.values()].find(isBobUser),bc=bob&&directChatWith(bob.id);if(!bc){toast("Add @bob as a friend first.");return;}void sendMessage("!bobcall @"+p.username,"text",null,bc.id,false).then(()=>toast("Bob will call "+display(p)+" in a moment")).catch(err);return;}if(a==="bob-words"){bobStore("words",bobWordsOn()?"0":"1");toast(bobWordsOn()?"Random words on":"Random words off");render();return;}if(a==="bob-auto"){bobStore("auto",bobAuto()?"0":"1");toast(bobAuto()?"Bob autopilot on":"Bob autopilot off");if(bobAuto())void bobAgentTick();render();return;}if(a==="bob-info"){sheet("Bob",'<p style="line-height:1.5">bob may be weird. if so remove him</p>',"bobinfo");return;}if(a==="bob-restore"){try{localStorage.removeItem("relay-bob-blocked-"+uid());}catch{}state.view="bob";bobUnread=false;render();return;}if(a==="bob-open"){stopTyping();hideSheet();state.view="bob";bobUnread=false;render();return;}if(a==="bob-on"){bobEnabled=true;bobMessage();bobSchedule();render();return;}if(a==="bob-off"){resetBob();try{localStorage.setItem("relay-bob-blocked-"+uid(),"1");}catch{}hideSheet();state.view="";render();toast("Bob blocked. You can restore him in Settings.");return;}
 if(a==="gemma-open"){openGemma();return;}
 if(a==="gemma-hide"){gemmaRecent=false;hideSheet();if(state.view==="gemma")state.view="";render();return;}
 if(a==="gemma-terms"||a==="gemma-policy"){window.RelayNative?.openGemmaTerms?.(a==="gemma-policy");return;}
 if(a==="gemma-install"){if(!$("gemma-confirm")?.checked){toast("Review and accept the model terms first.");return;}if(!window.RelayNative?.installGemma?.(true)){toast("Gemma could not start installing.");return;}syncGemma();return;}
 if(a==="gemma-options"){sheet("Gemma",'<p class="muted">Gemma is a local AI tool, not a normal Relay friend. Its chat is held in this app session only.</p><button class="settings-row" data-action="gemma-hide">'+icon("x")+' Remove from recent chats</button><button class="settings-row" data-action="gemma-clear">'+icon("trash")+' Clear this AI conversation</button>'+(window.RelayNative?.gemmaStatus?'<button class="settings-row" data-action="gemma-remove">'+icon("download")+' Remove downloaded model</button>':""),"gemma-options");return;}
 if(a==="gemma-clear"){gemmaRows=[];gemmaRequest=null;window.RelayNative?.clearGemmaResult?.();hideSheet();render();return;}
 if(a==="gemma-remove"){if(!confirm("Remove the local 555 MB Gemma model?"))return;if(!window.RelayNative?.removeGemma?.()){toast("Wait for Gemma to finish first.");return;}gemmaRows=[];gemmaRequest=null;hideSheet();syncGemma();return;}
 if(a==="tab"){selectTab(id);return;}if(a==="tab-friends"){selectTab("friends");return;}if(a==="focus-friend"){document.querySelector("#friend-search input")?.focus();return;}
 if(a==="clip-like"){void changeClipLike(id);return;}if(a==="clip-comments"){void openPost(id,true).catch(err);return;}if(a==="clip-share"){clipShareSheet(id);return;}if(a==="send-clip-reference"){busy(b,shareClipReferences);return;}if(a==="open-shared-clip"){busy(b,()=>openSharedClip(id));return;}if(a==="mod-lounge"){modLounge();return;}
 if(a==="mod-theme"){if(!currentModPair()||!MOD_THEMES.some(t=>t[0]===id))return;setChatPref(state.chat.id,"modTheme",id);const root=app.querySelector(".mod-duo");if(root){for(const theme of MOD_THEMES)root.classList.remove("theme-"+theme[0]);root.classList.add("theme-"+id);const label=root.querySelector(".mod-lounge-bar span");if(label)label.textContent=MOD_THEMES.find(t=>t[0]===id)[1];}modLounge();return;}
 if(a==="mod-celebrate"){if(!currentModPair()||legacyHistory)return;const body=celebrationBody(id);if(!body)return;hideSheet();const draft=$("message-input")?.value||"",reply=replyDraft;replyDraft=null;queueText(body);replyDraft=reply;if($("reply-draft"))$("reply-draft").innerHTML=replyBar();if($("message-input"))$("message-input").value=draft;playModEffect(id);return;}
 if(a==="mod-replay"){playModEffect(id);return;}
 if(a==="owner-call-menu"){ownerCallMenu();return;}if(a==="mod-kick-call"){if(!(state.isMod||state.isOwner))return;if(!confirm("Remove "+display(profile(id))+" from this call?"))return;busy(b,async()=>{await callsController.kickPeer(id);ownerCallMenu();toast("Removed from call");});return;}if(a==="owner-mute-peer"){if(!state.isOwner)return;busy(b,async()=>{await callsController.setOwnerMute(id,!callsController.ownerMutes.has(id));ownerCallMenu();});return;}if(a==="call-pip"){hideSheet();void systemCallPiP();return;}if(a==="call-enable-audio"){resumeCallAudio();void callsController.resumeMedia(true).then(()=>resumeCallAudio(true));hideSheet();return;}if(a==="call-menu"){sheet("Call options",((/iPhone|iPad|iPod/i.test(navigator.userAgent)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)&&!window.RelayNative?'<p class="muted">You can minimize this call and keep chatting in Relay. iOS may pause audio when you switch to another app. Return to Relay and use Enable audio if needed.</p>':"")+'<button class="settings-row" data-action="call-minimize">↙ Minimize call</button><button class="settings-row" data-action="call-reconnect">'+icon("flip")+' Reconnect media</button><button class="settings-row" data-action="call-enable-audio">'+icon("speaker")+' Enable audio</button><button class="settings-row" data-action="call-share">'+(callsController.shareTrack?"Stop sharing":"Share screen")+'</button><button class="settings-row" data-action="call-pip">Picture in picture</button>'+((state.isMod||state.isOwner)?'<button class="settings-row" data-action="owner-call-menu">'+icon("shield")+' Moderate call</button>':""),"call-menu");return;}if(a==="close-modal"){if(state.modal==="new-post")clearAttachment();hideSheet();return;}if(a==="back"){back();return;}if(a==="auth-mode"){state.authMode=state.authMode==="login"?"register":"login";authScreen();return;}if(a==="auth-go"){hap("tick");state.authMode=id;state.authStage="form";authScreen();return;}if(a==="auth-back"){state.authStage="welcome";authScreen();return;}
 if(a==="pin-group"){const c=allowedChats().find(x=>x.id===id&&x.kind==="group");if(c){toggleGroupPin(c);hideSheet();toast(pinnedGroup()===c.id?"Group pinned":"Group unpinned");}return;}
 if(a==="person-call"){busy(b,async()=>{await openChat(id);await callsController.start(id,"voice");});return;}if(a==="view-chat-video"){const m=state.messages.find(x=>x.id===id&&x.kind==="video"&&!x.flick);if(m&&m.conversation_id===state.chat?.id)void showViewer({path:m.media_path,kind:"video",who:profile(m.sender_id),sub:esc(time(m.created_at))+" · Video",persistent:true});return;}if(a==="view-saved"){const m=(state.person?.saved||[]).find(x=>x.id===id);if(m)showViewer({path:m.media_path,kind:m.kind,who:profile(m.sender_id),sub:esc(time(m.created_at))+" · Saved in chat",ring:60000});return;}if(a==="mod-tab"){state.modTab=id;render();return;}
 if(a==="mod-toggle-role"){if(!state.isOwner)return;const [target,change]=String(id).split("|");const on=change==="on",u=(state.modData?.found||[]).find(x=>x.id===target)||profile(target);if(!C.validUUID(target)||target===uid())return;if(!confirm(on?"Make @"+(u?.username||"this user")+" a moderator? They can review reports, remove reported content, and ban accounts. Only you can appoint moderators.":"Remove this moderator’s permissions?"))return;busy(b,async()=>{await api.rpc("mod_set_moderator",{p_user:target,p_on:on});if(on)state.mods.add(target);else state.mods.delete(target);if(u)u.moderator=on;if(state.modal)hideSheet();modsAt=0;toast(on?"Moderator added":"Moderator removed");render();});return;}
 if(a==="mod-ban"){const u=profile(id)||(state.modData?.found||[]).find(x=>x.id===id)||{id};sheet("Ban "+(u.username?"@"+u.username:"this user"),'<form id="mod-ban-form"><input type="hidden" name="uid" value="'+esc(id)+'"><div class="error" role="alert"></div><p class="muted" style="margin-top:0">They’re signed out everywhere, can’t log back in, and are removed from group chats. You can unban them later from Mod tools.</p><label class="field"><input name="reason" maxlength="500" placeholder="Reason (only mods see this)"></label><button class="btn big danger" type="submit">Ban</button></form>',"mod-ban");return;}
 if(a==="mod-unban"){busy(b,async()=>{await api.rpc("mod_unban",{p_user:id});toast("Unbanned");state.modData=null;await loadModData();});return;}
 if(a==="mod-dismiss"){busy(b,async()=>{await api.rpc("mod_dismiss_report",{p_report:id});state.modData.reports=state.modData.reports.filter(r=>r.id!==id);render();});return;}
 if(a==="mod-remove"){const [k,tid,rid]=String(id).split("|");if(!confirm("Remove this "+k+" for everyone? This can’t be undone."))return;busy(b,async()=>{await api.rpc("mod_remove_content",{p_kind:k,p_id:tid});await api.rpc("mod_dismiss_report",{p_report:rid}).catch(()=>{});toast("Removed");state.modData=null;await loadModData();});return;}
 
if(a==="update-browser"){try{window.RelayNative.openReleasePage();}catch{}return;}if(a==="add-members"){addMembersSheet(id||state.chat?.id);return;}if(a==="google-auth"){void startGoogle();return;}if(a==="claim-cancel"){api.clear();state.authStage="welcome";authScreen();return;}if(a==="change-username"){accountSheet("username");return;}if(a==="delete-account"){accountSheet("delete");return;}if(a==="set-launch"){setPref("launch",id);hideSheet();hap("confirm");toast("Relay will open on "+(LAUNCH_TABS.find(t=>t[0]===id)||["","Chats","Chats"])[2]);render();return;}if(a==="chat-style"){chatStyleSheet(id||"");return;}if(a==="set-wall"){const [cid,k]=String(id).split("|");if(cid){busy(b,()=>setSharedWall(cid,k||"default"));return;}setPref("chatBg",k||"none");hap("tick");refreshWall();if(state.view==="settings")render();else chatStyleSheet("");return;}if(a==="share-local-wall"){busy(b,()=>setSharedWall(id,"img",localPhotoBlob(id)));return;}if(a==="pick-wall"){pickWall(id||"");return;}if(a==="set-emoji"){const [cid,em]=String(id).split("|");setChatPref(cid,"emoji",em);hap("tick");chatStyleSheet(cid);refreshChatHead();return;}if(a==="toggle-pin"){const on=!chatPref(id).pinned;setChatPref(id,"pinned",on?1:"");hap("tick");chatStyleSheet(id);toast(on?"Pinned to the top":"Unpinned");return;}if(a==="pref-toggle"){setPref(id,!prefs[id]);hap("tick");if(id==="rearFirst")state.facing=prefs.rearFirst?"environment":"user";render();return;}if(a==="pref-choose"){prefChooseSheet(id);return;}if(a==="pref-set"){const [k,v]=String(id).split("|");setPref(k,v);hap("tick");hideSheet();render();return;}if(a==="toggle-typing-notifications"){try{window.RelayNative.setTypingNotifications(!window.RelayNative.typingNotificationsEnabled());}catch{}hap("tick");render();return;}if(a==="moment-viewers"){viewersSheet();return;}if(a==="avatar-pet"){hideSheet();state.avatarReturn=state.view==="settings"?"settings":"";state.avatarSection="pet";state.avatarDraft=C.normalizeAvatar(state.me.avatar);state.view="avatar";render();return;}if(a==="filter"){state.filter=id;render();return;}if(a==="hide-tip"){try{localStorage.setItem("relay-spark-tip","1");}catch{}render();return;}if(a==="open-flick"){openFlick(id).catch(err);return;}if(a==="view-moment"){viewMoment(id).catch(err);return;}if(a==="moment-filter"){state.momentFilter=id;render();return;}if(a==="avatar-choice"){const k=b.dataset.key;if(Object.hasOwn(state.avatarDraft,k)){state.avatarDraft=C.normalizeAvatar({...state.avatarDraft,[k]:id});hap("tick");renderStudio();}return;}
 if(a==="avatar-section"){state.avatarSection=id;const sc=0;render();return;}if(a==="avatar-toggle"){const k=b.dataset.key;state.avatarDraft={...state.avatarDraft,[k]:!state.avatarDraft[k]};hap("tick");renderStudio();return;}if(a==="avatar-random"){const O=C.AV_OPTIONS,r=a=>a[Math.floor(Math.random()*a.length)];state.avatarDraft=C.normalizeAvatar({skin:r(palettes.skin),hair:r(palettes.hair),eyeColor:r(palettes.eyeColor),shirt:r(palettes.shirt),background:r(palettes.background),hatColor:r(palettes.hatColor),faceShape:r(O.faceShape),hairStyle:r(O.hairStyle),eyes:r(O.eyes),brows:r(O.brows),mouth:r(O.mouth),facialHair:Math.random()<.7?"none":r(O.facialHair),glasses:Math.random()<.6?"none":r(O.glasses),hat:Math.random()<.6?"none":r(O.hat),earrings:Math.random()<.6?"none":r(O.earrings),outfit:r(O.outfit),freckles:Math.random()<.25,blush:Math.random()<.35});hap("tick");renderStudio();return;}
 if(a==="avatar-editor"){hideSheet();state.avatarReturn=state.view==="settings"?"settings":"";state.avatarSection="face";state.avatarDraft=C.normalizeAvatar(state.me.avatar);state.view="avatar";render();return;}
 if(a==="new-clip"){createClipSheet();return;}if(a==="my-clips"){myClipsSheet();return;}if(a==="clip-attach"){openPicker("clip");return;}if(a==="clip-play"){const card=b.closest(".clip-card"),v=card?.querySelector("video");if(v){if(v.paused){void activateClip(card);}else v.pause();}return;}if(a==="clip-mute"){if(callsController.active){toast("Clip sound is unavailable while on a call.");return;}clipMuted=!clipMuted;for(const v of app.querySelectorAll(".clip-media video"))v.muted=clipMuted;toast(clipMuted?"Clips muted":"Clips sound on");return;}if(a==="new-chat"){newChatSheet();return;}if(a==="new-post"||a==="create-moment"){createPostSheet(a==="create-moment");return;}
 if(a==="chat-search"){sheet("Search chats",'<form id="search-chat-form"><div class="row"><label class="field grow"><input name="q" placeholder="Search chats"></label><button class="btn" type="submit">Find</button></div></form><div id="chat-search-results"></div>',"search-chat");return;}
 if(a==="call-log"){sheet("Active calls",state.calls.map(c=>'<div class="user-row">'+icon("phone")+'<div class="grow"><b>'+esc(titleFor(state.conversations.find(x=>x.id===c.conversation_id)))+'</b><div class="muted">'+esc(c.mode)+' call</div></div><button class="btn inline" data-action="join-call" data-id="'+c.id+'">Join</button></div>').join("")||'<div class="empty">No active calls.</div>',"calls");return;}
 if(a==="friend-profile"){openPerson(id).catch(err);return;}if(a==="friend-options"){friendOptions(id);return;}if(a==="check-update"){state.manualUpdateCheck=true;toast("Checking for updates…");window.RelayNative?.checkUpdate?.();return;}if(a==="install-update"){if(window.RelayNative?.canInstallUpdates?.()===false){state.updateStage="permission";render();return;}hap("confirm");state.updatePct=0;state.updateStage="downloading";render();window.RelayNative?.installUpdate?.();return;}if(a==="open-update"){openUpdate();return;}if(a==="allow-installs"){hap("tick");window.RelayNative?.allowUpdateInstalls?.();return;}if(a==="add-photo"){openPicker("profile");return;}if(a==="view-photo"){viewPhoto(id);return;}if(a==="my-photo"){myPhotoSheet(id);return;}
 if(a==="ios-notify-opt-in"||a==="ios-notify-skip"){finishIOSNotificationPrompt(a==="ios-notify-opt-in");return;}if(a==="toggle-chat-notifications"){void toggleChatNotifications();return;}if(a==="settings"){state.view="settings";state.settingsPage="";render();return;}if(a==="settings-page"){hap("tick");state.settingsPage=id;render();window.scrollTo(0,0);return;}
 if(a==="edit-profile"){sheet("Edit profile",'<form id="edit-profile-form"><div class="fieldlabel">Name</div><label class="field"><input name="display_name" required maxlength="40" value="'+esc(state.me.display_name)+'"></label><div class="fieldlabel">Bio</div><label class="field"><textarea name="bio" maxlength="150" rows="3" placeholder="Say something about you">'+esc(state.me.bio||"")+'</textarea></label><button class="btn full" style="margin-top:15px">Save</button></form>',"edit-profile");return;}
 if(a==="blocked"){sheet("Blocked accounts",state.blocks.map(x=>'<div class="user-row"><div class="grow"><b>@'+esc(x.blocked_username)+'</b></div><button class="btn secondary inline" data-action="unblock" data-id="'+x.blocked+'">Unblock</button></div>').join("")||'<div class="muted">No blocked accounts.</div>',"blocks");return;}
 if(a==="kick-member"){const c=state.chat;if(c?.kind!=="group"||c.owner!==uid()||id===uid()||!C.validUUID(id))return;if(!confirm("Remove "+display(profile(id))+" from this group?"))return;busy(b,async()=>{await api.rpc("kick_group_member",{p_conversation:c.id,p_user:id});await loadHome(true);hideSheet();render();toast("Member removed");});return;}
 if(a==="rename-group"){const c=state.chat;if(c?.kind!=="group"||c.owner!==uid())return;sheet("Rename group",'<form id="rename-group-form"><label class="field"><input name="name" maxlength="64" value="'+esc(c.name)+'" required></label><button class="btn full" type="submit">Save name</button></form>');return;}
 if(a==="chat-options"){const c=state.chat,other=state.members.find(m=>m.conversation_id===c.id&&m.user_id!==uid());sheet(titleFor(c),chatExtras(c)+(c.kind==="group"?((c.owner===uid()?'<button class="settings-row" data-action="rename-group">'+icon("edit")+' Rename group</button>':"")+'<button class="settings-row" data-action="add-members" data-id="'+c.id+'">'+icon("personplus")+' Add members</button><p class="muted">Group members · '+state.members.filter(m=>m.conversation_id===c.id&&m.status==="accepted").length+'/8</p>')+state.members.filter(m=>m.conversation_id===c.id).map(m=>'<div class="user-row">'+avatar(profile(m.user_id))+'<span class="grow">'+esc(display(profile(m.user_id)))+'</span><span class="muted">'+esc(m.user_id===c.owner?"Owner":m.status==="accepted"?"Member":m.status)+'</span>'+(c.owner===uid()&&m.user_id!==uid()?'<button class="btn danger inline" data-action="kick-member" data-id="'+esc(m.user_id)+'">Kick</button>':"")+'</div>').join("")+'<button class="btn secondary full" data-action="pin-group" data-id="'+c.id+'" style="margin-top:12px">'+(pinnedGroup()===c.id?"Unpin group":"Pin group")+'</button><button class="btn danger full" data-action="leave-group" data-id="'+c.id+'" style="margin-top:14px">Leave group</button>': '<button class="settings-row" data-action="friend-profile" data-id="'+esc(other?.user_id)+'">'+icon("user")+' View friend</button>'),"chat-options");return;}
 if(a==="legacy-history"){hideSheet();legacyHistory=!legacyHistory;stopTyping();render();return;}
 if(a==="text-security"){busy(b,securitySheet);return;}
 if(a==="revoke-text-device"){busy(b,async()=>{await api.rpc("revoke_text_device",{p_id:id});await securitySheet();toast("Device removed from future encrypted texts");});return;}
 if(a==="retry-text"){busy(b,async()=>{textDirectoryCache.delete(state.chat?.id);securityError="";await refreshTextSetup();await loadChat(true);});return;}
 if(a==="review-text-device"){const p=pendingTrust;if(!p||p.owner!==uid()||p.cid!==state.chat?.id)return;sheet("New encryption device",'<p>One or more participants registered a new device: '+esc((p.names||[]).join(", "))+'. Confirm with them before trusting it. No keys or codes to enter.</p><button class="btn full" data-action="approve-device-change">Trust new device</button>',"trust-device");return;}
 if(a==="approve-device-change"){const p=pendingTrust;if(!p||p.owner!==uid()||p.cid!==state.chat?.id)return;busy(b,async()=>{await textDirectory(p.cid,{approve:p.fingerprint});pendingTrust=null;hideSheet();await loadChat(true);const queued=p.messageId&&pendingTextRows.get(p.messageId);if(queued?.localStatus==="failed")void deliverQueuedText(queued);toast("New devices trusted. Chat refreshed.");});return;}
 if(a==="jump-msg"){jumpMessage(id);return;}
 if(a==="cancel-reply"){replyDraft=null;if($("reply-draft"))$("reply-draft").innerHTML="";return;}
 if(a==="reply-message"){const m=state.messages.find(x=>x.id===id);if(!m||legacyHistory)return;replyDraft=m;hideSheet();if($("reply-draft"))$("reply-draft").innerHTML=replyBar();$("message-input")?.focus();return;}
 if(a==="react-message"){const [mid,emoji]=id.split("|");if(legacyHistory||!MESSAGE_EMOJIS.includes(emoji)||!state.messages.some(m=>m.id===mid))return;busy(b,async()=>{const old=messageReactions.find(r=>r.message_id===mid&&r.user_id===uid());if(old?.emoji===emoji)await api.delete("message_reactions",{message_id:"eq."+mid,user_id:"eq."+uid()});else await api.insert("message_reactions",{message_id:mid,user_id:uid(),emoji},{upsert:true,conflict:"message_id,user_id",returning:false});hideSheet();await loadChat(true);});return;}
 if(a==="pin-message"){if(legacyHistory||!state.messages.some(m=>m.id===id))return;busy(b,async()=>{await api.insert("chat_pins",{conversation_id:state.chat.id,message_id:id,pinned_by:uid()},{upsert:true,conflict:"conversation_id",returning:false});hideSheet();await loadChat(true);});return;}
 if(a==="unpin-message"){busy(b,async()=>{await api.delete("chat_pins",{conversation_id:"eq."+state.chat.id});await loadChat(true);});return;}
 if(a==="hide-message"){hideForMe(id);hideSheet();hap("confirm");refreshChatMessages();toast("Deleted for you");return;}
 if(a==="message-options"){const m=state.messages.find(x=>x.id===id);if(!m)return;const mod='<button class="settings-row" data-action="hide-message" data-id="'+id+'">'+icon("trash")+' Delete for me</button>'+(m.sender_id===uid()?(legacyHistory?"":'<button class="btn danger full" data-action="delete-message" data-id="'+id+'">Delete for everyone</button>'):'<button class="settings-row" data-action="report-message" data-id="'+id+'">'+icon("flag")+' Report message</button><button class="settings-row" data-action="block-user" data-id="'+m.sender_id+'">'+icon("block")+' Block sender</button>');
  sheet("Message",(!legacyHistory?'<div class="emoji-row">'+MESSAGE_EMOJIS.map(e=>'<button class="emo" data-action="react-message" data-id="'+esc(id+"|"+e)+'">'+e+'</button>').join("")+'</div><button class="settings-row" data-action="reply-message" data-id="'+id+'">'+icon("chat")+' Reply</button><button class="settings-row" data-action="pin-message" data-id="'+id+'">'+icon("pin")+' Pin in chat</button>':"")+mod,"message-options");return;}
 if(a==="post-options"){const p=state.posts.find(x=>x.id===id);if(p)sheet("Post options",p.author_id===uid()?'<button class="btn danger full" data-action="delete-post" data-id="'+id+'">Delete my post</button>':'<button class="settings-row" data-action="report-post" data-id="'+id+'">'+icon("flag")+' Report post</button><button class="settings-row" data-action="block-user" data-id="'+p.author_id+'">'+icon("block")+' Block author</button>',"post-options");return;}
 if(a==="report-message"||a==="report-post"||a==="report-user"){reportSheet(a.slice(7),id);return;}if(a==="report-app"){reportSheet("user",uid());return;}
 if(a==="attach-chat"){openPicker("chat");return;}if(a==="post-attach"){openPicker("post");return;}if(a==="camera-gallery"){openPicker("camera");return;}
 if(a==="quick-camera"){cancelVoice();state.quickTarget=id;state.tab="camera";state.view="";render();return;}
 if(a==="camera-mode"){if(state.recorder?.state==="recording")return;state.recordMode=id;render();return;}
 busy(b,async()=>{
  switch(a){
   case "request-friend":{let instant=false;if(state.isMod||isBobAccount()){try{await api.rpc("mod_add_friend",{p_user:id});instant=true;}catch(e){if(!/mod_add_friend|PGRST202|could not find/i.test(e.message))throw e;}}if(!instant)await api.rpc("request_friend",{p_target:id});await refreshAndRender();hap("confirm");toast(instant?"Added. You’re friends now.":"Friend request sent");}if(state.tab==="friends"&&!state.view&&state.peopleQ){const i=$("people-q");if(i){i.value=state.peopleQ;peopleSearch(state.peopleQ).catch(()=>{});}}break;
   case "accept-friend":case "decline-friend":await api.rpc("respond_friend",{p_id:id,p_accept:a==="accept-friend"});await refreshAndRender();break;
   case "remove-friend":if(confirm("Remove this friend or request?")){await api.rpc("remove_friend",{p_id:id});hideSheet();await refreshAndRender();}break;
   case "block-user":if(confirm("Block this account? Messages and shared content will no longer be accessible.")){await api.rpc("block_user",{p_target:id});hideSheet();api.clearMedia();state.view="";state.chat=null;await refreshAndRender();toast("Account blocked.");}break;
   case "unblock":await api.delete("blocks",{blocker:"eq."+uid(),blocked:"eq."+id});hideSheet();await refreshAndRender();break;
   case "direct-friend":{const cid=await api.rpc("create_chat",{p_users:[id],p_name:""});hideSheet();await loadHome();await openChat(cid);break;}
   case "open-chat":await openChat(id,{openUnreadFlick:true});break;
   case "flick-friend":{const cid=await api.rpc("create_chat",{p_users:[id],p_name:""});await loadHome();state.view="";state.person=null;state.quickTarget=cid;state.tab="camera";render();break;}
   case "delete-photo":{const x=(state.myPhotos||[]).find(p=>p.id===id);if(x&&confirm("Remove this photo from your profile?")){await api.delete("profile_photos",{id:"eq."+id,user_id:"eq."+uid()});hideSheet();await loadMyPhotos();}break;}
   case "accept-group":case "decline-group":await api.rpc("respond_group",{p_conversation:id,p_accept:a==="accept-group"});await refreshAndRender();if(a==="accept-group")await openChat(id);break;
   case "leave-group":if(confirm("Leave this group?")){await api.rpc("leave_group",{p_conversation:id});hideSheet();state.view="";state.chat=null;await refreshAndRender();}break;
   case "delete-message":if(confirm("Delete this message for everyone?")){await api.delete("messages",{id:"eq."+id,sender_id:"eq."+uid()});hideSheet();await loadChat(true);}break;
   case "save-avatar":await api.patch("profiles",{id:"eq."+uid()},{avatar:C.normalizeAvatar(state.avatarDraft)});state.view="";state.tab="profile";await refreshAndRender();toast("Avatar saved");break;
   case "open-post":await openPost(id);break;
   case "like-post":{const liked=state.reactions.some(r=>r.user_id===uid()&&r.post_id===id);if(liked)await api.delete("reactions",{post_id:"eq."+id,user_id:"eq."+uid()});else await api.insert("reactions",{post_id:id,user_id:uid()});await loadHome();if(state.modal==="post-detail")await openPost(id);else render();break;}
   case "delete-post":if(confirm("Delete this post?")){await api.delete("posts",{id:"eq."+id,author_id:"eq."+uid()});hideSheet();await refreshAndRender();}break;
   case "delete-comment":await api.delete("comments",{id:"eq."+id,author_id:"eq."+uid()});await openPost(state.activePost.id,state.clipCommentsOnly);break;
   case "flip-camera":flipCamera();break;
   case "capture":await capture();break;
   case "send-share":await sendShare();break;
   case "voice-note":await recordVoice();break;
   case "start-voice":case "start-video":await callsController.start(state.chat.id,a==="start-voice"?"voice":"video");break;
   case "join-call":{try{window.RelayNative?.dismissRinging?.(id);}catch{}const c=state.calls.find(x=>x.id===id);if(!c)throw new Error("Call ended.");hideSheet();await callsController.join(c.id,c.conversation_id,c.mode,true);break;}
   case "decline-call":try{window.RelayNative?.dismissRinging?.(id);}catch{}hideSheet();await callsController.decline(id);await refreshAndRender();break;
   case "mute-call":await callsController.toggleMute();updateCallControls();updateCallTile(callsController.uid,state.localCallStream,"local");break;
   case "video-call-toggle":await callsController.toggleVideo();updateCallControls();break;
   case "call-share":hideSheet();if(!navigator.mediaDevices?.getDisplayMedia&&!callsController.shareTrack){sheet("Screen sharing",'<p>This version of your device does not expose screen capture to Relay. You can still view a friend’s shared screen. Share from a supported desktop or iPhone browser version.</p>');break;}await callsController.toggleShare();updateCallControls();break;
   case "call-flip":await callsController.flipCamera();updateCallControls();break;
   case "gif-send":await sendGif(id);break;
   case "call-chat":if(callsController.active)await openChat(callsController.active.conversation);break;
   case "call-reconnect":hideSheet();callNotice="";callsController.reconnect();updateCallStatus();break;
   case "leave-call":await callsController.leave();break;
   case "toggle-ringer":{const on=!window.RelayNative.ringerEnabled();window.RelayNative.setRinger(on);toast(on?"Relay will ring even when closed.":"Background ringing is off.");render();break;}
   case "speaker-call":callsController.setSpeaker(!callsController.speaker);updateCallControls();resumeCallAudio();break;
   case "logout":if(confirm("Sign out of Relay?")){if(callsController.active)await callsController.leave();await removeWebPush();await api.logout();stopSession();authScreen();}break;
  }
 });
});
document.addEventListener("visibilitychange",()=>{if(document.hidden){stopTyping();cancelVoice();if(!callsController.active)stopCamera();}else if(state.me&&state.tab==="camera"&&!state.view){render();}else if(state.me&&state.view==="chat"){void loadChat(true);void pollTyping();}});
boot();
})();

