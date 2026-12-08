# Al_3asr|TV — هوية بصرية

صورة البروفايل وغلاف فيسبوك وبانر يوتيوب لصفحة **Al_3asr|TV**، صفحة أخبار التاريخ والعلوم والثقافة. صُمّمت بالكود عبر [Remotion](https://www.remotion.dev).

Profile picture, Facebook cover and YouTube banner for **Al_3asr|TV**, a page about history, science and culture news, built as Remotion stills.

## الصور الجاهزة / Ready-to-upload images

| الملف | الاستخدام | المقاس |
|---|---|---|
| [`designs/al3asr-tv-profile-1080x1080.png`](designs/al3asr-tv-profile-1080x1080.png) | صورة البروفايل (فيسبوك + يوتيوب) | 1080×1080 |
| [`designs/al3asr-tv-facebook-cover-1640x624.png`](designs/al3asr-tv-facebook-cover-1640x624.png) | غلاف صفحة فيسبوك | 1640×624 |
| [`designs/al3asr-tv-youtube-banner-2560x1440.png`](designs/al3asr-tv-youtube-banner-2560x1440.png) | بانر قناة يوتيوب | 2560×1440 |

- صورة البروفايل مصمّمة لتُعرض داخل دائرة.
- بانر يوتيوب: الشعار والاسم والأقسام داخل المنطقة الآمنة 1546×423، فتظهر كاملة على الهاتف والحاسوب والتلفاز.
- غلاف فيسبوك: الشعار وأغلب الخريطة داخل الجزء الذي يظهر على الهاتف، والزاوية السفلى اليسرى فارغة لأن صورة البروفايل تغطيها على الحاسوب.

النسخة الأولى (الكتاب والجبال والسماء الليلية) موجودة في [`designs/v1/`](designs/v1/).

### نسخة Al_3asr Doc

نفس التصاميم باسم القناة **Al_3asr Doc**، مع «وثائقيات» بدل «أخبار» في سطر الأقسام. الملفات في [`designs/doc/`](designs/doc/):

| الملف | الاستخدام |
|---|---|
| [`al3asr-doc-profile-1080x1080.png`](designs/doc/al3asr-doc-profile-1080x1080.png) | صورة البروفايل |
| [`al3asr-doc-facebook-cover-1640x624.png`](designs/doc/al3asr-doc-facebook-cover-1640x624.png) | غلاف فيسبوك |
| [`al3asr-doc-youtube-banner-2560x1440.png`](designs/doc/al3asr-doc-youtube-banner-2560x1440.png) | بانر يوتيوب |

للتصدير: `npm run render:doc`.

### نسخة Al.Asr_Doc

نفس التصاميم باسم **Al.Asr_Doc**: النقطة والشرطة السفلية بالذهبي، و**Doc** على الشارة الذهبية. الملفات في [`designs/asrdoc/`](designs/asrdoc/):

| الملف | الاستخدام |
|---|---|
| [`al-asr-doc-profile-1080x1080.png`](designs/asrdoc/al-asr-doc-profile-1080x1080.png) | صورة البروفايل |
| [`al-asr-doc-facebook-cover-1640x624.png`](designs/asrdoc/al-asr-doc-facebook-cover-1640x624.png) | غلاف فيسبوك |
| [`al-asr-doc-youtube-banner-2560x1440.png`](designs/asrdoc/al-asr-doc-youtube-banner-2560x1440.png) | بانر يوتيوب |

للتصدير: `npm run render:asrdoc`.

## الفكرة / Concept

- **الشعار:**
  - كرة أرضية منقّطة بقاراتها الحقيقية ترمز إلى أخبار العالم.
  - مدار فيه إلكترون يرمز إلى العلوم.
  - كتاب مفتوح يرمز إلى التاريخ والثقافة، وهو مأخوذ من الشعار القديم.
- **الاسم:** `Al_3asr` بالكريمي، و`TV` على شارة ذهبية بأسلوب القنوات الإخبارية.
- **الأقسام:** أخبار • تاريخ • علوم • ثقافة، ولكل قسم أيقونة.
- **الأغلفة:** خريطة عالم منقّطة تضيء فيها مدن صنعت التاريخ والعلم، تربطها خطوط تشبه طرق المعرفة. المدن: فاس، قرطبة، تمبكتو، روما، أثينا، إسطنبول، القاهرة، دمشق، بغداد، سمرقند.
- **الألوان:** الكحلي والذهبي والكريمي من الهوية القديمة، مع لمسة فيروزية للعلوم.

## التعديل وإعادة التصدير / Editing and re-rendering

```bash
npm install
npm run studio   # معاينة وتعديل مباشر في المتصفح
npm run render   # تصدير الصور الثلاث إلى designs/
```

| الملف | المحتوى |
|---|---|
| `src/theme.ts` | الألوان والخطوط |
| `src/Brand.tsx` | كتابة الاسم `Al_3asr\|TV` وسطر الأقسام وأيقوناته |
| `src/GlobeEmblem.tsx` | الشعار (الكرة الأرضية والمدار والكتاب) |
| `src/WorldMap.tsx` | خريطة العالم والمدن والخطوط بينها |
| `src/Profile.tsx` و `src/Covers.tsx` | التصاميم الثلاثة |
| `src/v1/` | النسخة الأولى |

- لعرض حدود القص لكل منصة أضف `--props='{"guides":true}'` إلى أمر `remotion still`.
- نقاط الخريطة مولّدة من بيانات [world-atlas](https://github.com/topojson/world-atlas) بالأمر `node scripts/make-land-dots.mjs`.

**الخطوط:** Montserrat و Cairo و Reem Kufi، وكلها برخصة SIL Open Font License، وموجودة في `public/fonts/`.

## الريلز / Reels

### بركان تامبورا — الجزء 1

ريلز طولي (1080×1920، 57 ثانية) بنفس أسلوب ريلز «العاصفة الشمسية»: غلاف سريع، ثم دخول مباشر بالتاريخ «10 أبريل 1815»، وعنوان كبير، وترجمة أسفل الشاشة، وشارات ذهبية وحمراء، وانتقال سريع بين المشاهد.

| الملف | المحتوى |
|---|---|
| [`designs/reels/tambora-part1.mp4`](designs/reels/tambora-part1.mp4) | الفيديو مع المؤثرات الصوتية، دون تعليق |
| [`designs/reels/tambora-part1-cover.png`](designs/reels/tambora-part1-cover.png) | صورة الغلاف |
| [`designs/reels/tambora-part1-script.md`](designs/reels/tambora-part1-script.md) | نص التعليق الصوتي بالتوقيت، مع العنوان والوصف والمصادر |

- النص ومدة كل جملة في `src/reels/tambora/script.json`. عدّلهما ثم أعد التصدير.
- المشاهد المتحركة في `src/reels/tambora/scenes.tsx`، وعناصر الكتابة (العنوان والترجمة والشارات) في `src/reels/ui.tsx`.
- المؤثرات الصوتية تُولَّد بالأمر `npm run sfx:tambora`، ثم يُصدَّر الفيديو بالأمر `npm run render:reel:tambora`.

### فيديو تعريفي بالصفحة (إنستغرام وفيسبوك)

ريلز طولي (16.5 ثانية) بأسلوب «هاتف ثلاثي الأبعاد ← شعار هولوغرام ← كلمات متحركة ← شعار»:

1. هاتف يستدير ويعرض صفحة `al.asr_doc` بإحصائياتها وسيرتها، ثم تغوص الكاميرا داخل الشاشة.
2. الكرة الأرضية تخرج من الشاشة كهولوغرام.
3. مكعب يدور بالشعار، وحوله كلمات تدور.
4. كلمات السيرة على خلفية بيضاء: «كل حقيقة وراءها قصة… وكل قصة تخفي أسراراً».
5. عناوين المنشورات على خلفية سوداء: «ذاكرتك تكذب عليك!»، «الاتفاق السري»، «MH370»، «آخر إنسان على الأرض»، «ماذا لو اتّحد المغرب العربي؟».
6. الخاتمة: الشعار، و«Science | History | Psychology»، وإنستغرام وفيسبوك ويوتيوب.

| الملف | المحتوى |
|---|---|
| [`designs/promo/al-asr-doc-page-promo.mp4`](designs/promo/al-asr-doc-page-promo.mp4) | الفيديو مع إيقاع موسيقي مؤقت |
| `src/promo/profile.json` | بيانات الصفحة: الاسم، والإحصائيات، والسيرة، والمنشورات. أضف `"image"` لكل منشور ليظهر غلافه الحقيقي |
| `src/promo/PagePromo.tsx` | المشاهد والكلمات وتوقيتها |

- الموسيقى المؤقتة تُولَّد بالأمر `npm run beat:promo`، ويمكن استبدالها بأغنية في `public/audio/promo-beat.wav`.
- للتصدير: `npm run render:promo`.

### من اسم إلى شعار (Name to logo)

ريلز طولي (29 ثانية) بأسلوب فيديوهات «خدع تصميم الشعارات»: مؤشر داخل برنامج تصميم يحوّل اسم الصفحة إلى خمسة شعارات، ثم يظهر الشعار الحقيقي:

1. **asr** (Playfair Display): جوف حرف a يصبح كرة أرضية بحلقة مدار.
2. **عصر** (Lalezar): جوف حرف ص يصبح عيناً تتحرك وترمش.
3. **DOC** (Montserrat): حرف O يصبح بكرة فيلم تدور.
4. **asr** (Anton): حرف s يذوب ويصبح ساعة رملية يسيل رملها.
5. **Al.Asr_Doc**: النقطة تصبح الكرة الأرضية، والشرطة السفلية تصبح الكتاب، ثم يظهر الشعار بألوانه.

| الملف | المحتوى |
|---|---|
| [`designs/logo-reel/al-asr-doc-name-to-logo.mp4`](designs/logo-reel/al-asr-doc-name-to-logo.mp4) | الفيديو مع الموسيقى والمؤثرات |
| `src/logos/LogoReel.tsx` | المشاهد الخمسة والخاتمة |
| `src/logos/words.json` | أشكال الحروف الحقيقية، مستخرجة من الخطوط في `assets/word-fonts/` بالأمر `npm run outlines:logos` |
| `src/logos/cues.json` | أوقات النقرات والمؤثرات، يقرؤها الفيديو والصوت معاً |

- الصوت يُولَّد بالأمر `npm run sfx:logos`.
- للتصدير: `npm run render:logos`.
- الخطوط المستعملة كلها برخصة SIL Open Font License.
