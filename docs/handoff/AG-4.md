# AG-4 — Jonli saytda yakuniy smoke-test (haqiqiy GPU)   (agent: AG, branch: `ag/AG-4`, sana: 2026-12-15)

## Nima qilindi

Jonli saytda (`https://quarksci.github.io/organum-visus/`, production build, `window.__ov` yo'q, faqat UI orqali) haqiqiy apparat GPU (**Apple M4 ANGLE Metal**) bilan 4 o'lchamda (`1440×900`, `820×1180`, `1180×820`, `390×844` sensorli emulyatsiya) yakuniy smoke-test o'tkazildi. Kodga tegilmadi — faqat QA hisoboti va kontakt rasmlar tayyorlandi:

1. **9/9 sahna `"Sahnalar"` menyusidan ochilishi va ko'zda kadr tekshiruvi:** barcha 4 o'lchamda 9/9 sahna xatosiz (`overflow=false`) ochildi. Ko'zda tekshiruvda `iPad tik (820×1180)` va `Telefon (390×844)` da **9/9 sahna** to'liq kadrda; `Desktop (1440×900)` va `iPad yotiq (1180×820)` da esa 8/9 sahna to'liq kadrda, faqat **`S2-fovea` modelining eng chap qirrasi biroz kesilgan** (batafsil `docs/qa/AG-4.md` da).
2. **Telefonda ⟳ ("Ko'rinishni tiklash"):** `S0-bulbus` surib qiyshaytirilgandan so'ng `⟳` bosilganda model to'liq kadrga markazlanib qaytdi.
3. **Real / H&E / Sxema + Kesish + Virtual preparat:** 4/4 o'lchamda barcha rejimlar, Z-kesim va virtual preparat paneli (2 mm masshtab) to'g'ri ishladi.
4. **Inspector va "Haqiqiy kesimlar":** 4/4 o'lchamda `S2-retina` dan tuzilma bosildi (`"5. Tashqi to'rsimon qavat"`), Inspector ochildi va `6/6` mikrofoto yuklandi (`img.naturalWidth > 0`, 0 siniq rasm).
5. **Viktorina va Demo:** 4/4 o'lchamda viktorinada `≥ 4` savol (jumladan kamida 1 ta `"Tartiblash"` / `order-layers`) muvaffaqiyatli tekshirildi; Demo boshidan oxirigacha (`6/6` qadam, `55 s`, yakunda viktorina ochilishi) xatosiz o'tdi.
6. **Konsol va FPS:** 4/4 o'lchamda `0` konsol/sahifa/tarmoq xatosi; eng og'ir kadr `S2-fovea` (H&E + kesim) da barcha 4 o'lchamda **60.0 fps** (p5: `59.5 fps`).

## O'zgargan fayllar

- `docs/qa/AG-4.md` — 4 o'lcham × tekshiruv jadvali, topilgan xato tavsifi va kontakt rasmlar
- `docs/qa/AG-4-scenes.jpg` — sahnalar kadrga sig'ishi va telefonda `⟳` tiklash kontakt varag'i (`116 KB`, ≤ 300 KB)
- `docs/qa/AG-4-flows.jpg` — H&E + virtual preparat, Sxema, Inspector mikrofotolari, Viktorina (`Tartiblash`) va Demo kontakt varag'i (`154 KB`, ≤ 300 KB)
- `docs/handoff/AG-4.md` — ushbu handoff hisoboti

## Tekshiruv

- Jonli sayt smoke-test (`https://quarksci.github.io/organum-visus/`, Apple M4 Metal): 4/4 o'lcham, `0` konsol/tarmoq xatosi, `60.0 fps` (`S2-fovea` H&E + kesim), barcha 36 sahna kadri va UI kadrlar ko'zda tekshirildi.
- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` — **0 xato** (`95/95 id`, `95 savol`).

## Manbalar bo'yicha eslatma

- Kontent va manbalarga o'zgartirish kiritilmadi (faqat jonli sayt QA hisoboti).

## Ochiq savollar / qolgan ishlar

- **Topilgan kichik vizual kamchilik (tuzatilmadi):** `S2-fovea` modeli `Desktop 1440×900` va `iPad yotiq 1180×820` da chap chetida biroz kesilib qolmoqda (`docs/qa/AG-4.md` → "Topilgan xato"). Agar CL/foydalanuvchi zarur deb hisoblasa, `S2-fovea` kamerasi yoki `Engine.framePose()` chegarasini ozgina uzoqlashtirish yetarli.

## Ko'rib chiqish (CL to'ldiradi)

**✅ Qabul qilindi (2026-12-15, CL, `f2de826`).** ❌ lokal dev'da takrorlandi. Model 1280 × 760 da ham kesilardi, ya'ni sabab
`framePose()` emas, `S2-fovea` ning o'z `frame` kamerasi. CL tuzatdi: kamera 1,35× orqaga va nishon 10 birlik o'ngga
(`position: [42, 346, 596], target: [150, -25, -45]`). 1440×900, 1180×820, 820×1180, 390×844 va H&E + kesimda blok to'liq kadrda,
⟳ shu kadrga qaytadi: `docs/qa/CL-4-fovea-frame.jpg`. Namunaviy ✅ lar (kontakt rasmlar, jonli saytda `micro/` 200) tasdiqlandi.
