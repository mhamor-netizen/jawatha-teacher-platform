// Netlify Edge Function: a private proxy to the Claude API for «منصة المعلم للاختبارات».
// The API key never reaches the browser: it is read from the Netlify environment variable ANTHROPIC_API_KEY.
// Only signed-in platform users (staff list or admins in Firestore) may call it.
const PROJECT = "million-24476";
const FB_KEY = "AIzaSyCiX3q15SBKNenNUsbto5B-Hd7UIG-iBCA";
const ROOT_ADMINS = ["mhamor@jawatha.edu.sa"];
const MODELS = ["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"];
const j = (o, s = 200) => new Response(JSON.stringify(o), {status:s, headers:{"content-type":"application/json; charset=utf-8"}});

async function member(token) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FB_KEY}`, {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({idToken:token})});
  if (!r.ok) return null;
  const u = ((await r.json()).users || [])[0]; const email = String(u && u.email || "").toLowerCase();
  if (!email) return null;
  if (ROOT_ADMINS.includes(email)) return email;
  const fs = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
  const h = {authorization:"Bearer " + token};
  const s = await fetch(`${fs}/staff/${encodeURIComponent(email)}`, {headers:h});
  if (s.ok) return email;
  const a = await fetch(`${fs}/config/admins`, {headers:h});
  if (a.ok) { const d = await a.json(); const list = (((d.fields || {}).emails || {}).arrayValue || {}).values || []; if (list.some((v) => String(v.stringValue || "").toLowerCase() === email)) return email; }
  return null;
}

export default async (req) => {
  if (req.method !== "POST") return j({error:"method"}, 405);
  const key = Netlify.env.get("ANTHROPIC_API_KEY");
  if (!key) return j({error:"no_key", message:"لم يُضبط مفتاح Claude في إعدادات Netlify (ANTHROPIC_API_KEY)."}, 503);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return j({error:"auth"}, 401);
  let who; try { who = await member(token); } catch (e) { who = null; }
  if (!who) return j({error:"auth", message:"سجّل الدخول بحساب مسجّل في المنصة."}, 403);
  let body; try { body = await req.json(); } catch (e) { return j({error:"bad_json"}, 400); }
  const model = MODELS.includes(body.model) ? body.model : (Netlify.env.get("CLAUDE_MODEL") || MODELS[0]);
  const payload = {model, max_tokens:Math.min(Number(body.max_tokens) || 8000, 16000), stream:true, messages:body.messages || []};
  if (typeof body.system === "string") payload.system = body.system;
  const r = await fetch("https://api.anthropic.com/v1/messages", {method:"POST",
    headers:{"content-type":"application/json", "x-api-key":key, "anthropic-version":"2023-06-01"}, body:JSON.stringify(payload)});
  if (!r.ok) return new Response(await r.text(), {status:r.status, headers:{"content-type":"application/json"}});
  return new Response(r.body, {headers:{"content-type":"text/event-stream", "cache-control":"no-store"}});
};
export const config = {path:"/api/ai"};
