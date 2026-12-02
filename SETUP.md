# الإعداد السريع (مرة واحدة)

## ١) Firebase — قاعدة البيانات (٥ دقائق)

1. افتح https://console.firebase.google.com ← **Add project** ← اسم مثل `cyber-quiz` ← أوقف Google Analytics ← Create.
2. **Build ← Realtime Database ← Create database** ← اختر الموقع (مثلًا Belgium) ← **Start in locked mode**.
3. في تبويب **Rules**: احذف الموجود والصق محتوى ملف `database.rules.json` كاملًا ← **Publish**.
4. **Build ← Authentication ← Get started ← Sign-in method**: فعّل **Anonymous** وفعّل **Email/Password**.
5. **Authentication ← Users ← Add user**: أضف بريد وكلمة مرور المقدّم. انسخ الـ **User UID** الظاهر.
6. ارجع إلى **Realtime Database ← Data** ← اضغط **+** بجانب الجذر:
   - Key: `admins` ← ثم داخلها Key: `(الـ UID الذي نسخته)` و Value: `true`
7. ⚙️ **Project settings ← General ← Your apps ← أيقونة الويب `</>`** ← سجّل التطبيق ← انسخ القيم إلى ملف `firebase-config.js`
   (قيمة `databaseURL` موجودة أعلى صفحة Realtime Database).

## ٢) GitHub Pages — الرابط (٣ دقائق)

1. أنشئ مستودعًا **Public** جديدًا، مثلًا `cyber-quiz`.
2. **Add file ← Upload files** ← ارفع كل محتوى هذا المجلد (بما فيه مجلد `js`) ← Commit.
3. **Settings ← Pages** ← Branch: `main` / `(root)` ← Save. بعد دقيقة: `https://اسم-المستخدم.github.io/cyber-quiz/`
4. في Firebase: **Authentication ← Settings ← Authorized domains ← Add domain** ← `اسم-المستخدم.github.io`

## ٣) قبل الورشة

1. افتح الرابط ← **لوحة المقدّم** ← سجّل الدخول.
2. **استيراد ملف JSON** ← اختر ملف الأسئلة (`workshop4-persistence-lateral.json`).
3. **ابدأ لعبة** ← اعرض الشاشة — اللاعبون يمسحون الـ QR ويكتبون أسماءهم فقط.
4. في النهاية: **تصدير النتائج (Excel)**. كل النتائج محفوظة أيضًا في تبويب **النتائج** و**اللاعبون**.

> جرّب لعبة قصيرة بجوالين قبل الورشة.
> لتفعيل التدريب المنفرد بعد الورشة: فعّل "متاح للتدريب" على الاختبار (سيكشف الإجابات للاعبين).
