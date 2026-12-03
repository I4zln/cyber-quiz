<div dir="rtl">

# ⚙️ الإعداد من الصفر (مرة واحدة)

> هذا الملف لمن يريد نسخة جديدة من المشروع. النسخة الحالية جاهزة على **https://i4zln.github.io/cyber-quiz/**

## ١) Firebase: قاعدة البيانات (٥ دقائق)

1. افتح https://console.firebase.google.com واضغط **Add project**. اختر اسمًا مثل `cyber-quiz`، أوقف Google Analytics، ثم اضغط Create.
2. افتح **Build ← Realtime Database ← Create database**. اختر الموقع (مثلًا Belgium)، ثم **Start in locked mode**.
3. في تبويب **Rules**: احذف الموجود، والصق محتوى ملف `database.rules.json` كاملًا، ثم اضغط **Publish**.
4. افتح **Build ← Authentication ← Get started ← Sign-in method**، وفعّل **Anonymous** و**Email/Password**.
5. من **Authentication ← Users ← Add user**: أضف بريد وكلمة مرور لكل مقدّم، وانسخ الـ **User UID** لكل واحد.
   > البريد لا يلزم أن يكون حقيقيًا (مثل `leader@cyber-quiz.team`)، فـ Firebase لا يرسل له شيئًا.
6. من **Realtime Database ← Data**: اضغط **+** بجانب الجذر، وأضف Key اسمه `admins`. داخله أضف Key بالـ UID و Value بقيمة `true`، وكرّرها لكل مقدّم.
7. من ⚙️ **Project settings ← General ← Your apps**، اضغط أيقونة الويب `</>` وسجّل التطبيق، ثم انسخ القيم إلى ملف `firebase-config.js`.
   تجد `databaseURL` أعلى صفحة Realtime Database.

## ٢) GitHub Pages: الرابط (٣ دقائق)

1. أنشئ مستودعًا **Public** جديدًا، مثلًا `cyber-quiz`.
2. ارفع كل محتوى هذا المجلد (بما فيه مجلد `js`).
3. من **Settings ← Pages** اختر Branch `main` و `(root)`، ثم Save. بعد دقيقة يعمل الرابط: `https://اسم-المستخدم.github.io/cyber-quiz/`
4. في Firebase افتح **Authentication ← Settings ← Authorized domains ← Add domain**، وأضف `اسم-المستخدم.github.io`.

## ٣) رابط المقدّم السري

لوحة المقدّم ليس لها زر، وتفتح فقط بالرابط `https://…/cyber-quiz/#الرمز-السري`.
الكود لا يحفظ الرمز نفسه، بل بصمته (SHA-256) في `HOST_KEY` داخل `js/main.js`.

**لتغيير الرمز:**

```bash
node -e "console.log(require('crypto').createHash('sha256').update('host-رمزك-الجديد').digest('hex'))"
```

ضع الناتج مكان قيمة `HOST_KEY`، ثم ارفع الملف. الرابط الجديد يصير `…/cyber-quiz/#host-رمزك-الجديد`.

> الرابط السري يخفي الصفحة فقط. الحماية الفعلية هي تسجيل الدخول وقائمة `admins` في قاعدة البيانات.

## ٤) قبل الورشة

1. افتح رابط المقدّم السري وسجّل الدخول.
2. اضغط **استيراد ملف JSON** واختر ملف الأسئلة.
3. اضغط **ابدأ لعبة** واعرض الشاشة. المشاركون يمسحون الـ QR ويكتبون أسماءهم الثلاثية.
4. في النهاية اضغط **تصدير النتائج (Excel)**. كل النتائج محفوظة أيضًا في تبويبي **النتائج** و**اللاعبون**.

> 💡 جرّب لعبة قصيرة بجوالين قبل الورشة.

</div>
