// Account tools that need the service role: finish Google sign-up (claim a username),
// change username (login identifier stays in sync) and permanent account deletion.
const cors = {
 "Access-Control-Allow-Origin": "*",
 "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
 "Access-Control-Allow-Methods": "POST, OPTIONS",
 "Content-Type": "application/json",
 "Cache-Control": "no-store",
};
const reply = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const NAME = /^[a-z0-9_]{3,24}$/;
const INTERNAL = "@relay-social.invalid";
async function hashSource(source: string, secret: string) {
 const e = new TextEncoder();
 const k = await crypto.subtle.importKey("raw", e.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
 const r = await crypto.subtle.sign("HMAC", k, e.encode("relay-signup:" + source));
 return Array.from(new Uint8Array(r), (b) => b.toString(16).padStart(2, "0")).join("");
}
Deno.serve(async (req: Request) => {
 if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
 if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
 try {
  const raw = await req.text(); if (raw.length > 4096) return reply({ error: "Request too large" }, 413);
  let input: Record<string, unknown>; try { input = JSON.parse(raw); } catch { return reply({ error: "Invalid request" }, 400); }
  const url = Deno.env.get("SUPABASE_URL")!, key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  if (!url || !key) return reply({ error: "Unavailable" }, 503);
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return reply({ error: "Sign in again." }, 401);
  const me = await fetch(url + "/auth/v1/user", { headers: { apikey: key, Authorization: "Bearer " + jwt } });
  if (!me.ok) return reply({ error: "Sign in again." }, 401);
  const user = await me.json(); const id = String(user?.id || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return reply({ error: "Sign in again." }, 401);
  const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
  const profRes = await fetch(url + "/rest/v1/profiles?select=id,username&id=eq." + id, { headers: H });
  const profile = profRes.ok ? (await profRes.json())[0] : null;
  const action = String(input.action || "");
  const adminUpdate = (body: object) => fetch(url + "/auth/v1/admin/users/" + id, { method: "PUT", headers: H, body: JSON.stringify(body) });

  if (action === "claim") {
   if (profile) return reply({ ok: true });
   const username = String(input.username || "").toLowerCase().trim(), display = String(input.display_name || "").trim();
   if (input.age_confirmed !== true) return reply({ error: "Relay is for users age 13 and up." }, 400);
   if (!NAME.test(username) || display.length < 1 || display.length > 40) return reply({ error: "Pick a username (3–24 letters, numbers or _) and a display name." }, 400);
   const src = (req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || "unknown").trim().slice(0, 128);
   const reserve = await fetch(url + "/rest/v1/rpc/reserve_relay_signup", { method: "POST", headers: H, body: JSON.stringify({ p_fingerprint: await hashSource(src, key) }) });
   if (!reserve.ok || (await reserve.json()) !== true) return reply({ error: "Too many sign-ups right now. Try again later." }, 429);
   const up = await adminUpdate({ app_metadata: { ...(user.app_metadata || {}), relay_registered: "true", relay_username: username }, user_metadata: { ...(user.user_metadata || {}), display_name: display } });
   if (!up.ok) return reply({ error: "That username is taken." }, 409);
   return reply({ ok: true }, 201);
  }
  if (!profile) return reply({ error: "Finish setting up your account first." }, 403);

  if (action === "rename") {
   const username = String(input.username || "").toLowerCase().trim();
   if (!NAME.test(username)) return reply({ error: "Username: 3–24 letters, numbers or underscores." }, 400);
   if (username === profile.username) return reply({ ok: true, username });
   const taken = await fetch(url + "/rest/v1/profiles?select=id&username=eq." + username, { headers: H });
   if (!taken.ok) return reply({ error: "Try again." }, 503);
   if ((await taken.json()).length) return reply({ error: "That username is taken." }, 409);
   const patch = await fetch(url + "/rest/v1/profiles?id=eq." + id, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ username }) });
   if (!patch.ok) return reply({ error: "That username is taken." }, 409);
   const email = String(user.email || "");
   const body: Record<string, unknown> = { app_metadata: { ...(user.app_metadata || {}), relay_username: username } };
   if (email.endsWith(INTERNAL)) { body.email = username + INTERNAL; body.email_confirm = true; }
   const up = await adminUpdate(body);
   if (!up.ok) {
    await fetch(url + "/rest/v1/profiles?id=eq." + id, { method: "PATCH", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify({ username: profile.username }) });
    return reply({ error: "Couldn't change your username. Try again." }, 503);
   }
   return reply({ ok: true, username });
  }

  if (action === "delete") {
   if (String(input.confirm || "").toLowerCase().trim() !== profile.username) return reply({ error: "Type your username to confirm." }, 400);
   const objs = await fetch(url + "/rest/v1/rpc/relay_user_objects", { method: "POST", headers: H, body: JSON.stringify({ p_user: id }) });
   if (objs.ok) {
    const byBucket = new Map<string, string[]>();
    for (const o of await objs.json()) { const l = byBucket.get(o.bucket_id) || []; l.push(o.name); byBucket.set(o.bucket_id, l); }
    for (const [bucket, names] of byBucket) for (let i = 0; i < names.length; i += 500)
     await fetch(url + "/storage/v1/object/" + encodeURIComponent(bucket), { method: "DELETE", headers: H, body: JSON.stringify({ prefixes: names.slice(i, i + 500) }) });
   }
   const del = await fetch(url + "/auth/v1/admin/users/" + id, { method: "DELETE", headers: H });
   if (!del.ok) return reply({ error: "Couldn't delete your account. Try again." }, 503);
   return reply({ ok: true });
  }
  return reply({ error: "Unknown action" }, 400);
 } catch {
  return reply({ error: "Something went wrong. Try again." }, 503);
 }
});
