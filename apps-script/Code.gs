/**
 * خدمة إرسال تقارير منصة المعلم للاختبارات – مدارس جواثا الأهلية
 * تُنشر كتطبيق ويب في Google Apps Script، وترسل التقرير PDF إلى بريد المعلم من حساب Gmail الذي نشرها.
 * لا يرسل إلا مستخدم مسجّل في المنصة (staff) أو مسؤول. لا توجد كلمات مرور ولا مفاتيح سرية هنا.
 */
const PROJECT = "million-24476";
const FB_KEY = "AIzaSyCiX3q15SBKNenNUsbto5B-Hd7UIG-iBCA"; // مفتاح Firebase العام نفسه الموجود في config.js
const ROOT_ADMINS = ["mhamor@jawatha.edu.sa"];
const FROM_NAME = "قسم الإشراف الأكاديمي – مدارس جواثا الأهلية";

function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function okMail_(s) { return /^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/.test(String(s || "")); }

// يتحقق أن المرسل مستخدم مسجّل في المنصة
function member_(token) {
  const r = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FB_KEY,
    {method: "post", contentType: "application/json", payload: JSON.stringify({idToken: token}), muteHttpExceptions: true});
  if (r.getResponseCode() !== 200) return null;
  const u = (JSON.parse(r.getContentText()).users || [])[0];
  const email = String((u && u.email) || "").toLowerCase();
  if (!email) return null;
  if (ROOT_ADMINS.indexOf(email) >= 0) return email;
  const fs = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents";
  const h = {Authorization: "Bearer " + token};
  if (UrlFetchApp.fetch(fs + "/staff/" + encodeURIComponent(email), {headers: h, muteHttpExceptions: true}).getResponseCode() === 200) return email;
  const a = UrlFetchApp.fetch(fs + "/config/admins", {headers: h, muteHttpExceptions: true});
  if (a.getResponseCode() === 200) {
    const list = ((((JSON.parse(a.getContentText()).fields || {}).emails || {}).arrayValue || {}).values) || [];
    if (list.some(function (v) { return String(v.stringValue || "").toLowerCase() === email; })) return email;
  }
  return null;
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return reply_({error: "bad_json"}); }
  let who = null;
  try { who = member_(String(b.idToken || "")); } catch (x) { who = null; }
  if (!who) return reply_({error: "auth"});
  const to = (Array.isArray(b.to) ? b.to : [b.to]).map(function (x) { return String(x || "").trim().toLowerCase(); }).filter(okMail_).slice(0, 30);
  if (!to.length || typeof b.html !== "string") return reply_({error: "bad_request"});
  if (MailApp.getRemainingDailyQuota() < to.length + (okMail_(b.cc) ? 1 : 0)) return reply_({error: "quota", detail: "انتهت حصة الإرسال اليومية لحساب Gmail"});
  const msg = {to: to.join(","), subject: String(b.subject || "تقرير فحص اختبار").slice(0, 200), htmlBody: b.html,
    name: String(b.fromName || FROM_NAME).slice(0, 80), replyTo: who};
  if (okMail_(b.cc)) msg.cc = b.cc;
  const at = b.attachment;
  if (at && typeof at.content === "string" && at.content.length < 30000000) {
    const name = /\.pdf$/i.test(String(at.name || "")) ? String(at.name).slice(0, 120) : "report.pdf";
    msg.attachments = [Utilities.newBlob(Utilities.base64Decode(at.content), "application/pdf", name)];
  }
  try { MailApp.sendEmail(msg); } catch (x) { return reply_({error: "send_failed", detail: String(x.message || x).slice(0, 300)}); }
  return reply_({ok: true});
}

// للتأكد من أن الرابط يعمل عند فتحه في المتصفح
function doGet() { return reply_({ok: true, service: "jawatha-teacher-mail"}); }
