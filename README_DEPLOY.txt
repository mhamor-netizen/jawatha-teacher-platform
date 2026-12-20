نشر منصة المعلم للاختبارات على Netlify مع Claude
=================================================
1) ثبّت Node.js على جهازك (nodejs.org) ثم افتح الطرفية داخل هذا المجلد.
2) نفّذ:  npx netlify-cli login
3) أول مرة فقط:  npx netlify-cli link   (اختر موقعك الحالي)  أو  npx netlify-cli init  لموقع جديد
4) النشر:  npx netlify-cli deploy --prod
   (ملف netlify.toml يحدد مجلد الموقع teacher-platform ودالة Claude الخاصة)
5) المفتاح: Netlify ← Site configuration ← Environment variables ← Add variable
   الاسم: ANTHROPIC_API_KEY   القيمة: مفتاحك من console.anthropic.com
   (اختياري) CLAUDE_MODEL = claude-sonnet-5-5  أو claude-haiku-5-5 للأرخص
   ثم أعد النشر (الخطوة 4).
لا تضع المفتاح داخل أي ملف في هذا المجلد، ولا ترسله لأحد.

مكتبة الكتب (Firebase Storage)
==============================
أ) Firebase Console ← Build ← Storage ← Get started (يتطلب الترقية إلى خطة Blaze؛ يمكن وضع تنبيه ميزانية).
ب) Storage ← Rules: الصق محتوى ملف storage.rules ثم Publish.
ج) Firestore ← Rules: الصق محتوى teacher-platform/firestore.rules ثم Publish (أُضيف قسم books).
د) السماح للمنصة بقراءة الكتب (CORS) – مرة واحدة:
   افتح Google Cloud Console للمشروع million-24476 ← أيقونة Cloud Shell أعلى الصفحة، ثم ارفع ملف cors.json ونفّذ:
   gsutil cors set cors.json gs://million-24476.firebasestorage.app


إرسال تقارير الفحص إلى بريد المعلمين بصيغة PDF مرفقة (Brevo – مجاني 300 رسالة يوميًا)
=====================================================================
1) أنشئ حسابًا في brevo.com ← Senders: أضف بريد المرسل ووثّقه (مثل exams@jawatha.edu.sa أو بريدك).
2) Brevo ← SMTP & API ← API Keys ← Generate a new API key.
3) Netlify ← Site configuration ← Environment variables ← أضف:
   BREVO_API_KEY = المفتاح من Brevo
   MAIL_FROM     = بريد المرسل الموثّق
   (اختياري) MAIL_FROM_NAME = قسم الإشراف الأكاديمي – مدارس جواثا الأهلية
4) أعد النشر. إن كنت تستخدم المفتاح نفسه في منصة زيارات القسم الأدبي فأضفه هنا أيضًا (كل موقع له متغيراته).
5) Firestore ← Rules: الصق محتوى teacher-platform/firestore.rules ثم Publish (أُضيف config/teachers لقائمة إيميلات المعلمين).
لا تضع المفتاح داخل أي ملف ولا ترسله لأحد. قبل الضبط تعمل المنصة بفتح البريد الجاهز في برنامج بريدك.
