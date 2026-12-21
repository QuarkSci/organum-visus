# AG-5 — Vizual poydevor (engine realizmi, organik qavatlar, hujayra ko'ruvchi)   (agent: AG, branch: `ag/AG-5`, 2026-12-21)

## Nima qilindi
1. **Engine yorug'lik, materiallar va yengil AO (`src/engine/Engine.ts`, `src/engine/materials.ts`, `src/engine/ao.ts`):**
   - `Real` rejimida `RoomEnvironment` PMREM + `ACESFilmicToneMapping` (exposure `0.86`, `SRGBColorSpace`) + qiya kalit yorug'lik (`#fff5ea`, `1.18`) + yumshoq hemisphere (`0.32`) + salqin kontur rim yorug'lik (`#b8d4ff`, `0.55`).
   - `src/engine/materials.ts`: `MeshPhysicalMaterial` (`clearcoat: 0` qat'iy saqlangan, `StainClass` bo'yicha roughness `0.50–0.74`, iliq `sheen` — transmission'siz yumshoq subsurface ko'rinish, 128×128 protsedural tileable organik normal xarita). `H&E` va `Sxema` rejimlarida normal/sheen/envMap o'chiriladi va `NoToneMapping` qo'llanadi — H&E ranglari va kesim qopqoqlari (`Caps`) buzilmaydi.
   - `src/engine/ao.ts` (`LightAO`): yarim o'lchamli depth-pass + `clippingPlanes` qo'llovchi yengil SSAO (`CustomBlending` multiply — MSAA, stencil `Caps` va shaffof fonni 100% saqlaydi, faqat `Real` rejimda ishlaydi, `engine.ao.enabled/intensity/radius` orqali sozlanadi).
2. **`src/engine/organic.ts` — CX va AG v2 sahnalari uchun umumiy geometriya kutubxonasi:**
   - Barcha qavatlar yopiq (watertight) manifold `BufferGeometry` qaytaradi (stencil qopqoqlar va H&E virtual preparat bilan to'liq mos).
   - **Qisqa API qo'llanmasi (CX-7/8/9/10 va AG-6 uchun):**
     - `mulberry32(seed)` — deterministik PRNG (barqaror joylashuv va screenshotlar uchun).
     - `wavy(amp, freq, seed?)` — 2-oktavli silliq organik sirt funksiyasi `(x, z) => number`; `constSurface(y)` va `sumSurfaces(...fns)` bilan birlashtiriladi.
     - `organicSlab({ w, d, top, bottom, bevel?, seg?, segX?, segZ?, uvScale? })` — ikki sirt orasidagi yopiq, yumaloq qirrali (bevel) organik qavat. Qo'shni qavatlarga bir xil chegaraviy sirt funksiyasini uzatsangiz, bo'shliqsiz jipslashadi.
     - `curvedPatch(R, { arcX?, arcZ?, w?, d?, top, bottom, bevel?, seg?, centerY?, uvScale? })` — `R` radiusli sfera bo'lagidagi yopiq organik qavat (shox parda, sklera, xorioideya uchun; cho'qqisi `y ≈ centerY + top(0, 0)`).
     - `scatter2D({ w, d, minDist, seed?, maxCount?, pad?, mask? })` — Bridson Poisson-disk 2D nuqtalar `[x, z][]` (katak panjara emas, organik zichlik).
     - `instanceCells(geo, mat, points, { sid?, cellLayer?, noCap?, y?, scale?, jitter?, rotY?, tilt?, alignNormal?, seed? })` — `InstancedMesh` (±15% o'lcham jitter, burilish, standart `userData.cellLayer = true`).
     - `instanceCellPair(pair, bodyMat, nucMat, points, opts?)` — hujayra tanasi va yadrosini bitta `instanceMatrix` bilan juftlab `THREE.Group` ga joylaydi.
     - Hujayra geometriyalari (har biri `{ body, nucleus }` qaytaradi): `cellSquamous`, `cellCuboidal`, `cellColumnar`, `cellHexPrism`, `cellSpindle`, `cellStellate`.
3. **"Hujayralar" tugmasi, Qavat qavslari va Hujayra ko'ruvchi (`src/ui/**`, `src/cells/index.ts`, `src/store/useOV.ts`):**
   - `BottomDock.tsx`: `userData.cellLayer` mavjud sahnalarda **"Hujayralar"** (`uz`/`la`/`en`) tugmasi chiqadi (`useOV.getState().setCells(...)`).
   - `LayerBrackets.tsx`: `SceneModule.layers` bo'yicha atlas uslubidagi raqamlangan (`1`, `2`, `3`…) qavslar; kesim tekisligiga va `explode` siljishiga moslashadi, bosilganda qavatni tanlaydi, viktorina (`hideNames`) paytida yashiriladi.
   - `src/cells/index.ts`: `import.meta.glob('./*.ts')` orqali `src/cells/<sid>.ts` fayllarini yuklaydi; `_example.ts` faqat alohida `keratocyte.ts` yo'qligida zaxira sifatida ulanadi (CX-7 B bilan konflikt bo'lmaydi).
   - `src/ui/CellViewer.tsx` + `Inspector.tsx`: tanlangan `sid` uchun hujayra modeli mavjud bo'lsa, Inspector'da **"Hujayrani ko'rish"** tugmasi chiqadi → alohida 3D oyna (PMREM + ACES + OrbitControls + SVG yorliq chiziqlari + qism ustiga bosish/hover + pastki izoh satri).
