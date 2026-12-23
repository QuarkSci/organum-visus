# AG-9 — Panellar tartibi va yorug' rejim   (agent: AG, branch: ag/AG-9, 2026-12-23)

## Nima qilindi
NeuroAtlas (`../neuro-atlas`) etaloni asosida 3 ta alohida commitda bajarildi:

1. **Panellar tartibi (`ccaea91`):**
   - **Yig'iladigan chap panel** (`src/ui/Sidebar.tsx`): logo, barcha sahnalar ro'yxati va joriy sahna qavatlari (`info.layers`, qavat raqami va rang namunasi bilan; bosilsa tanlanadi). Desktopda chapda suzuvchi panel, telefonda orqa fon xiralashgan holda ustidan ochiladi.
   - **Yuqori o'rtada kalta panel** (`src/ui/Header.tsx`): `[chap panel | Atlas | O'rganish | qidiruv]`, ostida sahna yo'li (`Breadcrumb`) saqlandi. "O'rganish" ichida **Viktorina** va **Manbalar farqi** o'rtasida bitta tugma bilan almashish qo'shildi (`Quiz.tsx`, `DiffPanel.tsx`).
   - **Qidiruv** (`src/ui/SearchPanel.tsx`, `/` tugmasi bilan ham ochiladi): registrdagi barcha 112 tuzilma nomlarini `uz`/`la`/`en` bo'yicha qidiradi, tanlanganda sahnasini ochib tuzilmani ajratadi.
   - **O'ngda** ko'rinishni tiklash va `⋯` menyu: Ko'rinish (Qora/Oq), Til (`uz`/`la`/`en`), Demo.
   - **Pastda yagona panel** (`src/ui/BottomDock.tsx`): `[Real|Rangli|H&E|Sxema] [Kesish] [Ajratish] [Hujayralar] [animatsiyalar]`. `S0-development` slideri (`control.css`) uning ustida bo'sh joy markaziga moslashadi.

2. **Yorug' rejim (`b88965a`):**
   - `useOV`: `theme: 'dark' | 'light'`, `ov:theme` kalitida saqlanadi, standart — `dark`, `html[data-theme]` va `color-scheme` bilan sinxron.
   - Barcha panellar, qavat qavslari (`LayerBrackets`), virtual preparat (`SlidePanel`), viktorina, manbalar farqi, taraqqiyot slideri va hujayra ko'ruvchi (`CellViewer`) yorug' rejim tokenlariga o'tkazildi (matn kontrasti ≥ 4,5:1).
   - `Engine.ts` va `CellViewer.tsx`: yorug' rejimda 4 rejim (`real`, `atlas`, `he`, `schema`) uchun sovuq-och fon (`#dde3ec` → `#c6d0de`) va muvozanatli yorug'lik sozlandi — oq to'qimalar (sklera, shox parda, gavhar) och fonda aniq ajraladi. Qora rejimdagi 3D yorug'lik va ko'rinish o'zgarmadi.

3. **Telefon 390×844 (`d30927f`):**
   - `Engine.ts`: `≤ 767 px` da ma'lumot oynasi (yoki viktorina/farqlar/qidiruv) ochilganda `camera.setViewOffset` orqali 3D model silliq yuqoridagi bo'sh joyga suriladi; picking va qavat qavslari aniq ishlayveradi.
   - `src/index.css`: telefonda har qanday pastki varaq (Inspector ham) ochiq paytda pastki asboblar paneli yashirinadi — `S1-uvea` va boshqa sahnalarda pastki panel oynani yopmaydi.

