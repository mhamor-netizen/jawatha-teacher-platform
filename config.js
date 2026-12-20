// إعدادات منصة المعلم للاختبارات – مدارس جواثا الأهلية
window.APP_CONFIG = {
  // مشروع Firebase نفسه المستخدم في تطبيق «من سيربح المليون»
  firebase: {
    apiKey: "AIzaSyCiX3q15SBKNenNUsbto5B-Hd7UIG-iBCA",
    authDomain: "million-24476.firebaseapp.com",
    projectId: "million-24476",
    storageBucket: "million-24476.firebasestorage.app",
    messagingSenderId: "1011160997141",
    appId: "1:1011160997141:web:ca2dd364b816daae7ddd1c"
  },
  // المسؤول الأساسي: يدير المستخدمين ويرى كل التقارير (لا تُكتب كلمات المرور هنا أبدًا)
  rootAdmins: ["mhamor@jawatha.edu.sa"],
  // رفع الكتب إلى المنصة يحتاج تخزين Firebase (خطة Blaze المدفوعة). اجعلها true بعد تفعيله.
  useStorage: false,
  // رابط خدمة إرسال التقارير بالبريد (Google Apps Script ← Deploy ← Web app). الصقه بين علامتي التنصيص.
  mailScriptUrl: "https://script.google.com/macros/s/AKfycbyY1K7lARgST-do1BLsZ4ZcV3YpebSdmL5RP3q7xHqMzJVVTYT3pP9BcULthe2uI2Myog/exec"
};
