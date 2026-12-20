// Netlify Edge Function: يرسل تقارير فحص الاختبارات إلى بريد المعلمين عبر خدمة Brevo المجانية (300 رسالة يوميًا).
// المفتاح لا يصل إلى المتصفح أبدًا: يُقرأ من متغيرات Netlify: BREVO_API_KEY و MAIL_FROM (بريد مرسل موثّق في Brevo).
// لا يرسل إلا مستخدم مسجّل في منصة المعلم للاختبارات (staff) أو مسؤول.
const PROJECT = "million-24476";
const FB_KEY = "AIzaSyCiX3q15SBKNenNUsbto5B-Hd7UIG-iBCA";
const ROOT_ADMINS = ["mhamor@jawatha.edu.sa"];
const j = (o, s = 200) => new Response(JSON.stringify(o), {status:s, headers:{"content-type":"application/json; charset=utf-8"}});
const okMail = (s) => /^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/.test(String(s || ""));

async function member(token) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FB_KEY}`, {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({idToken:token})});
  if (!r.ok) return null;
  const u = ((await r.json()).users || [])[0]; const email = String(u && u.email || "").toLowerCase();
  if (!email) return null;
  if (ROOT_ADMINS.includes(email)) return email;
  const fs = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
  const h = {authorization:"Bearer " + token};
  if ((await fetch(`${fs}/staff/${encodeURIComponent(email)}`, {headers:h})).ok) return email;
  const a = await fetch(`${fs}/config/admins`, {headers:h});
  if (a.ok) { const d = await a.json(); const list = (((d.fields || {}).emails || {}).arrayValue || {}).values || []; if (list.some((v) => String(v.stringValue || "").toLowerCase() === email)) return email; }
  return null;
}

export default async (req) => {
  if (req.method !== "POST") return j({error:"method"}, 405);
  const key = Netlify.env.get("BREVO_API_KEY"), from = Netlify.env.get("MAIL_FROM");
  if (!key || !from) return j({error:"no_key"}, 503);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return j({error:"auth"}, 401);
  let who; try { who = await member(token); } catch (e) { who = null; }
  if (!who) return j({error:"auth"}, 403);
  let b; try { b = await req.json(); } catch (e) { return j({error:"bad_json"}, 400); }
  const toList = (Array.isArray(b.to) ? b.to : [b.to]).map((x) => String(x || "").trim().toLowerCase()).filter(okMail).slice(0, 30);
  if (!toList.length || typeof b.html !== "string" || b.html.length > 900000) return j({error:"bad_request"}, 400);
  const payload = {sender:{email:from, name:String(b.fromName || Netlify.env.get("MAIL_FROM_NAME") || "قسم الإشراف الأكاديمي – مدارس جواثا الأهلية").slice(0, 80)},
    to:toList.map((email) => ({email})), subject:String(b.subject || "تقرير فحص اختبار").slice(0, 200), htmlContent:b.html, replyTo:{email:okMail(b.replyTo) ? b.replyTo : who}};
  if (okMail(b.cc)) payload.cc = [{email:b.cc}];
  // التقرير PDF مرفقًا
  const at = b.attachment;
  if (at && typeof at.content === "string" && at.content.length < 9000000 && /^[\w\u0600-\u06FF .()_-]{1,120}\.pdf$/.test(String(at.name || ""))) payload.attachment = [{name:at.name, content:at.content}];
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {method:"POST", headers:{"api-key":key, "content-type":"application/json", accept:"application/json"}, body:JSON.stringify(payload)});
  if (!r.ok) return j({error:"send_failed", detail:(await r.text()).slice(0, 300)}, 502);
  return j({ok:true});
};
export const config = {path:"/api/mail"};
