# CL-3 — Barcha sahnalar vizual QA hisoboti

Sana: 2026-12-14 · Brauzer: headless Chrome (puppeteer-core, ANGLE/SwiftShader — dasturiy GPU), 1280 × 760, dev server `localhost:3030`.
Usul: `openScene(id)` → 2,5 s → screenshot **Real**; so'ng `setMode('he')` + `setClip({on:true, axis:'z', pos:0})` → 2,5 s → screenshot
**H&E + kesim** (virtual preparat paneli bilan). Uchburchaklar: `window.__engine.renderer.info.render.triangles` (oxirgi kadr; H&E da
off-screen preparat va qopqoq ham hisobga kiradi). Konsol: `pageerror`, `console.error` va `console.warn` yig'ildi.

AI.md AG-3 vazifasining eng kam qismi shu yerda bajarildi (Real va H&E). Sxema rejimi, iPad va telefon o'lchamlari — pastdagi "iPad va telefon" bo'limida.
FPS o'lchanmadi: SwiftShader dasturiy render, haqiqiy GPU raqamini bermaydi.

## Natijalar

| Sahna | Real | H&E + kesim | Uchburchak (Real / H&E) | Konsol | Izoh |
|---|---|---|---|---|---|
| **S0-bulbus** — Ko'z olmasi (meridional kesma) | ![](CL-3-S0-bulbus-real.jpg) | ![](CL-3-S0-bulbus-he.jpg) | 33 816 / 101 492 | ✅ 0 |  |
| **S1-cornea** — Shox parda va limb | ![](CL-3-S1-cornea-real.jpg) | ![](CL-3-S1-cornea-he.jpg) | 51 316 / 143 452 | ✅ 0 | kesimda chapda epiteliy namunasi bloki ham ko'rinadi (sahnaning bir qismi) |
| **S1-uvea** — Tomirli parda (uvea) | ![](CL-3-S1-uvea-real.jpg) | ![](CL-3-S1-uvea-he.jpg) | 28 088 / 61 136 | ✅ 0 | z-kesim iris yuzasiga parallel — preparat tangensial (stroma dog'li); iris qavatlari uchun **X** o'qi yaxshiroq |
| **S1-lens** — Gavhar va Sinn bog'lami | ![](CL-3-S1-lens-real.jpg) | ![](CL-3-S1-lens-he.jpg) | 55 740 / 128 650 | ✅ 0 |  |
| **S2-retina** — To'r parda: 10 qavat | ![](CL-3-S2-retina-real.jpg) | ![](CL-3-S2-retina-he.jpg) | 106 080 / 264 320 | ✅ 0 | eng og'ir sahnalardan biri; H&E preparat atlas 131-rasmga mos |
| **S2-fovea** — Sariq dog' va ko'r dog' | ![](CL-3-S2-fovea-real.jpg) | ![](CL-3-S2-fovea-he.jpg) | 122 344 / 293 280 | ✅ 0 | CL-3: disk ostidagi ~30 mkm oq chiziq tuzatildi (lamina −25 dan boshlanadi, kanal to'liq kenglikda) |
| **S3-photoreceptor** — Tayoqcha va kolbacha | ![](CL-3-S3-photoreceptor-real.jpg) | ![](CL-3-S3-photoreceptor-he.jpg) | 31 100 / 93 342 | ✅ 0 | CL-3: `frame` ko'tarildi — animatsiya izohi endi pedikulani yopmaydi |
| **S1-adnexa** — Qovoq va ko'z yoshi apparati | ![](CL-3-S1-adnexa-real.jpg) | ![](CL-3-S1-adnexa-he.jpg) | 52 144 / 138 758 | ✅ 0 |  |
| **S0-development** — Ko'z taraqqiyoti | ![](CL-3-S0-development-real.jpg) | ![](CL-3-S0-development-he.jpg) | 228 / 690 | ✅ 0 | sxematik sahna (3 bosqich slayder), kam poligonli — kutilgan |

Jami: **9/9 sahna ochildi, konsolda 0 xato / 0 ogohlantirish.** Eng og'ir kadr — S2-fovea H&E (≈293 ming uchburchak).

