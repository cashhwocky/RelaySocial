// Public 13+ registration. Privileged account creation stays on the server.
// The username's internal email identifier is not a verified email address.
const cors = {
 "Access-Control-Allow-Origin": "*",
 "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
 "Access-Control-Allow-Methods": "POST, OPTIONS",
 "Content-Type": "application/json",
 "Cache-Control": "no-store",
};
const reply = (body: object, status=200) => new Response(JSON.stringify(body), {status, headers:cors});
function sourceAddress(req: Request): string {
 // Use the gateway-supplied address where available; global limits also apply
 // because client-facing forwarding headers may be unreliable.
 const raw=req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || (req.headers.get("x-forwarded-for")||"").split(",").pop() || "unknown";
 return raw.trim().toLowerCase().slice(0,128)||"unknown";
}
async function hashSource(source:string,secret:string): Promise<string> {
 const encoder=new TextEncoder();
 const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const result=await crypto.subtle.sign("HMAC",key,encoder.encode("relay-signup:"+source));
 return Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,"0")).join("");
}
Deno.serve(async (req: Request) => {
 if(req.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST") return reply({error:"Method not allowed"},405);
 try {
  if(Number(req.headers.get("content-length")||"0")>8192) return reply({error:"Request too large"},413);
  const raw=await req.text(); if(raw.length>8192) return reply({error:"Request too large"},413);
  let input;try{input=JSON.parse(raw);}catch{return reply({error:"Invalid request"},400);}
  if(!input || typeof input!=="object") return reply({error:"Invalid request"},400);
  const username=String(input.username||"").toLowerCase().trim();
  const display=String(input.display_name||"").trim();
  const password=String(input.password||"");
  if(input.age_confirmed!==true) return reply({error:"Relay is for users age 13 and up."},400);
  if(!/^[a-z0-9_]{3,24}$/.test(username)||display.length<1||display.length>40||password.length<12||new TextEncoder().encode(password).length>72) return reply({error:"Use a valid username, display name, and at least 12 password characters."},400);
  const url=Deno.env.get("SUPABASE_URL")!;
  const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if(!url||!key) return reply({error:"Registration unavailable"},503);
  const headers={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
  const fingerprint=await hashSource(sourceAddress(req),key);
  const reserve=await fetch(url+"/rest/v1/rpc/reserve_relay_signup",{method:"POST",headers,body:JSON.stringify({p_fingerprint:fingerprint})});
  if(!reserve.ok)return reply({error:"Registration unavailable. Try again later."},503);
  if(await reserve.json()!==true)return reply({error:"Too many registration attempts. Please try again later."},429);
  const create=await fetch(url+"/auth/v1/admin/users",{method:"POST",headers,body:JSON.stringify({email:username+"@relay-social.invalid",password,email_confirm:true,app_metadata:{relay_registered:"true",relay_username:username},user_metadata:{display_name:display}})});
  if(!create.ok)return reply({error:"Account could not be created. The username may be unavailable."},409);
  return reply({ok:true},201);
 } catch {
  return reply({error:"Registration unavailable. Try again."},503);
 }
});
