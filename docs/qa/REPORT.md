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
sahna o'zining standart kesim o'qini bera olsa, S1-uvea uchun X qo'yiladi.
FPS o'lchanmadi (dasturiy GPU). Haqiqiy iPhone yoki iPad'da qo'lda bir marta ochib ko'rish tavsiya etiladi.
