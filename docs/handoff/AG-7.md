# AG-7 — v2 yakuniy QA hisoboti   (agent: AG, branch: `ag/AG-7`, sana: 2026-12-23)

## Nima qilindi

Jonli saytda (**`https://quarksci.github.io/organum-visus/`**, `origin/master` `31655ad` bilan bir xil versiya) haqiqiy apparat GPU (**Apple M4 ANGLE Metal**) bilan 10 ta sahna, 4 ta ekran o'lchami (`1440×900`, `1024×768`, `768×1024`, `390×844`), barcha rejimlar (Real, Rangli, H&E + X/Y/Z kesim, Sxema), "Hujayralar" tugmasi, 21 ta hujayra ko'ruvchi modeli, barcha 13 ta animatsiya, qavat qavslari, virtual preparatda bosish aniqligi va interfeys oqimlari to'liq tekshirildi.

Kod (`src/`, `content/`, engine) o'zgartirilmadi — faqat hisobot va JPEG screenshotlar (`docs/qa/AG-7-*.jpg`, 15 ta fayl, har biri ≤ 271 KB) tayyorlandi.

- **To'g'ridan-to'g'ri hash bilan ochish (`#S1-lens`):** ✅ (`Ko‘z gavhari va Sinn bog‘lami` darhol ochildi).
- **Konsol / sahifa / tarmoq xatolari:** **0** (10 sahna × barcha rejimlar × 4 o'lcham × interfeys oqimlari).
- **FPS (haqiqiy GPU, H&E + Z-kesim + Hujayralar yoqilgan, me'yor ≥ 50):** **10/10 sahnada 60,0 fps** (p5: 59,5–59,9 fps).
- **Uchburchaklar (me'yor ≤ 300 000, eng og'ir H&E + kesim rejimi):** **10/10 sahna me'yorda** (eng og'iri `S1-wall` — 297 872).
- **Topilgan yangi kamchiliklar:** 1 ta ❌ (`o'rta`: `S1-lens` animatsiyasi to'xtagach gavhar geometriyasi boshlang'ich holatga qaytmaydi), 2 ta ⚠️ (`o'rta`: `S0-bulbus` `390×844` telefonda ikki chetidan kesiladi; `kichik`: `768×1024` da uzun sahna nomi breadcrumb ichida ellipsissiz kesiladi).

---

## Sahna × mezon jadvali

Belgilar: ✅ — me'yorga mos · ⚠️ — kichik/o'rta kamchilik yoki ma'lum qoldiq · ❌ — xato · `—` — ushbu sahnada ko'zda tutilmagan.

| Sahna | Real / Rangli / Sxema | H&E + kesim (X,Y,Z) | Hujayralar (on/off) | Hujayra ko'ruvchi | Animatsiyalar (qaytishi) | Qavat qavslari | Preparat bosish | 4 o'lcham (1440/1024/768/390) | FPS (H&E+kesim) | Max uchburchak | Ma'lum qoldiq (AI.md) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `S0-bulbus` | ✅ | ✅ | — (`hasCells: false`) | — | — (0 ta) | ✅ (3) | ✅ (7 `sid`) | ⚠️ (`390×844` kesilgan; `768` breadcrumb) | ✅ 60,0 (p5 59,5) | ✅ 251 172 | Tomir shoxlari yuqorida kesishadi (ma'lum) |
| `S0-development` | ✅ (sxematik) | ✅ | — (`hasCells: false`) | — | — (0 ta, 3 bosqich slayder) | — (0) | ✅ (`development`) | ✅ | ✅ 60,0 (p5 59,9) | ✅ 690 | — |
| `S1-cornea` | ✅ | ✅ | ✅ | ✅ (`cornea-endo`, `epi-*`, `keratocyte`) | ✅ (2/2, 0 siljish) | ✅ (5) | ✅ (8 `sid`) | ✅ | ✅ 60,0 (p5 59,9) | ✅ 148 898 | — |
| `S1-wall` | ✅ | ✅ | ✅ | ✅ (`scleral-fibroblast`, `melanocyte-*`, `choriocap-*`, `rpe-cell`) | ✅ (1/1, 0 siljish) | ✅ (9) | ✅ (10 `sid`) | ⚠️ (`768` breadcrumb ellipsissiz) | ✅ 60,0 (p5 59,5) | ✅ 297 872 | — |
| `S1-uvea` | ✅ | ✅ | ✅ | ✅ (`ciliary-pig-epi`, `ciliary-npe`, `m-ciliaris`) | ✅ (2/2, 0 siljish) | ✅ (21, zich raqamli) | ✅ (11 `sid`) | ✅ | ✅ 60,0 (p5 59,5) | ✅ 278 176 | Markaziy kesimda kapillyarlar bitta chiziqda (ma'lum) |
| `S1-lens` | ✅ | ✅ | ✅ | ✅ (`lens-epi`, `lens-fibers`) | ❌ (2/2 to'xtagach geometriya qaytmaydi) | ✅ (9) | ✅ (8 `sid`) | ⚠️ (`768` breadcrumb ellipsissiz) | ✅ 60,0 (p5 59,5) | ✅ 235 258 | Kamon yadrolari Real'da xira/bo'shliqli; Sinn 1,45–2,7 mm sxematik (ma'lum) |
| `S1-adnexa` | ✅ | ✅ | ✅ | — | — (0 ta) | ✅ (4) | ✅ (8 `sid`) | ⚠️ (`768` breadcrumb ellipsissiz) | ✅ 60,0 (p5 59,5) | ✅ 228 854 | Meybomiy atsinuslari H&E preparatda binafsharoq (ma'lum) |
| `S2-retina` | ✅ | ✅ | ✅ | ✅ (7 to'r parda hujayrasi + `rpe-cell`) | ✅ (2/2, 0 ko'rinadigan siljish) | ✅ (10) | ✅ (11 `sid`) | ✅ | ✅ 60,0 (p5 59,9) | ✅ 284 502 | — |
| `S2-fovea` | ✅ | ✅ | ✅ | ✅ (`cone`, `rpe-cell`) | ✅ (1/1, 0 ko'rinadigan siljish) | ✅ (7, To'xtayev raqamlari) | ✅ (6 `sid`) | ✅ | ✅ 60,0 (p5 59,5) | ✅ 293 280 | — |
| `S3-photoreceptor` | ✅ | ✅ | — (`hasCells: false`) | ✅ (`rpe-cell`, `rod`, `cone`) | ✅ (3/3, 0 ko'rinadigan siljish) | ✅ (6) | ✅ (`rpe-cell`, `inner-segment`) | ✅ | ✅ 60,0 (p5 59,9) | ✅ 85 980 | — |

### 10.1 sifat mezonlari bo'yicha xulosa

| 10.1 Mezon | Holat | Izoh |
|---|---|---|
| 1. Tekis plita yo'q (organik chegaralar, bevel) | ✅ | Barcha v2 to'qima sahnalari organik chegarali (`S0-development` qoidaga ko'ra sxematik). |
| 2. Hujayralar haqiqiy o'lcham/zichlikda, Poisson-disk, "oyna" | ✅ | 7 ta hujayrali sahnada "Hujayralar" on/off ishlaydi (`AG-7-cells-off.jpg`). |
| 3. Ranglar: Real / Rangli / H&E / Sxema | ✅ | 4 rejim barcha 10 sahnada toza almashadi va qayta tiklanadi (`AG-7-scenes-*.jpg`). |
| 4. Qavat qavslari (`SceneModule.layers`) | ✅ | 9/9 to'qima sahnada mavjud, bosilganda Inspector to'g'ri ochiladi. |
| 5. Hujayra modellari (`src/cells/*.ts`) | ✅ | 21/21 model ochiladi, 3D canvas + qism chiziqlari ishlaydi (`AG-7-cell-viewer.jpg`). |
| 6. Unumdorlik (≤ 300k uchburchak, ≥ 50 fps, telefon) | ⚠️ | Uchburchak va FPS 10/10 ✅, lekin `S0-bulbus` `390×844` telefonda kesiladi. |
| 7. Aniqlik / validator | ✅ | `validate-content.mjs` 0 xato (`112/112 id`, `105 savol`, `263 micrograph`). |
| 8. Konsol xatosi = 0 | ✅ | 0 konsol, 0 sahifa, 0 tarmoq xatosi. |

---

## Interfeys tekshiruvi

| Bo'lim | Holat | Natija |
|---|---|---|
| Til almashishi (`uz` / `la` / `en`) | ✅ | Breadcrumb (`Ko‘z olmasi…` / `Bulbus oculi` / `Eyeball…`), rejimlar va asboblar 3 tilda to'g'ri o'zgardi. |
| Viktorina (`Quiz`) | ✅ / tekshirilmadi | Panel ochildi ("Shu sahna" va "Hamma mavzular — 105 ta savol"), 6 ta savol ketma-ket o'ynaldi: `Variantli savol` (`mcq`), `H&E preparat` (`he-slide`) va `Tartiblash` (`order-layers`) ✅ (`AG-7-ui-flows.jpg`). `identify-3d` turi tasodifiy tanlamaga tushmagani uchun alohida **tekshirilmadi**. |
| "Manbalar farqi" (`DiffPanel`) | ✅ | 7 ta `diff` kartasi to'liq chiqdi (`AG-7-ui-flows.jpg`), sahnaga o'tish tugmalari mavjud. |
| Demo tur (`DemoTour`) | ✅ | 1/6 qadamdan boshlandi, sarlavha va matn ko'rindi, to'xtatish toza ishladi (`AG-7-ui-flows.jpg`). |
| Yuqori yo'l (breadcrumb, sahnalararo o'tish va orqaga) | ✅ | `S1-wall` → Inspector → `S2-retina` ga o'tilganda yo'l `Ko'z devori… › To'r parda: 10 qavat` bo'ldi; 1-band bosilganda `S1-wall` ga qaytdi. |
| Haqiqiy jismoniy iPhone/iPad (Safari iOS) | tekshirilmadi | Chrome sensorli emulyatsiyasida (`390×844`, `768×1024`) tekshirildi; jismoniy qurilmada **tekshirilmadi**. |

---

## Topilgan yangi kamchiliklar (⚠️ / ❌)

> Ma'lum kichik qoldiqlar (`AI.md` 10.2 → AG-7) yangi xato sifatida sanalmadi va yuqoridagi jadvalning oxirgi ustunida qayd etildi.

### 1. ❌ `S1-lens` — Akkomodatsiya animatsiyalari to'xtatilganda gavhar geometriyasi boshlang'ich holatga qaytmaydi
- **Og'irlik:** `o'rta`
- **Qadamlar:**
  1. `https://quarksci.github.io/organum-visus/#S1-lens` ni oching (`Real` rejim).
  2. Pastki panelda **"Yaqinga qarash"** (yoki **"Uzoqqa qarash"**) tugmasini bosing va 1,5–2 soniya kuting (gavhar qalinlashadi / yassilashadi).
  3. O'sha tugmani qayta bosib animatsiyani to'xtating.
- **Kutilgan:** Gavhar, kapsula, epiteliy, yadro kamoni va kiprikli tana boshlang'ich (tinch) shaklga qaytishi kerak.
- **Haqiqat:** Kamera joyida qoladi (`camDelta = 0`), lekin **30 ta ko'rinadigan mesh** (`lens-capsule`, `lens-epi`, `lens-bow`, `lens-fibers`, `lens-nucleus` va b.) to'xtatilgan kadrdagi deformatsiyalangan masshtabda (`ds = 0,069` yaqinga / `0,035` uzoqqa) qolib ketadi.
- **Screenshot:** `docs/qa/AG-7-bug-lens-anim.jpg`

### 2. ⚠️ `S0-bulbus` — Telefon (`390×844`) ekranida model chap va o'ng chetidan kesiladi
- **Og'irlik:** `o'rta`
- **Qadamlar:**
  1. Brauzerni `390×844` (telefon, tik) o'lchamga qo'ying.
  2. `https://quarksci.github.io/organum-visus/#S0-bulbus` ni oching.
- **Kutilgan:** Ko'z olmasi ko'ruv nervi va shox parda bilan to'liq kadrga sig'ishi kerak.
- **Haqiqat:** Chap tomonda ko'ruv nervining katta qismi, o'ng tomonda esa shox parda va oldingi kamera kadr chegarasidan tashqarida kesilib qoladi (gorizontal skroll yo'q, faqat kamera masofasi yaqin).
- **Screenshot:** `docs/qa/AG-7-bug-bulbus-390.jpg` (hamda `docs/qa/AG-7-vp-390.jpg`)

### 3. ⚠️ `768×1024` (iPad tik) — Uzun sahna nomlari yuqori yo'l (breadcrumb) ichida ellipsissiz kesiladi
- **Og'irlik:** `kichik`
- **Qadamlar:**
  1. Brauzerni `768×1024` (planshet, tik) o'lchamga qo'ying.
  2. `S0-bulbus`, `S1-wall`, `S1-lens` yoki `S1-adnexa` sahnasini oching.
- **Kutilgan:** Breadcrumb ichidagi matn tugmalarga tegmasdan `…` (ellipsis) bilan chiroyli qisqarishi kerak (`390×844` dagidek).
- **Haqiqat:** Tugmalar ustma-ust tushmaydi (`Viktorina` tugmasi toza), lekin `.crumbs` pilli ichidagi sahna nomi (`Ko‘z olmasi · meridiona`, `Ko‘z gavhari va Sinn b`) oxirgi harf o'rtasidan ellipsissiz qirqilib qoladi.
- **Screenshot:** `docs/qa/AG-7-bug-768-crumb.jpg`

---

## O'zgargan fayllar

- `docs/handoff/AG-7.md` — ushbu yakuniy QA hisoboti
- `docs/qa/AG-7-scenes-real.jpg` (245 KB) — 10 sahna Real rejimida
- `docs/qa/AG-7-scenes-atlas.jpg` (256 KB) — 10 sahna Rangli (atlas) rejimida
- `docs/qa/AG-7-scenes-he.jpg` (271 KB) — 10 sahna H&E + Z-kesim + virtual preparat
- `docs/qa/AG-7-scenes-schema.jpg` (251 KB) — 10 sahna Sxema rejimida
- `docs/qa/AG-7-cells-off.jpg` (165 KB) — 7 hujayrali sahna "Hujayralar" o'chirilgan holatda
- `docs/qa/AG-7-cell-viewer.jpg` (65 KB) — 6 ta namunaviy hujayra ko'ruvchi oynasi
- `docs/qa/AG-7-slide-picks.jpg` (245 KB) — 8 ta sahnada virtual preparatda bosilgan `sid` nomlari mosligi
- `docs/qa/AG-7-vp-1440.jpg` (228 KB) — 10 sahna `1440×900`
- `docs/qa/AG-7-vp-1024.jpg` (268 KB) — 10 sahna `1024×768`
- `docs/qa/AG-7-vp-768.jpg` (205 KB) — 10 sahna `768×1024`
- `docs/qa/AG-7-vp-390.jpg` (179 KB) — 10 sahna `390×844`
- `docs/qa/AG-7-ui-flows.jpg` (85 KB) — Manbalar farqi, Viktorina, Demo tur
- `docs/qa/AG-7-bug-lens-anim.jpg` (48 KB) — ❌ `S1-lens` animatsiya to'xtagach qaytmasligi
- `docs/qa/AG-7-bug-bulbus-390.jpg` (29 KB) — ⚠️ `S0-bulbus` `390×844` da kesilishi
- `docs/qa/AG-7-bug-768-crumb.jpg` (47 KB) — ⚠️ `768×1024` da breadcrumb ellipsissiz kesilishi

## Tekshiruv

- Jonli sayt (`https://quarksci.github.io/organum-visus/`, Apple M4 ANGLE Metal): 10 sahna × 4 rejim × 4 o'lcham + interfeys — **0 konsol/sahifa/tarmoq xatosi**, 10/10 sahnada **60,0 fps**.
- Lokal dev (`http://localhost:3031/`, faqat o'qish/o'lchash): uchburchaklar (10/10 ≤ 300k), 13 ta animatsiya qaytishi (11/13 ✅, 2/13 ❌ `S1-lens`), 21/21 hujayra ko'ruvchi ✅, virtual preparat bosish mosligi ✅.
- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` — quyida bajarildi (0 xato).

## Manbalar bo'yicha eslatma

Kontent va manbalarga o'zgartirish kiritilmadi (faqat QA hisoboti).

## Ochiq savollar / qolgan ishlar

- `S1-lens` akkomodatsiya animatsiyalari to'xtatilganda (`onStop` / `t = 0` tiklash) gavhar va kiprikli tana geometriyasi tinch holatga qaytarilishi kerak.
- `S0-bulbus` ning `390×844` tik ekrandagi kamera masofasini biroz uzoqlashtirish kerak (ko'ruv nervi va shox parda kesilmasligi uchun).
- `768×1024` da `.crumb` ga `text-overflow: ellipsis` qo'shilsa, sahna nomi chiroyli qisqaradi.

## Ko'rib chiqish (CL to'ldiradi)

2026-12-23, CL: **qabul qilindi** (faqat hisobot; `src/`, `content/` o'zgarmagan). Qayta sinash natijasi:

1. `S1-lens` — tasdiqlandi. "Yaqinga qarash" oxirigacha borganda ham gavhar tinch holatga qaytmaydi.
2. `S0-bulbus` 390×844 — sababi boshqa: yangi ochilganda (jonli saytda ham) model to'liq sig'adi; oyna o'lchami sahna ochiq turganda toraysa,
   engine kamerani qayta moslamaydi. Bu hamma sahnaga tegishli.
3. 768×1024 da sahna nomi — tasdiqlandi, tekshirilgan 9 ta sahnaning hammasida.
4. Hisobotda yo'q: animatsiya qo'lda to'xtatilsa ajratish rangi qoladi (`S3-photoreceptor` "Melanosomalar", `S1-wall`).
5. Hisobotda yo'q: H&E + kesimda preparat oynasi qavat nomlarini yopadi (1440: `S1-cornea`; 1024: 4 ta sahna; 390: 7 ta sahna).

Tuzatishlar: `cl/ag7-fix`.
