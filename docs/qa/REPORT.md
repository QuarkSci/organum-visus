# CL-3 — Barcha sahnalar vizual QA hisoboti

Sana: 2026-12-14 · Brauzer: headless Chrome (puppeteer-core, ANGLE/SwiftShader — dasturiy GPU), 1280 × 760, dev server `localhost:3030`.
Usul: `openScene(id)` → 2,5 s → screenshot **Real**; so'ng `setMode('he')` + `setClip({on:true, axis:'z', pos:0})` → 2,5 s → screenshot
**H&E + kesim** (virtual preparat paneli bilan). Uchburchaklar: `window.__engine.renderer.info.render.triangles` (oxirgi kadr; H&E da
off-screen preparat va qopqoq ham hisobga kiradi). Konsol: `pageerror`, `console.error` va `console.warn` yig'ildi.

AI.md AG-3 vazifasining eng kam qismi shu yerda bajarildi (Real va H&E). **Qamrab olinmagan:** Sxema rejimi, iPad/telefon o'lchamlari (telefonda faqat viktorina ko'rilgan — `CL-2-quiz-phone.png`).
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