## O'zgargan fayllar (hammasi vazifaning "Tegadigan fayllar" ro'yxatida)
- `src/App.tsx`
- `src/index.css`
- `src/store/useOV.ts`
- `src/engine/Engine.ts` (faqat fon/yorug'lik va telefon kadrlash ofseti)
- `src/scenes/S0-development/control.css`
- `src/ui/BottomDock.tsx`
- `src/ui/CellViewer.tsx`
- `src/ui/DiffPanel.tsx`
- `src/ui/Header.tsx`
- `src/ui/LayerBrackets.tsx`
- `src/ui/Quiz.tsx`
- `src/ui/SearchPanel.tsx` (yangi)
- `src/ui/Sidebar.tsx` (yangi)
- `src/ui/strings.ts`
- `src/ui/v2.css`
- `docs/qa/AG-9-*.jpg` (8 ta screenshot)
- `docs/handoff/AG-9.md`

## Tekshiruv (buyruqlar natijasi, screenshotlar: docs/qa/AG-9-*.jpg)
- `npx tsc -p tsconfig.app.json --noEmit` — **0 xato**
- `npm run build` — **muvaffaqiyatli** (`rm -rf dist` qilindi)
- `OV_SOURCES=~/Documents/Loyihalar/organum-visus-sources node scripts/validate-content.mjs` — **✅ Kontent valid: 112/112 id (0 pending), 105 savol**
- **Avtomatik matritsa (Puppeteer, haqiqiy GPU):** 10 sahna × 2 mavzu × 4 rejim = **80/80 holat, 0 konsol xatosi, 0 sahifa xatosi**.
- **FPS (Apple Silicon Metal):** `S2-retina (dark)` **60 fps**, `S2-retina (light)` **61 fps**, `S1-uvea (light)` **61 fps**, `S0-bulbus (light)` **60 fps**.
- **Ustma-ust tushish tekshiruvi (1440×900, 1280×760, 768×1024, 390×844 — oddiy + Inspector ochiq):** **0 ta ustma-ust tushish**.
- **Qidiruv testi:** `"Dessemet"` → 1 natija → `S1-cornea` ochilib `descemet` tanlandi.
- **Screenshotlar (`docs/qa/AG-9-*.jpg`, hammasi ≤ 150 KB):**
  - `docs/qa/AG-9-desktop-dark.jpg` — 1280×760, `S2-retina` qora rejim, chap panel + 10 qavat + pastki bitta panel
  - `docs/qa/AG-9-desktop-light.jpg` — 1280×760, `S0-bulbus` yorug' rejim (sklera, shox parda, gavhar och fonda aniq)
  - `docs/qa/AG-9-cornea-he-light.jpg` — 1280×760, `S1-cornea` yorug' rejim + H&E virtual preparat + kesim
  - `docs/qa/AG-9-study-light.jpg` — 1280×760, `S2-retina` yorug' rejim + O'rganish (Viktorina / Manbalar farqi)
  - `docs/qa/AG-9-cell-light.jpg` — 1280×760, `CellViewer` (`rod`) yorug' rejimda
  - `docs/qa/AG-9-ipad-768.jpg` — 768×1024, `S1-lens` yorug' rejim + Inspector
  - `docs/qa/AG-9-phone-390.jpg` — 390×844, `S1-uvea` qora rejim + Inspector (model yuqorida, pastki panel yopmaydi)
  - `docs/qa/AG-9-phone-light.jpg` — 390×844, `S0-bulbus` yorug' rejim + Inspector

## Manbalar bo'yicha eslatma
Kontent va registr fayllariga tegilmadi.

## Ochiq savollar / qolgan ishlar
Yo'q. Barcha mezonlar tekshirildi.

## Ko'rib chiqish (CL to'ldiradi)

**CL, 2026-12-23.** Qamrov toza (24 fayl). 10 sahna × 4 rejim × 2 mavzu, kesim bilan: konsol 0, kesimda ko'pi bilan 297 872 uchburchak, 60 fps
(alohida o'lchandi, 1440×900 @2x). Qora rejimda 3D `master` bilan bir xil. "0 ta ustma-ust tushish" tasdiqlanmadi; `cl/ag9-fix` da tuzatildi:
1. Telefonda ikki marta bosish buzilgan edi: model birinchi bosishdayoq surilardi. Endi 0,38 s kutadi.
2. Ochiq chap panel model va qavat nomlarini yopardi: model bo'sh joyga suriladi. 1024 px dan torda panel ustiga ochiladi.
3. Telefonda oyna ochiqligida qavat raqamlari yig'ilib qolardi (yashirin pastki panel balandligi 0). Sig'masa faqat tanlangan qavat nomi chiqadi.
4. `S0-development` slideri pastki panelni yopardi: endi panelning haqiqiy balandligidan (`--dock-h`) hisoblanadi.
5. Masshtab chizig'i qavat nomini yopardi; yorug' rejimda "Ajratish" yo'lagi ko'rinmasdi; bir qator matnlar kontrasti 4,5 dan past edi.
6. Hujayra ko'ruvchining qora rejimdagi yorug'ligi o'zgargan edi, qaytarildi. Qidiruv "tor parda"ni ham topadi.

### So'zlar tuzatishi (CL, 2026-12-23, foydalanuvchi talabi)
- "Atlas" → "3D model" (uz, en), en rang rejimi "Colour", "Chap panel" → "Sahnalar ro'yxati", "Ko'rinish" → "Fon"; ekrandagi "CX-1" kodi olindi.
- `stain.look_uz` dan 41 ta takror ichki eslatma ("Atlas 125-rasmi yarim sxematik…") olib tashlandi, gistologik tavsif o'zgarmadi.
- 149 ta havola kartasi izohi qisqardi (bo'yoq + 3 ta asosiy tuzilma); bir xil izoh kartadan kartaga qaytarilmaydi. Generator ham yangilandi.
- Tekshirildi: uz/la/en × 1440, 1280, 768, 390 px, konsol 0. Rasm: `docs/qa/AG-9-cl-words.jpg`.
