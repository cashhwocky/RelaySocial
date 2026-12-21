/* Browser-only shell: do not modify the release's app.js or Android code. */
(()=>{
"use strict";
const ios=/iPad|iPhone|iPod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const standalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const gate=ios&&!standalone;
if(gate)document.documentElement.classList.add("relay-install-required");
const svg=p=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+p+'</svg>';
const glyph={
 chats:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l2-4a8.5 8.5 0 1 1 15-4.5Z"/><path d="M9 12h6"/>',
 moments:'<rect x="5" y="3" width="16" height="16" rx="3"/><path d="M3 7v12a3 3 0 0 0 3 3h12M7 16l5-5 3 3 2-2 4 4"/><circle cx="10" cy="8" r="1.5"/>',
 camera:'<path d="M4 6h4l2-3h4l2 3h4a1 1 0 0 1 1 1v13H3V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
 friends:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M17 3a4 4 0 0 1 0 8M22 21v-2a5 5 0 0 0-3-5"/>',
 profile:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
 share:'<path d="M12 15V2m-5 5 5-5 5 5M5 10H4v11h16V10h-1"/>',
 plus:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 7v10M7 12h10"/>',
 home:'<path d="M3 10l9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>'
};
const $=s=>document.querySelector(s);
function installGate(){
 const el=document.createElement("section");el.id="relay-ios-gate";el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-labelledby","relay-install-heading");
 el.innerHTML='<div class="relay-install-card"><img class="relay-install-icon" src="/icon-192.png" alt="Relay Social icon"><h1 id="relay-install-heading">Add Relay to Home Screen</h1><p>Relay works as an app on your iPhone or iPad. Install it first, then open it from your Home Screen.</p><ol class="relay-install-steps"><li>'+svg(glyph.share)+'<div><b>1. Open Safari and tap Share</b><span>Look for the square with the upward arrow in Safari’s toolbar.</span></div></li><li>'+svg(glyph.plus)+'<div><b>2. Tap Add to Home Screen</b><span>Scroll the Share menu, choose Add to Home Screen, then tap Add. If shown, leave Open as Web App on.</span></div></li><li>'+svg(glyph.home)+'<div><b>3. Open Relay</b><span>Go to your Home Screen, tap the Relay icon and sign in.</span></div></li></ol><p class="relay-install-note">If this browser doesn’t have Add to Home Screen, open this page in Safari. Relay will unlock when launched from the icon.</p></div>';
 document.body.append(el);const app=$("#app");if(app){app.inert=true;app.setAttribute("aria-hidden","true");}
 // Register the browser-only worker even while the website is locked.
 if("serviceWorker" in navigator)navigator.serviceWorker.register("/worker.js").catch(()=>{});
}
function sidebar(){
 const app=$("#app");if(!app)return;
 const nav=document.createElement("aside");nav.id="relay-desktop-sidebar";nav.setAttribute("aria-label","Desktop navigation");
 const tabs=[["chats","Chats"],["moments","Moments"],["camera","Camera"],["friends","Friends"],["profile","You"]];
 nav.innerHTML='<div class="relay-side-brand"><span class="relay-mark" aria-hidden="true"></span><strong>relay</strong></div><nav class="relay-desktop-links">'+tabs.map(([id,label])=>'<button type="button" class="relay-desktop-link" data-action="tab" data-id="'+id+'">'+svg(glyph[id])+'<span>'+label+'</span></button>').join("")+'</nav><div id="relay-side-recent" hidden><div class="relay-side-divider"></div><div class="relay-side-subtitle">Recent chats</div><div class="relay-side-chats"></div></div><div class="relay-side-bottom"><i aria-hidden="true"></i>Relay Web</div>';
 document.body.append(nav);
 let recent=[];
 function refresh(){
  const main=app.firstElementChild;const screen=main?.classList;const signed=Boolean(screen?.contains("screen"));
  document.body.classList.toggle("relay-desktop-signed-in",signed);
  if(!signed){recent=[];nav.querySelector(".relay-side-chats").replaceChildren();return;}
  const home=screen.contains("home");
  if(home){
   const seen=new Set();
   recent=[...app.querySelectorAll('[data-action="open-chat"]')].filter(b=>{if(seen.has(b.dataset.id)||!b.dataset.id)return false;seen.add(b.dataset.id);return true;}).map(b=>({
    id:b.dataset.id,name:b.querySelector("b")?.textContent||"Chat",avatar:b.querySelector(".avatar,.group-avatar")?.cloneNode(true)
   }));
  }
  const isCall=screen.contains("call-screen");
  const active=home||screen.contains("chat-screen")?"chats":screen.contains("friends")?"friends":screen.contains("camera-screen")?"camera":screen.contains("you2")?"profile":screen.contains("moments")?"moments":null;
  nav.querySelectorAll(".relay-desktop-link").forEach(b=>{b.classList.toggle("on",b.dataset.id===active);if(b.dataset.id===active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");b.disabled=isCall;});
  const box=nav.querySelector("#relay-side-recent"),list=nav.querySelector(".relay-side-chats");box.hidden=home||recent.length===0||isCall;list.replaceChildren();
  if(!box.hidden)for(const x of recent){const b=document.createElement("button");b.type="button";b.className="relay-side-chat";b.dataset.action="open-chat";b.dataset.id=x.id;if(x.avatar)b.append(x.avatar.cloneNode(true));const s=document.createElement("span");s.textContent=x.name;b.append(s);list.append(b);}
 }
 new MutationObserver(refresh).observe(app,{childList:true});refresh();
}
function updateMonitor(){
 const current=document.querySelector('meta[name="relay-web-ref"]')?.content;if(!current)return;
 const el=document.createElement("aside");el.id="relay-web-update";el.hidden=true;el.setAttribute("role","status");el.innerHTML='<span>Relay has a new version.</span><button type="button">Reload</button>';el.querySelector("button").addEventListener("click",()=>{if(document.querySelector(".call-screen")&&!confirm("Reloading will end your call. Continue?"))return;location.reload();});document.body.append(el);
 let checking=false;
 const check=async()=>{if(checking||document.hidden)return;checking=true;try{const r=await fetch("/release.json",{cache:"no-store"});if(r.ok){const latest=await r.json();if(latest.ref&&latest.ref!==current){el.hidden=false;}else el.hidden=true;}}catch{}finally{checking=false;}};
 setTimeout(check,10000);setInterval(check,120000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)void check();});
}
function boot(){if(gate){installGate();return;}sidebar();updateMonitor();}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();
