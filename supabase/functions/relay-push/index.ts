import { createClient } from "npm:@supabase/supabase-js@2.89.0";
import webpush from "npm:web-push@3.6.7";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function permitted(endpoint:string){
 try{const u=new URL(endpoint);return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&
 (u.hostname==="push.apple.com"||u.hostname.endsWith(".push.apple.com")||["fcm.googleapis.com","updates.push.services.mozilla.com"].includes(u.hostname));}catch{return false;}
}
const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
Deno.serve(async req=>{
 if(req.method!=="POST")return new Response("Method not allowed",{status:405});
 const secret=req.headers.get("x-relay-push-secret");if(!secret||!/^[a-f0-9]{64}$/.test(secret))return new Response("Forbidden",{status:403});
 const {data:secrets,error}=await admin.rpc("relay_push_secrets");
 if(error||!secrets)return new Response("Unavailable",{status:503});
 const s=Object.fromEntries(secrets.map((r:{name:string,secret:string})=>[r.name,r.secret]));
 if(secret!==s.relay_push_webhook)return new Response("Forbidden",{status:403});
 let data;try{data=await req.json();}catch{return new Response("Bad request",{status:400});}
 if(!uuid.test(data.conversation)||!uuid.test(data.sender)||typeof data.typing!=="boolean")return new Response("Bad request",{status:400});
 const isMessage=!data.typing&&uuid.test(data.message_id||"");
 const {data:targets,error:targetError}=isMessage?await admin.rpc("relay_push_message_targets",{p_conversation:data.conversation,p_sender:data.sender,p_message:data.message_id}):await admin.rpc("relay_push_targets",{p_conversation:data.conversation,p_sender:data.sender,p_typing:data.typing});
 if(targetError)return new Response("Unavailable",{status:503});
 await Promise.allSettled((targets||[]).map(async (t:{endpoint:string,p256dh:string,auth_key:string,mentioned?:boolean})=>{
  const payload=JSON.stringify({type:data.typing?"typing":t.mentioned?"mention":"message",conversation:data.conversation});
  if(!permitted(t.endpoint))return;
  try{await webpush.sendNotification({endpoint:t.endpoint,keys:{p256dh:t.p256dh,auth:t.auth_key}},payload,{
    TTL:data.typing?15:86400,urgency:data.typing?"normal":"high",
    vapidDetails:{subject:"https://relay-social.spiritedlotus32.chatgpt.site/",publicKey:s.relay_vapid_public,privateKey:s.relay_vapid_private},
    timeout:8000
  });}catch(e){const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410)await admin.from("relay_push_subscriptions").delete().eq("endpoint",t.endpoint);}
 }));
 return new Response(JSON.stringify({ok:true}),{headers:{"Content-Type":"application/json"}});
});
