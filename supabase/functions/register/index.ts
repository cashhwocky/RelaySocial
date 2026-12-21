// The invite is the registration credential. No service key is shipped to the APK.
// The generated email is an internal login identifier, not a verified user email.
const cors = {
 "Access-Control-Allow-Origin": "*",
 "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
 "Access-Control-Allow-Methods": "POST, OPTIONS",
 "Content-Type": "application/json",
 "Cache-Control": "no-store",
};
const reply = (body: object, status=200) => new Response(JSON.stringify(body), {status, headers:cors});
Deno.serve(async (req: Request) => {
 if (req.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
 if (req.method!=="POST") return reply({error:"Method not allowed"},405);
 try {
  if (Number(req.headers.get("content-length") || "0")>8192) return reply({error:"Request too large"},413);
  const raw=await req.text(); if(raw.length>8192) return reply({error:"Request too large"},413);
  const input=JSON.parse(raw);
  const username=String(input.username||"").toLowerCase().trim();
  const display=String(input.display_name||"").trim();
  const password=String(input.password||"");
  const code=String(input.invite_code||"").trim().toLowerCase();
  if(input.age_confirmed!==true) return reply({error:"Relay is for users age 13 and up."},400);
  if (!/^[a-z0-9_]{3,24}$/.test(username) || display.length<1 || display.length>40 || password.length<12 || new TextEncoder().encode(password).length>72 || !/^[0-9a-f]{32}$/.test(code)) return reply({error:"Use a valid username, display name, at least 12 password characters, and invite code."},400);
  const url=Deno.env.get("SUPABASE_URL")!;
  const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (!url||!key) return reply({error:"Registration unavailable"},503);
  const headers={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
  const rpc=async (fn:string)=>fetch(url+"/rest/v1/rpc/"+fn,{method:"POST",headers,body:JSON.stringify({p_code:code})});
  const consume=await rpc("consume_relay_invite");
  if(!consume.ok || (await consume.json())!==true) return reply({error:"Invalid, expired, or already-used invite."},403);
  let create:Response;
  try {
   create=await fetch(url+"/auth/v1/admin/users",{method:"POST",headers,body:JSON.stringify({email:username+"@relay-social.invalid",password,email_confirm:true,app_metadata:{relay_invited:"true",relay_username:username},user_metadata:{display_name:display}})});
  } catch {
   // Ambiguous network outcome: do not release the invite, to prevent duplicate accounts.
   return reply({error:"Registration interrupted. Try signing in or ask for a new invite."},503);
  }
  if(!create.ok) {
   await rpc("release_relay_invite");
   return reply({error:"Account could not be created. The username may be unavailable."},409);
  }
  return reply({ok:true},201);
 } catch {
  return reply({error:"Registration unavailable. Try again."},500);
 }
});