## Viktorina: `order-layers` (CL-2 da brauzerda ko'rilmagan edi)

S1-cornea → Viktorina → "Shu sahna". Sessiyada `order-layers` savoli chiqquncha boshqa savollarga javob berildi, so'ng:

- Savol: `cx1-018` — «To‘xtayev tasnifiga ko‘ra irisning besh qavatini oldindan orqaga tartiblang.»
- Ro'yxat **↑** tugmalari bilan `quiz.json` dagi to'g'ri tartibga keltirildi: Oldingi epiteliy → Tashqi chegaralovchi qavat → Tomirli qavat → Ichki chegaralovchi qavat → Orqa pigment epiteliy — ✅
- "Tekshirish" → `quiz-verdict ok`, har bir qator: ok, ok, ok, ok, ok — ✅
- Konsol: ✅ 0 xato

| Oldin | Keyin |
|---|---|
| ![](CL-3-quiz-order-before.jpg) | ![](CL-3-quiz-order-after.jpg) |

## Kuzatuvlar (kichik, taqdimotga to'sqinlik qilmaydi)

1. S1-uvea: standart Z kesim irisni tekisligi bo'ylab kesadi — preparat qavatlarni emas, stromani ko'rsatadi. Taqdimotda X o'qini tanlang.
   **Yopildi (2026-12-15, CL): Z standart qoldirildi.** X va Z solishtirildi: X irisni radial kesadi (stroma + orqa pigment epiteliysi), lekin
   faqat ~14× zoomda ko'rinadi, ochilganda preparat deyarli bo'sh, kiprikli tana va xorioideya bloklari esa kesimga tushmaydi. Z da ikkala blok
   profilda to'liq ko'rinadi. Iris qavatlari uchun X tugmasi + zoom qo'lda. Kontrakt va kod o'zgarmadi.

   | Z (standart) | X | X, ~14× zoom |
   |---|---|---|
   | ![](CL-4-uvea-z.jpg) | ![](CL-4-uvea-x.jpg) | ![](CL-4-uvea-x-zoom.jpg) |
2. H&E rejimida masshtab chizg'ichi oynasi preparat paneliga yaqin turadi (S1-uvea, S1-adnexa) — kosmetik.

## iPad va telefon (CL-3, 2-qism)

Headless Chrome sensorli qurilma emulyatsiyasi bilan (`isMobile`, `hasTouch`, iOS user-agent, `pointer: coarse`):
**telefon** 390 × 844, **iPad tik** 820 × 1180, **iPad yotiq** 1180 × 820. Har o'lchamda 9 sahna × (Real, Sxema) va
S2-retina'da 5 ta UI holati: Inspector + galereya, H&E preparat, viktorina, manbalar farqi, demo. Avtomatik o'lchandi:
UI panellarining ustma-ust tushishi, ekrandan chiqishi, gorizontal skroll, 32 px dan kichik tugmalar, konsol.

| O'lcham | Konsol | Panellar ustma-ust / ekrandan tashqarida | Gorizontal skroll | Rasmlar |
|---|---|---|---|---|
| Telefon 390 × 844 | ✅ 0 | ✅ 0 / 0 | ✅ yo'q | ![](CL-3-m-phone-scenes.jpg) ![](CL-3-m-phone-ui.jpg) |
| iPad tik 820 × 1180 | ✅ 0 | ✅ 0 / 0 | ✅ yo'q | ![](CL-3-m-ipad-portrait.jpg) |
| iPad yotiq 1180 × 820 | ✅ 0 | ✅ 0 / 0 | ✅ yo'q | ![](CL-3-m-ipad-landscape.jpg) |

Sxema rejimi 9/9 sahnada to'g'ri (telefon rasmining 2-qatori).

**Topilgan va tuzatilgan (CL, umumiy engine/UI):**

