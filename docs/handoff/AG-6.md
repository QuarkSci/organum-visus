# AG-6 — To'r parda, fovea, fotoretseptor: hujayra darajasi   (agent: AG, branch: `ag/AG-6`, 2026-12-21)

## Nima qilindi
1. **CL AG-5 ko'rik tuzatishlari (1-commit, `5e452b6`):**
   - `src/ui/CellViewer.tsx`: model bounding box bo'yicha oynaning ~65% balandlik/kengligiga 3/4 qiya burchakda avtomatik kadrga sig'dirildi; yorliq chiziqlari markazdan chap/o'ngga yo'naltirilib hujayra ustidan kesib o'tmaydi.
   - `src/scenes/_example/index.ts`: barcha hujayralar (epiteliy bazal/yassi, stromal keratositlar, endoteliy) 10.1.2 mezoniga mos ravishda faqat old kesim yuzasi yonidagi ~60 mkm oynaga cheklandi; stroma shaffofligi yumshatildi.
2. **7 ta to'r parda hujayra 3D modeli (`src/cells/*.ts`, `CellModel`):**
   - `rod.ts` — tayoqcha (tashqi segment disklari, bog'lovchi kiprikcha, ellipsoid mitoxondriyalari, perikarion/yadro, sinaptik sferula).
   - `cone.ts` — kolbacha (konussimon tashqi segment yarim disklari, kiprikcha, ellipsoid + lipid tomchisi, OLM ostidagi yirik yadro, keng sinaptik pedikula).
   - `bipolar.ts` — bipolyar neyron (OPL dendritlari, INL oval tana + yadro, vertikal akson, IPL sinaptik shoxlanishi).
   - `horizontal.ts` — gorizontal neyron (INL tashqi chetidagi yassi tana, oval yadro, lateral dendritlar, uzun gorizontal akson).
   - `amacrine.ts` — amakrin (aksonsiz) neyron (noksimon tana, yirik yumaloq yadro, boshlang'ich o'simta, IPL dendritik to'ri).
   - `ganglion.ts` — ganglionar multipolyar neyron (IPL dendritik daraxti, yirik tana, euxromatik yadro + yadrocha, Nissl tanachalari, NFL mielinsiz aksoni).
   - `muller.ts` — Myuller radial gliotsiti (apikal mikrovorsinkalar/OLM halqasi, radial tayanch poya, INL burchakli yadrosi, yon qanotsimon o'simtalar, ILM konusimon oyoqcha).
3. **`S2-retina` v2 (`src/scenes/S2-retina/index.ts`):**
   - Barcha 10 ta qavat (`r01-rpe` … `r10-ilm`) va Brux membranasi `BoxGeometry` o'rniga umumiy to'lqinli chegarali, yumaloq qirrali yopiq `organicSlab` larga o'tkazildi (bo'shliqsiz, stencil qopqoq va virtual H&E preparat to'liq ishlaydi).
   - Atlas uslubidagi **1–10 raqamli qavat qavslari** (`SceneModule.layers`) qo'shildi.
   - Barcha 8 ta hujayra guruhi + ONL/INL zich yadro qatorlari `userData.cellLayer = true` bilan belgilandi ("Hujayralar" tugmasi bilan yoqib-o'chiriladi); RPE hujayralari `cellHexPrism` ga o'tkazildi.
4. **`S2-fovea` va `S3-photoreceptor` v2 sayqali:**
   - `S2-fovea`: kesim yuzasidagi hujayralar (`cone`, `rod`, `bipolar`, `ganglion`) `userData.cellLayer = true` bilan belgilandi; 7 ta qavat qavsi (`r09-nfl`, `r08-gcl`, `r06-inl`, `r04-onl`, `r01-rpe`, `choroidea`, `sclera`) qo'shildi va kamera barcha qavslar kadrga sig'adigan qilib moslandi.
   - `S3-photoreceptor`: 6 ta ultrastruktura zonasi qavslari (`rpe-cell`, `cone-outer-segment`, `connecting-cilium`, `inner-segment`, `photoreceptor-perikaryon`, `photoreceptor-synapse`) qo'shildi.

## O'zgargan fayllar
- Commit 1 (CL AG-5 ko'rik tuzatishlari): `src/ui/CellViewer.tsx`, `src/scenes/_example/index.ts`
- Commit 2 (AG-6): `src/cells/{rod,cone,bipolar,horizontal,amacrine,ganglion,muller}.ts`, `src/scenes/S2-retina/index.ts`, `src/scenes/S2-fovea/index.ts`, `src/scenes/S3-photoreceptor/index.ts`, `docs/qa/AG-6-*.jpg`, `docs/handoff/AG-6.md`

## Tekshiruv
- `npx tsc -p tsconfig.app.json --noEmit` → 0 xato.
- `npm run build && rm -rf dist` → muvaffaqiyatli (360 ms).
- `OV_SOURCES=~/Documents/Loyihalar/organum-visus-sources node scripts/validate-content.mjs` → `✅ Kontent valid: 95/112 id (17 pending), 95 savol`.
- **Chrome + Apple M4 Metal GPU (1120×680), 0 konsol/sahifa xatosi:**
  - `S2-retina`: **133 064 uchburchak** (≤ 300k ✅), **61 fps** (Real + AO + hujayralar + 1–10 qavslar ✅)
  - `S2-fovea`: **122 344 uchburchak**, **60 fps** (Real + AO), **61 fps** (H&E + kesim) ✅
  - `S3-photoreceptor`: **31 100 uchburchak**, **60 fps** (Real + AO) ✅
  - 7/7 hujayra modeli (`rod`, `cone`, `bipolar`, `horizontal`, `amacrine`, `ganglion`, `muller`) `CellViewer` da 0 xato bilan ochildi.
- **Screenshotlar (hammasi ≤ 300 KB JPEG):**
  - `docs/qa/AG-6-retina-real.jpg` (113 KB) — `S2-retina` Real + organik qavatlar + hujayralar + 1–10 qavslar
  - `docs/qa/AG-6-retina-cells-off.jpg` (77 KB) — `S2-retina` "Hujayralar" o'chirilgan (10 organik qavat)
  - `docs/qa/AG-6-retina-he-cut.jpg` (127 KB) — `S2-retina` H&E + kesim + virtual preparat
  - `docs/qa/AG-6-cell-rod.jpg` (42 KB) — `CellViewer` (`rod`, 5 qism, disklar + kiprik + ellipsoid + yadro + sferula)
  - `docs/qa/AG-6-cell-ganglion.jpg` (46 KB) — `CellViewer` (`ganglion`, 5 qism, dendritik daraxt + Nissl + akson)
  - `docs/qa/AG-6-fovea-real.jpg` (78 KB) — `S2-fovea` Real + 7 qavat qavslari
  - `docs/qa/AG-6-photoreceptor-real.jpg` (51 KB) — `S3-photoreceptor` Real + 6 zona qavslari

## Manbalar bo'yicha eslatma
- Hujayra shakllari, organellalari (kolbacha lipid tomchisi, tayoqcha 600–1000 disklari, amakrin aksonsizligi, Myuller OLM–ILM tayanchi) va o'lchamlari To'xtayev (400–411-betlar, 11.7–11.12-rasmlar), Ross 8e Ch 24 va `docs/research/dimensions.md` ga asoslangan. Kontent JSON fayllariga tegilmadi.

## Ochiq savollar / qolgan ishlar
- Yo'q.

## Ko'rib chiqish (CL to'ldiradi)
