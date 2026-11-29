# زاولو — Zawelo

> زاولو — احجز مكانك بسهولة.  
> Zawelo — Book your next stay.

موقع زاولو، مبني بمطابقة بصرية دقيقة لتصميم [Grand Kush Hotel](https://grandkush-eg.com/ar) مع استبدال البراند والبيانات ببيانات زاولو. المشروع مستقل تماماً ومجهز للرفع على GitHub.

## الحالة الحالية

- ✅ Next.js 16.4.6 + React 19.3 (App Router).
- ✅ 8 لغات: `ar`, `en`, `fr`, `de`, `es`, `it`, `ru`, `zh` — صفحات ثابتة لكل لغة، مع إعادة كتابة `/` إلى `/ar`.
- ✅ الصفحة الرئيسية كاملة: هيرو 6 شرائح (أولها فيديو زاولو التسويقي)، شريط حجز، الغرف، الباقات، لماذا زاولو، الرحلات، المعرض، التقييمات، العروض، الموقع، النشرة، الفوتر.
- ✅ 7 صفحات هيدر + 24 صفحة تفاصيل (12 غرفة + 11 رحلة + برنامج) + 7 صفحات خدمات/سياسات (`booking`, `account/login`, `my-booking`, `faq`, `privacy`, `terms`, `cancellation-policy`) في كل لغة، مأخوذة من النسخ المترجمة الحقيقية للموقع المرجعي.
- ✅ الـ `lang` و`dir` وmetadata وJSON-LD ورسائل واتساب والعناوين متكيفة مع كل لغة.
- ✅ الـ CSS الأصلي والخطوط والصور والفيديو محفوظة محلياً (لا اعتماد على شبكة خارجية وقت التشغيل).
- ✅ تفاعلات أساسية: القائمة الجانبية، الهيرو، عدّاد الليالي، فلاتر الرحلات، ساعة القاهرة، لايت بوكس المعرض، ويدجت التواصل.
- ✅ بناء إنتاجي ناجح (`npm run build` — 321 صفحة ثابتة +routes ديناميكية للحجز/الأدمن) وصفر أخطاء hydration/console عند التشغيل.
- ✅ Vercel Analytics مدمج في `app/[lang]/layout.js`.
- ✅ حجز عميل كامل (5 خطوات) + إدارة حجز + لوحة أدمن محمية، مدعومة بـ Supabase.
- ✅ نشر تلقائي عبر GitHub Actions على `main`.

## التشغيل

```powershell
npm install
npm run dev
```

افتح <http://localhost:3000>. للبناء:

```powershell
npm run build
npm start
```

## البنية

| المسار | الغرض |
|---|---|
| `app/[lang]/layout.js` | الـ root layout لكل لغة: `lang`/`dir`، البيانات الوصفية، JSON-LD، تحميل الـ CSS والـ JS |
| `app/[lang]/[[...slug]]/page.js` | كل مسارات اللغة (الرئيسية + الهيدر + التفاصيل) |
| `proxy.js` | إعادة كتابة `/` إلى `/ar` مع إبقاء كل المسارات تحت `[lang]` |
| `app/styles/*.css` | الـ CSS الأصلي المنسوخ من الموقع المرجعي (مع إعادة توجيه الخطوط إلى `/fonts`) |
| `lib/content.js` | إعدادات المسارات واللغات والشعارات مولّدة آلياً |
| `lib/locales/*.js` | markup الصفحات بعد تنظيفه واستبدال البراند — مولّد آلياً |
| `public/` | الصور، الفيديو، الخطوط، شارات البراند، `site.js` و`contact.js` |
| `reference/home.html`, `reference/pages/**`, `reference/locales/**` | نسخ خام من الصفحات المرجعية للرجوع إليها |
| `config/contact.json` | مصدر واحد لبيانات التواصل والعنوان والإحداثيات |
| `tools/site_content.py` | قواعد استبدال البراند والبيانات والشعارات (مشتركة بين أدوات البناء) |
| `tools/build_locales.py` | المولّد الأساسي: يجلب صفحات اللغات، ينظّفها، ويولّد `lib/**` و`app/styles` و`public/contact.js` |
| `tools/fetch_reference.py`, `tools/build_home.py`, `tools/build_pages.py`, `tools/build_details.py` | أدوات تحديث المرجع العربي القديمة (احتفظنا بها كمساعدات) |
| `tools/verify_contact.py` | فحص عدم بقاء بيانات مرجعية قديمة وفحص الشعارات |

> ملفات `lib/**` و`app/styles/` و`public/contact.js` مولّدة؛ لا تعدّلها يدوياً. عدّل `config/contact.json` أو `tools/site_content.py` ثم شغّل:
>
> ```powershell
> npm run build:locales
> npm run verify:contact
> npm run build
> ```

## مطابقة التصميم

تمت مطابقة القيم المحسوبة للعناصر الرئيسية (الخطوط، الأحجام، الألوان، الأبعاد، عدد البطاقات والشرائح) بين الموقع الحي والنسخة المحلية. مثال عند عرض 912×688:

| العنصر | المرجع | زاولو |
|---|---|---|
| طول الهيرو | 1080px | 1080px |
| طول قسم الغرف | 1042px | 1042px |
| طول قسم الرحلات | 3725px | ~3690px* |
| عدد شرائح الهيرو / الغرف / الرحلات / صور المعرض | 5 / 12 / 11 / 12 | 6 / 12 / 11 / 12 |

\* زيادة شريحة الهيرو مقصودة (فيديو زاولو التسويقي). باقي الفروق الصغيرة ناتجة عن تغيير نصوص البراند/البريد، لا عن اختلاف التنسيق.

## استبدال البراند وبيانات التواصل

- `فندق جراند كوش` / `جراند كوش` → `زاولو`
- `Grand Kush` / `KUSH HOTEL` → `Zawelo` / `ZAWELO`
- شعار اللوجو الداخلي: `كوش` → `زاولو`
- الشعار في `metadata` والفوتر وJSON-LD:
  - العربية: `زاولو — احجز مكانك بسهولة.`
  - الإنجليزية: `Zawelo — Book your next stay.`
  - بقية اللغات: ترجمة مباشرة بنفس الشكل.

بيانات التواصل الحقيقية في **`config/contact.json`** (مصدر واحد):

| الحقل | القيمة |
|---|---|
| الهاتف | `01066094050` (`tel:+201066094050`) |
| واتساب | `https://wa.me/201066094050` |
| البريد | `3mcodesoftwaresolutions@gmail.com` |
| فيسبوك | `https://www.facebook.com/MrMustafaHussin` |
| العنوان | `5-26 شارع محمد سالم، الطالبية القبلية، الطالبية، الجيزة 12553` |
| الإحداثيات | `29.9976872, 31.1767328` |

الملف ده بيُستخدم في `tools/build_locales.py` (يولّد `public/contact.js` وJSON-LD)، و`public/site.js` يقرأه في لوحة المساعدة. عدّل الملف ثم شغّل `npm run build:locales`.

اتحدّث كمان: عنوان قسم الموقع في كل لغة، رابط «افتح في خرائط جوجل»، رابط العنوان في الفوتر، والـ iframe بتاع الخريطة.

> **تنبيه قبل النشر:** نصوص الوصف اللي بتقول «على بعد دقائق من المتحف المصري الكبير» و«في قلب منطقة الهرم» ما زالت من الموقع المرجعي؛ بدّلها لو العنوان الجديد مش مناسب. كمان الأسعار والتقييمات لسه مؤقتة. رابط تيك توك القديم اتشال لأنه كان حساب جراند كوش. الصور والخطوط والـ CSS منسوخة من الموقع المرجعي؛ بدّلها بأصول مرخّصة لزاولو قبل الإطلاق التجاري.

## الرفع على GitHub

المستودع العام: <https://github.com/3m-code-software/zawelo> — الفرع `main`.

```powershell
git add .
git commit -m "Add 7 localized routes"
git push origin main
```

`.next` و`node_modules` مستبعدان عبر `.gitignore`.

## النشر على Vercel و CI

المشروع بيُستورد على Vercel كـ **Next.js**:

- Build Command: `npm run build`
- Output Directory: `.next`
- Framework Preset: `Next.js`

بعد الاستيراد فعّل **Web Analytics** من: Project → Settings → Analytics.

النشر التلقائي شغال عبر `.github/workflows/deploy.yml` (GitHub Actions) لأن المستودع عام وVercel CI المدمج مش مدعوم للمستودعات العامة. محتاج 3 أسرار في GitHub → Settings → Secrets and variables → Actions:

| Secret | المصدر |
|---|---|
| `VERCEL_TOKEN` | Vercel → Account Settings → Tokens |
| `VERCEL_ORG_ID` | Vercel Team Settings → General → Team ID (أو من `.vercel/project.json`) |
| `VERCEL_PROJECT_ID` | Vercel Project → Settings → General → Project ID |

أي push على `main` بينشر الإنتاج. كمان ممكن تشغّله يدوياً من Actions → **Deploy to Vercel** → **Run workflow**.

فيديو الهيرو التسويقي موجود في `public/videos/hero/zawelo-marketing-bg.mp4` (نسخة muted/loop من الفيديو الأصلي في `public/videos/marketing/`). التعديل بيتعمل في `tools/site_content.py` مش في الملفات المولّدة.

## الحجز والإدارة (Supabase)

العميل يمشي كالتالي: التواريخ/عدد الأشخاص ← اختيار الغرفة (أو «رحلة فقط») ← الرحلات الإضافية ← البيانات ← المراجعة والإرسال. بعد الإرسال يظهر فوراً رقم مرجعي `ZW-XXXXXX` ورابط واتساب ورابط «إدارة حجزي». صفحة `my-booking` بتطلب الرقم + البريد، وتعرض الحالة، وتسمح بالإلغاء المجاني حتى 24 ساعة قبل الوصول؛ بعد كده لازم العميل يتواصل مع الفريق عبر واتساب.
المسئولون يفتحوا `/admin` ويسجّلوا بحساب Supabase Auth (إيميل/كلمة مرور) مرتبط بـ `admin_profiles` مع دور وصلاحيات، ثم يشوفوا الطلبات ويراجعوا/يؤكدوا/يرفضوا ويكتبوا ملاحظات داخلية. كل تغيير حالة بيسجّل في `booking_events` وبيبعت تنبيه تليجرام لو المتغيرات مضبوطة.

الملفات الأساسية:

| المسار | الغرض |
|---|---|
| `supabase/schema.sql` | جداول `bookings` / `booking_trips` / `booking_events` مع RLS |
| `tools/apply_schema.mjs` | تطبيق الـ schema على قاعدة Supabase (`npm run db:migrate`) |
| `tools/build_booking_data.py` | يولّد `public/booking-data.js` و`lib/pricing.json` من صفحات اللغات |
| `lib/server/**` | محادثة Supabase، تحقق/تسعير، صلاحية الأدمن، التنبيهات |
| `app/api/**` | endpoints الحجز/البحث/الإلغاء/المتاحية/الأدمن |
| `public/booking.js`, `public/admin.js` | واجهة العميل ولوحة الأدمن |

الأسعار بيتحسبوا على السيرفر من `lib/pricing.json` (مولّد من الأسعار المعروضة)، مش من المتصفح. التوافر بيمنع حجز تواريخ متداخلة مع الطلبات `pending`/`confirmed`.

### متغيرات البيئة المطلوبة

انسخ `.env.example` إلى `.env.local` أو شغّل `npx vercel env pull .env.local --yes`. المتغيرات المطلوبة: `SUPABASE_URL`، `SUPABASE_SERVICE_ROLE_KEY`، `NEXT_PUBLIC_SUPABASE_URL`، `NEXT_PUBLIC_SUPABASE_ANON_KEY`، `POSTGRES_URL` (للهجرة). الاختيارية: `ADMIN_BOOTSTRAP_EMAIL`، `TELEGRAM_BOT_TOKEN`، `TELEGRAM_ADMIN_CHAT_ID`، `TELEGRAM_WEBHOOK_SECRET`، `UPSTASH_REDIS_REST_URL`، `UPSTASH_REDIS_REST_TOKEN`.
بعد أول سحب للمتغيرات طبّق الجداول مرة واحدة:

```powershell
npm run db:migrate
```

> **Admin Auth**: تسجيل دخول الأدمن يتم عبر Supabase Auth. عيّن `ADMIN_BOOTSTRAP_EMAIL` مؤقتًا لأول مالك، ثم أضف الفريق من تبويب Team & Roles داخل `/admin`.

### بوت تليجرام الأدمن

البوت `@zawelo_notify_bot` بيعمل دورين:

1. **إشعارات**: أي حجز جديد/إلغاء/تغيير حالة يوصل رسالة للفريق.
2. **تحكم أدمن تفاعلي** عبر webhook: أزرار تأكيد/رفض/إلغاء/إرجاع لمعلق، وأوامر `/pending`, `/latest`, `/booking ZW-XXXXXX`, `/confirm|/reject|/cancel ZW-XXXXXX`, `/note ZW-XXXXXX`.

الأمان: endpoint `/api/telegram/webhook` بيتحقق من `TELEGRAM_WEBHOOK_SECRET` في header `x-telegram-bot-api-secret-token`، ويقبل فقط chat IDs المصرح بها. الصلاحيات تدعم أدوار: `admin` و`operator` (تعديل حالة/ملاحظة) و`viewer` (عرض فقط) عبر `TELEGRAM_ADMIN_ROLES="id:admin,id:viewer"`. لو `TELEGRAM_ADMIN_ROLES` مش موجود، النظام يرجع لـ `TELEGRAM_ADMIN_CHAT_IDS` ويعتبر أول ID أدمن والباقي operators. تحديثات Telegram المكررة (`update_id`) يتم تجاهلها (idempotency). تغيير الحالة يعيد استخدام نفس منطق `setBookingStatus` المستخدم من لوحة الأدمن.

متغيرات مطلوبة للبوت التفاعلي:

```env
TELEGRAM_BOT_TOKEN=
TELEGRAM_ADMIN_CHAT_ID=
TELEGRAM_ADMIN_CHAT_IDS=6159788913
# اختياري: أدوار متعددة. viewer = عرض فقط، operator/admin = تعديل.
TELEGRAM_ADMIN_ROLES=6159788913:admin,123456789:viewer
TELEGRAM_WEBHOOK_SECRET=<random-secret>
```

بعد النشر اضبط webhook:

```powershell
$body = @{ url = "https://zawelo.vercel.app/api/telegram/webhook"; secret_token = $env:TELEGRAM_WEBHOOK_SECRET; allowed_updates = @("message","callback_query") } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot$env:TELEGRAM_BOT_TOKEN/setWebhook" -ContentType "application/json" -Body $body
```

> البوت لا ينشئ حجوزات منفصلة؛ كل تغيير حالة يمر عبر نفس مسار قاعدة البيانات/الأحداث/الإشعارات. واجهة الضيوف تظل الموقع/واتساب.

### المرحلة 4: المدفوعات والإشعارات والتقارير

- الإيصالات تُرفع من صفحة «إدارة الحجز» عبر `POST /api/bookings/[reference]/payment` (مرجع + بريد + ملف؛ الحد 6MB). الأدمن يراجعها من تفاصيل الحجز عبر `PATCH /api/admin/bookings/[reference]/payment`. الملفات في bucket خاص `booking-receipts` والروابط signed.
- العميل يحصل على رمز QR مرتبط برقم الحجز عبر `GET /api/bookings/[reference]/qr?email=...`، وإشعارات تلقائية/يدوية عبر `booking_notifications` و`POST /api/admin/bookings/[reference]/notify`.
- المتغيرات الاختيارية: `RESEND_API_KEY`, `EMAIL_FROM`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `AUTO_NOTIFY_CHANNELS`, `NEXT_PUBLIC_SITE_URL`. لو مفيش provider، الإشعار يتسجل كـ `skipped` مع رابط بديل (mailto / wa.me) بدل ما يفشل الطلب.
- تبويب «Reports» في `/admin` يعرض الإجماليات، المتحصل والمتبقي (`outstanding`)، الحجوزات القادمة وأكثر الغرف، وموجز المدفوعات. لوحة الأدمن تدعم تبديل العربية/الإنجليزية مع RTL كامل، ويُحفظ الاختيار في `localStorage`.