1. **Tik ekranda sahnalar yonidan kesilardi** (telefon va iPad tik: S0-bulbus, S1-cornea, S1-uvea, S1-lens, S2-fovea; S1-adnexa qisman).
   Sabab: `frame` lar 1280 × 760 desktop uchun yozilgan, kamera esa ekran nisbatini hisobga olmasdi. Tuzatish: `Engine.framePose()` sahna qutisini
   desktop nisbatida proyeksiya qiladi va tor ekranda kamerani nishon bo'ylab orqaga suradi. Natijada desktopdagi gorizontal qamrov saqlanadi.
   Desktop (nisbat ≥ 1,68) o'zgarmaydi, tor modellar (S3-photoreceptor, S2-retina) deyarli o'zgarmaydi. Ko'rinishni tiklash (⟳) ham shu
   pozitsiyaga qaytadi. Sahnalarning `frame` lariga tegilmadi.
2. **Kichik tugmalar:** Real/H&E/Sxema, til tugmalari va X/Y/Z 30 px, preparat zoom 28 px, viktorina ↑/↓ va demo ■ 30 px edi. `@media (pointer: coarse)` da
   ular 36 px ga kattalashtirildi. Telefonda header sig'ishi uchun gorizontal padding kamaytirildi (360 px da ham 24 px zaxira bor).
   Qolgan "kichik" elementlar keng matnli havolalar (~237 × 22) va qisqargan breadcrumb bo'lagi — bosish uchun yetarli.
3. **Manbalar farqi** kirish matnida "(Ross, Junqueira)" yozilgan edi, kontentda esa faqat Ross 8e ishlatilgan. Matn "(Ross 8e)" ga to'g'rilandi.

**Sahnalarga xos muammo topilmadi** — CX va AG uchun yangi vazifa yo'q. Tavsiya (kontrakt o'zgarishi talab qilinadi, shuning uchun qilinmadi):
sahna o'zining standart kesim o'qini bera olsa, S1-uvea uchun X qo'yiladi. → 2026-12-15 tekshirildi, Z qoldirildi (yuqoridagi "Kuzatuvlar" 1-band).
FPS o'lchanmadi (dasturiy GPU). Haqiqiy iPhone yoki iPad'da qo'lda bir marta ochib ko'rish tavsiya etiladi.
---

# AG-3 — To'liq vizual QA qo'shimchasi (Sxema, iPad/telefon, FPS, picking va o'zbekcha matn)

Sana: 2026-12-14 · Brauzer: headless Chrome (ANGLE Metal hardware GPU — Apple M4), dev server `localhost:3031` (`ag/AG-3`).
CL-3 da qamrab olinmagan barcha AG-3 bandlari bajarildi: 9/9 sahna **Sxema** rejimi, **FPS** o'lchovi, **bosib bo'lmaydigan mesh'lar** auditi, **iPad (768×1024)** va **telefon (390×844)** ko'rinishlari hamda **o'zbekcha matn** tekshiruvi.

## 1. Barcha 9 sahna — Sxema rejimi, FPS va picking auditi

Kontakt varag'i (9/9 sahna Sxema rejimida, `1280×760`):

![](AG-3-schema-sheet.jpg)

| Sahna | FPS (Apple M4 Metal) | Uchburchak (Sxema) | Draw calls | Bosiladigan mesh'lar | Bosib bo'lmaydigan (`sid`siz) | Noma'lum `sid` | Konsol |
|---|---:|---:|---:|---:|---:|---:|---|
| `S0-bulbus` | **60** | 33 816 | 22 | 22 / 22 | **0** | 0 | ✅ 0 |
| `S1-cornea` | **60** | 51 316 | 26 | 25 / 25 | **0** | 0 | ✅ 0 |
| `S1-uvea` | **60** | 28 088 | 22 | 22 / 22 | **0** | 0 | ✅ 0 |
| `S1-lens` | **60** | 55 740 | 18 | 18 / 18 | **0** | 0 | ✅ 0 |
| `S2-retina` | **60** | 106 080 | 53 | 48 / 48 | **0** | 0 | ✅ 0 |
| `S2-fovea` | **61** | 122 344 | 23 | 23 / 23 | **0** | 0 | ✅ 0 |
| `S3-photoreceptor` | **60** | 31 100 | 21 | 21 / 21 | **0** | 0 | ✅ 0 |
| `S1-adnexa` | **60** | 52 144 | 42 | 42 / 42 | **0** | 0 | ✅ 0 |
| `S0-development` | **60** | 228 | 3 | 8 / 8 | **0** | 0 | ✅ 0 |

