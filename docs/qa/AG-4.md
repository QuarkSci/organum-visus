# AG-4 — Jonli saytda yakuniy smoke-test (haqiqiy GPU)

- **Sana:** 2026-12-15
- **Manzil:** `https://quarksci.github.io/organum-visus/` (production build: `window.__ov` mavjud emas, barcha harakatlar faqat UI orqali bajarildi)
- **Brauzer va GPU:** Google Chrome (headless), **ANGLE Metal Renderer: Apple M4** (haqiqiy apparat GPU)
- **O'lchamlar:** Desktop `1440×900`, iPad tik `820×1180` (sensorli emulyatsiya), iPad yotiq `1180×820` (sensorli emulyatsiya), Telefon `390×844` (sensorli emulyatsiya)
- **Usul:** har bir o'lchamda 9 sahna `"Sahnalar"` menyusidan ochildi va **har bir kadr ko'zda tekshirildi** (DOM overflow bilan cheklanilmadi); rejimlar, kesish, virtual preparat, tuzilma tanlash + mikrofotolar (`img.naturalWidth > 0`), viktorina (`≥ 3` savol, kamida 1 `"Tartiblash"`), Demo (boshidan oxirigacha), konsol/tarmoq xatolari va `S2-fovea` (H&E + kesim) FPS o'lchandi.

---

## O'lcham × tekshiruv jadvali

| Tekshiruv | Desktop `1440×900` | iPad tik `820×1180` | iPad yotiq `1180×820` | Telefon `390×844` | Kontakt rasm |
|---|---|---|---|---|---|
| **9 sahna "Sahnalar" menyusidan ochiladi** | ✅ 9/9 (`overflow=false`) | ✅ 9/9 (`overflow=false`) | ✅ 9/9 (`overflow=false`) | ✅ 9/9 (`overflow=false`) | `AG-4-scenes.jpg` |
| **Model kadrga to'liq sig'adi (ko'zda tekshiruv)** | ❌ 8/9 (`S2-fovea` chap cheti kesilgan) | ✅ 9/9 (barchasi kadrda) | ❌ 8/9 (`S2-fovea` chap cheti kesilgan) | ✅ 9/9 (barchasi kadrda) | `AG-4-scenes.jpg` |
| **Telefonda ⟳ ("Ko'rinishni tiklash")** | — | — | — | ✅ `S0-bulbus` surilgach ⟳ to'liq markazga qaytardi | `AG-4-scenes.jpg` |
| **Real, H&E va Sxema rejimlari** | ✅ 3/3 | ✅ 3/3 | ✅ 3/3 | ✅ 3/3 | `AG-4-flows.jpg` |
| **Kesish va virtual preparat (`S2-fovea`, H&E)** | ✅ Z-kesim + preparat paneli (2 mm) | ✅ Z-kesim + preparat paneli (2 mm) | ✅ Z-kesim + preparat paneli (2 mm) | ✅ Z-kesim + preparat paneli (2 mm) | `AG-4-flows.jpg` |
| **Tuzilmani bosish → Inspector + "Haqiqiy kesimlar"** | ✅ `S2-retina` ("5. Tashqi to'rsimon qavat"), `6/6` rasm (`naturalWidth > 0`) | ✅ `S2-retina`, `6/6` rasm (`naturalWidth > 0`) | ✅ `S2-retina`, `6/6` rasm (`naturalWidth > 0`) | ✅ `S2-retina`, `6/6` rasm (`naturalWidth > 0`) | `AG-4-flows.jpg` |
| **Viktorina (≥ 3 savol, kamida 1 "Tartiblash")** | ✅ 4 savol (1 `Tartiblash` tekshirildi) | ✅ 4 savol (1 `Tartiblash` tekshirildi) | ✅ 10 savol (1 `Tartiblash` tekshirildi) | ✅ 4 savol (1 `Tartiblash` tekshirildi) | `AG-4-flows.jpg` |
| **Demo boshidan oxirigacha (6/6 qadam → viktorina)** | ✅ 6/6 qadam, `55 s`, yakunda viktorina ochildi | ✅ 6/6 qadam, `55 s`, yakunda viktorina ochildi | ✅ 6/6 qadam, `55 s`, yakunda viktorina ochildi | ✅ 6/6 qadam, `55 s`, yakunda viktorina ochildi | `AG-4-flows.jpg` |
| **Konsol va tarmoq xatolari (`console.error` / `pageerror` / HTTP ≥ 400)** | ✅ 0 / 0 | ✅ 0 / 0 | ✅ 0 / 0 | ✅ 0 / 0 | — |
| **FPS (`S2-fovea`, H&E + kesim, 120 kadr)** | ✅ **60.0 fps** (p5: `59.5`) | ✅ **60.0 fps** (p5: `59.5`) | ✅ **60.0 fps** (p5: `59.5`) | ✅ **60.0 fps** (p5: `59.5`) | `AG-4-flows.jpg` |

---

## Topilgan xato (kodga tegilmadi)

### 1. `S2-fovea` modelining chap cheti keng ekranlarda (`1440×900` va `1180×820`) kadrdan biroz chiqib qoladi

- **Qaysi o'lcham va qadam:**
  - Desktop `1440×900` (nisbat `1.60`) → `"Sahnalar"` menyusi → `S2-fovea` (`Sariq dog' va ko'r dog'`).
  - iPad yotiq `1180×820` (nisbat `1.44`) → `"Sahnalar"` menyusi → `S2-fovea`.
- **Kutilgan natija:** `S2-fovea` to'qima bloki chap va o'ng tomondan bo'sh hoshiya bilan kadrga to'liq sig'ishi kerak (xuddi `iPad tik 820×1180` va `Telefon 390×844` da bo'lgani kabi).
- **Ko'ringan natija:** Modelning eng chap old burchagi ekranning chap chetiga taqalib, kichik qismi (`~2–5%`) kesilib qolgan (Real va Sxema rejimlarida ham seziladi; H&E + Z-kesimda kesim tekisligi old qismini kesib oladi). Qolgan 8 sahna barcha 4 o'lchamda to'liq kadrga sig'adi; iPad tik (`820×1180`) va telefon (`390×844`) da esa **9/9 sahna** to'liq kadrda.
- **Taxminiy sabab (faqat kuzatuv, kod o'zgartirilmadi):** `S2-fovea` ning boshlang'ich `frame` kamerasi `1280×760` (`1.68`) nisbatiga juda yaqin qo'yilgan, shuning uchun `1.60` (`1440×900`) va `1.44` (`1180×820`) nisbatlarda chap qirra kadr chetiga yetib boryapti.
- **Screenshot:** `docs/qa/AG-4-scenes.jpg` (1-qator o'ng: `Desktop | S2-fovea (chap cheti kesilgan)` va 2-qator 2-ustun: `iPad yotiq | S2-fovea (chap cheti kesilgan)`).

---

## Kontakt rasmlar

### 1. Sahnalar kadrga sig'ishi va telefonda ⟳ tiklash (`AG-4-scenes.jpg`, 116 KB)

![](AG-4-scenes.jpg)

### 2. Rejimlar, H&E + virtual preparat, Inspector mikrofotolari, Viktorina (`Tartiblash`) va Demo (`AG-4-flows.jpg`, 154 KB)

![](AG-4-flows.jpg)