4. **v2 namunaviy sahna va hujayra modeli (`src/scenes/_example/index.ts`, `src/cells/_example.ts`):**
   - `_example`: 3 ta organik to'lqinli qavat (`organicSlab` + `wavy`), old kesim yuzasida hujayralar oynasi (bazal ustunsimon, yuza yassi, stromal keratositlar, endoteliy olti burchakli mozaikasi), `layers` 1–3, `explode`, `light-path` animatsiyasi.
   - `src/cells/_example.ts`: `keratocyte` uchun 5 qismli 3D model (`soma`, `nucleus`, `processes`, `rer`, `junctions`).

## O'zgargan fayllar (hammasi AG-5 "Tegadigan fayllar" ro'yxatida)
- `src/engine/Engine.ts`, `src/engine/materials.ts`, `src/engine/ao.ts`, `src/engine/organic.ts`
- `src/store/useOV.ts`
- `src/cells/index.ts`, `src/cells/_example.ts`
- `src/ui/CellViewer.tsx`, `src/ui/LayerBrackets.tsx`, `src/ui/v2.css`, `src/ui/BottomDock.tsx`, `src/ui/Inspector.tsx`, `src/ui/SceneView.tsx`, `src/ui/strings.ts`
- `src/scenes/_example/index.ts`
- `docs/qa/AG-5-*.jpg`, `docs/handoff/AG-5.md`
- (`src/contract.ts`, `src/App.tsx`, `src/index.css`, `content/**` ga **tegilmadi**.)

## Tekshiruv
- `npx tsc -p tsconfig.app.json --noEmit` → 0 xato.
- `npm run build && rm -rf dist` → muvaffaqiyatli (423 ms).
- `OV_SOURCES=~/Documents/Loyihalar/organum-visus-sources node scripts/validate-content.mjs` → `✅ Kontent valid: 95/112 id (17 pending), 95 savol`.
- **Regressiya (Chrome + Apple M4 Metal GPU, 1120×680):** barcha 9 ta v1 sahna (`S0-bulbus`, `S1-cornea`, `S1-uvea`, `S1-lens`, `S2-retina`, `S2-fovea`, `S3-photoreceptor`, `S1-adnexa`, `S0-development`) Real / H&E + kesim + virtual preparat / Sxema rejimlarida sinovdan o'tdi → **0 konsol xatosi, 0 sahifa xatosi**.
- **FPS (Apple M4 Metal):**
  - `S2-fovea` (H&E + kesim): **61 fps** (≥ 50 fps ✅)
  - `S2-fovea` (Real + kesim + AO): **60 fps** (≥ 50 fps ✅)
  - `_example` v2 (Real + AO + hujayralar + qavslar): **61 fps** (≥ 50 fps ✅)
- **Screenshotlar (hammasi ≤ 300 KB JPEG):**
  - `docs/qa/AG-5-example-real.jpg` (55 KB) — `_example` v2 Real + organik qavatlar + hujayralar + qavat qavslari (1–3)
  - `docs/qa/AG-5-example-cells-off.jpg` (49 KB) — `_example` v2 "Hujayralar" o'chirilgan holat
  - `docs/qa/AG-5-example-he-cut.jpg` (73 KB) — `_example` v2 H&E + kesim + virtual preparat + kesimga yopishgan qavslar
  - `docs/qa/AG-5-cell-viewer.jpg` (43 KB) — `CellViewer` (`keratocyte`, 5 qism, SVG yorliq chiziqlari, faol qism izohi)
  - `docs/qa/AG-5-retina-real.jpg` (101 KB) — `S2-retina` yangi yorug'lik/material/AO bilan
  - `docs/qa/AG-5-fovea-he-cut.jpg` (71 KB) — `S2-fovea` H&E + kesim + virtual preparat (61 fps)

## Manbalar bo'yicha eslatma
- Kontent JSON fayllariga tegilmadi. `_example` shox parda qalinlik nisbatlari (epiteliy 50 mkm, stroma 450 mkm, endoteliy ~5–8 mkm) va `keratocyte` o'lchami (`≈ 35–50 × 2–3 mkm`) oldingi `docs/research/dimensions.md` va Ross 8e Ch 24 ma'lumotlariga mos.

## Ochiq savollar / qolgan ishlar
- Yo'q. CX-7 B `src/cells/keratocyte.ts` ni qo'shganda `src/cells/index.ts` avtomatik ravishda uni `_example.ts` o'rniga tanlaydi.

## Ko'rib chiqish (CL to'ldiradi)

**CL, 2026-12-21 — ✅ birlashtirildi.** Qamrov ✅, tsc + build + validator ✅, M4 GPU'da konsol 0, regressiya yo'q, `_example` 147k uchburchak.
AG-6 ni boshlashdan oldin tuzating (shu ikkisi AG-6 ning birinchi commiti bo'lsin):
1. `CellViewer`: model bounding box bo'yicha oynaga avtomatik sig'dirilsin (~65% balandlik/kenglik), boshlang'ich kamera qiya (3/4) burchakda;
   yorliq chiziqlari hujayra ustidan kesib o'tmasin (o'ng/chap tomonga qismning ekrandagi o'rniga qarab taqsimlansin).
2. `_example`: hujayralar 10.1.2 bo'yicha faqat kesim yuzasi yonidagi "oyna"da (masalan old yuzadan ~30 mkm chuqurlikkacha), qolgan hajm
   to'qima sirti — CX namunadan nusxa oladi, shuning uchun namuna mezonni ko'rsatishi kerak.
Ixtiyoriy: Real rejimda stroma kulrang shaffof quti bo'lib ko'rinadi — to'qimaga o'xshash yarim shaffof rang (CX-8 ham hal qiladi).