- **FPS mezoni (`≥ 50 fps`):** 9/9 sahnada **60 fps** (VSync chegarasi) — ✅ o'tdi.
- **Uchburchaklar byudjeti (`≤ 150k`):** barcha 9 sahna Real/Sxema rejimida `≤ 122 344` uchburchak — ✅ o'tdi.
- **Bosib bo'lmaydigan mesh'lar ro'yxati:** **`0` ta** (`229 / 229` asosiy mesh `userData.sid` ga ega va barcha `sid` lar `content/registry.json` da mavjud; faqat `userData.helper` yordamchi obyektlar picking'dan chiqarilgan).

## 2. iPad (`768×1024`) va telefon (`390×844`) tekshiruvi

> **CL ko'rigi:** bu bo'limdagi telefon kadrlarida `S0-bulbus` va `S2-fovea` modeli yonidan kesilgan (tik ekranda kamera
> desktop nisbatida qolgan edi). Bu `3b7d1df` da `Engine.framePose()` bilan tuzatildi — yuqoridagi "iPad va telefon" bo'limiga qarang.

Kontakt varag'i (2 ta iPad + 4 ta telefon ko'rinishi):

![](AG-3-responsive-sheet.jpg)

| Qurilma | O'lcham | Sahna va rejim | Gorizontal overflow (`scrollW / innerW`) | Vizual holat |
|---|---|---|---|---|
| iPad | `768×1024` | `S2-retina` (H&E + kesim + Inspector) | `false` (`768/768`) | ✅ Virtual preparat, "Haqiqiy kesimlar" galereyasi va pastki panel toza joylashgan |
| iPad | `768×1024` | `S2-fovea` (Sxema + Inspector) | `false` (`768/768`) | ✅ Inspector'da fovea faktlari va 26 ta kesim eskizi/havolasi to'liq ko'rinadi |
| Telefon | `390×844` | `S0-bulbus` (Real + Inspector) | `false` (`390/390`) | ✅ Pastki varaq Inspector va "Ichkariga kirish" tugmasi ustma-ust tushmaydi |
| Telefon | `390×844` | `S2-fovea` (H&E + kesim) | `false` (`390/390`) | ✅ Virtual preparat (2 mm masshtab) va kesim slayderi toza |
| Telefon | `390×844` | `S3-photoreceptor` (Real) | `false` (`390/390`) | ✅ 3 ta animatsiya tugmasi ixcham 2 qatorda, model to'liq kadrda |
| Telefon | `390×844` | `S2-retina` (Real) | `false` (`390/390`) | ✅ Qisqartirilgan `"Vertikal yo'l"` va `"Konvergensiya"` tugmalari bir qatorga sig'gan |

## 3. O'zbekcha matn auditi

`content/eye/*.json` (95 tuzilma, 386 fakt), `content/quiz.json` (95 savol), `content/micrographs.json` (263 izoh), `src/ui/**` va `src/scenes/**` avtomatik tekshirildi:

- **Kirill aralash harflari (`uz` maydonlarida):** `0` ta (To'xtayev verbatim `quote` laridan tashqari).
- **Kodni sizib chiqishi (`undefined`, `null`, `NaN`) va qo'sh bo'shliqlar:** `0` ta.
- **Imlo xatolari:** jiddiy xato topilmadi; `content/eye/*.json` va `quiz.json` da `o‘`/`g‘` tutuq belgisi 100% bir xil uslubda (`539/539`).
- **Kichik uslubiy kuzatuv (ixtiyoriy):** `content/eye/*.json` dagi 28 ta jumlada `"to‘r parda"` bilan yonma-yon lotincha `"retina"` atamasi ham ishlatilgan (tibbiy kontekstda to'g'ri va tushunarli).

