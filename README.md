# PawJo — باوجو (النسخة الأولى)

## تطبيق على الموبايل (ملف APK)
GitHub بيبني الـ APK مع كل رفع على main (أو من Actions > Build APK > Run workflow).
نزّله من الموبايل من صفحة **Releases**.

لربط قاعدة البيانات: Settings > Secrets and variables > Actions > تبويب **Variables**، ضيف
`EXPO_PUBLIC_SUPABASE_URL` و `EXPO_PUBLIC_SUPABASE_ANON_KEY`، وبعدها شغّل البناء من جديد.

## التشغيل للتجربة على ويندوز
1. ثبّت Node.js (LTS) من nodejs.org، وتطبيق **Expo Go** على الموبايل.
2. اعمل مشروع مجاني على supabase.com، وبعدها:
   - SQL Editor: الصق محتوى `supabase/schema.sql` وشغّله مرة وحدة، وبعده `supabase/002_design.sql` ثم `supabase/003_filters_places.sql` ثم `supabase/004_messages_support.sql` ثم `supabase/005_security.sql` ثم `supabase/006_profiles_media.sql` ثم `supabase/007_chat_media_areas.sql` ثم `supabase/008_business_listings.sql` ثم `supabase/009_phone_accounts_types.sql` ثم `supabase/010_hardening.sql`.
   - Authentication > Providers > Phone: فعّلها، وحط بمزوّد الرسائل (Twilio) قيم شكلية، و**طفّي Confirm phone**. هيك التسجيل برقم الهاتف وكلمة مرور بدون رسائل SMS (الرقم ما بينفحص إنه إلك).
   - Authentication > Providers > Email: أقل طول لكلمة المرور 8 مع أحرف وأرقام. البريد اختياري، وإرسال رسائل التأكيد والاستعادة للناس بده SMTP خاص.
   - Project Settings > API: انسخ الرابط ومفتاح anon (مش service_role أبداً).
   - Authentication > Email Templates > Reset Password: ضيف `{{ .Token }}` بالرسالة، عشان رمز استعادة كلمة المرور.
3. انسخ `.env.example` باسم `.env` وحط القيمتين.
4. بموجه الأوامر داخل المجلد:
   ```
   npm install
   npx expo start
   ```
5. امسح رمز QR من Expo Go (الموبايل والكمبيوتر على نفس الواي فاي).
   أول مرة سكّر التطبيق وافتحه مرة ثانية عشان يتفعّل اتجاه العربي.

## مراجعة الإعلانات
Supabase > Table Editor > pets: غيّر `status` من `pending` إلى `approved` أو `rejected`.

## الموجود
ترحيب، تصفح كزائر، حساب بالإيميل (دخول، إنشاء، استعادة)، تبني (قائمة، بحث، فلاتر، تفاصيل،
إضافة بصورة، حذف)، تواصل واتساب للمسجلين، وضع ليلي.

## لسا
- دخول Google وApple (بدهم حسابات مطوّر ومفاتيح).
- السوق، المجتمع، المفقود، ملف الحيوان، لوحة التحكم.
- إشعار الرسائل والتطبيق مسكّر (بده مشروع Firebase ودالة سيرفر).
- الإنجليزية.
- قبل المتاجر: حذف الحساب (شرط من Apple وGoogle)، حظر مستخدم، ومراجعة قانونية للشروط.

## الشعار
`branding/` فيه SVG وPNG (ملوّن، أبيض، أسود، أفقي، رأسي، رمز). متتبّع آلياً من صورة لوحتك،
فقبل الطباعة خلّي مصمم ينظّف المنحنيات.

## معاينة بدون ربط
بدون مفاتيح Supabase بيعرض التطبيق أمثلة معلّمة «مثال». صور `assets/preview/` مقصوصة من صورة التصميم وبدقة قليلة: بدّلها بالأصلية قبل الإطلاق.
المحلات والعيادات بتنضاف من Table Editor > places.
بيانات المكان: `about` النبذة، `services` الخدمات، `hours` الدوام، `price_from` السعر، `maps_url` رابط خرائط، `lat` و`lng` للترتيب حسب القرب (من خرائط Google: كبسة طويلة على المكان وانسخ الرقمين).
البلاغات ورسائل الدعم بتوصل على جدول `reports`. إعلانات الشريط من جدول `ads` (`title`, `subtitle`, `image_url`, `link`، و`notify` = true ليطلع إشعار عرض لمن يفتح التطبيق).

## ملاحظات النسخة الحالية
- أصحاب المحلات يضيفون صوراً إذا وضعت معرّف حسابهم في عمود `places.owner`. أنواع الأماكن: `clinic`, `shop`, `training`, `service`.
- علامة الفيديو المائية تظهر داخل المشغّل فقط، وعلامة الصور مطبوعة في الملف.
- قبل النشر: محامٍ يراجع الشروط والخصوصية، وأضف اسم الجهة المسؤولة وبريد التواصل.
