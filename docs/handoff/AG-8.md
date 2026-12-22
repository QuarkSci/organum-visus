# AG-8 — "Rangli" (Atlas) rejimi + AO va kesim yadrolari tuzatishi (agent: AG, branch: `ag/AG-8`, 2026-12-22)

## Nima qilindi

### 1-commit (`a484d30`) — `docs/handoff/AG-6-review.md` (2-ko'rik) tuzatishlari
1. **AO nuqtali to'ri (`src/engine/ao.ts`):**
   - Oldingi 1-bosqichli to'liq o'lchamli IGN (blur'siz) kompozit o'rniga yarim o'lchamli 4-bosqichli oqim joriy qilindi: (1) half-res depth, (2) 16-namunali raw AO + musbat tangent-tekislik balandlik bias'i (`smoothstep`), (3) ajratilgan chuqurlikka sezgir (bilateral) Gaussian blur (H → `blurRT`, V → `aoRT`), (4) chiziqli (`LinearFilter`) multiply kompozit (`.studio` foni va alpha saqlanadi).
   - DPR 1 va DPR 2 da yaqin zoomda sirtlardagi katak-nuqta to'r to'liq yo'qoldi; chuqurchalarda yumshoq AO soyasi saqlandi (`__engine.ao.enabled = false` bilan solishtirildi).
2. **S2-retina H&E kesimida ichi bo'sh yadrolar (`src/scenes/S2-retina/index.ts`):**
   - ONL (`r04-onl`, 1 555 yadro) va INL (`r06-inl`, 734 yadro) `InstancedMesh` laridan `noCap: true` olib tashlandi; yadro geometriyasi sifatida `mergeVertices` bilan silliqlangan yopiq 20-uchburchakli ikosaedr ishlatildi.
   - H&E Z-kesimida barcha kesilgan yadrolar to'liq yopiq binafsha qopqoq bilan ko'rinadi; kesimli jami uchburchaklar **268 484** (≤ 300k byudjet ichida), **60 FPS**.

### 2-commit — "Rangli" (`'atlas'`) rejimi
1. **`src/engine/palette.ts`:**
   - `StainClass` bo'yicha to'yingan, yumshoq darslik/atlas palitrasi (`ATLAS`) va barcha asosiy tuzilmalar (shu jumladan 17 ta v2 `S1-wall` / `S1-uvea` / `S1-cornea` id'lari) uchun `ATLAS_OVERRIDE` qo'shildi.
   - Yonma-yon qavatlar aniq ajraladi: shox parda (5 qavat: binafsha epiteliy → och ko'k Boumen → pushti stroma → ko'k Dessemet → binafsha endoteliy), to'r parda (10 qavat + ko'k tayoqcha / to'q sariq kolbacha / yashil bipolyar / zarg'aldoq Myuller / binafsha ONL-INL-GCL), uvea (rangdor parda 5 qavat, kiprikli tana, xorioideya), ko'z devori, gavhar, qovoq.
   - `REAL`, `HE` va `SCHEMA` ranglari o'zgarmadi.
2. **`src/engine/materials.ts` va `src/engine/Engine.ts` (faqat `applyMode`):**
   - `'atlas'` rejimi uchun alohida `THREE.NeutralToneMapping` (exposure `0.92`), yumshoq `hemi`/`key`/`rim` balansi, pasaytirilgan `envMapIntensity` (0.42×) va o'z rangiga yaqin yengil `sheen` (0.25×) qo'shildi — ACES tufayli ranglar oqarib ketmaydi.
   - `'real'`, `'he'` va `'schema'` rejimlari ko'rsatkichlari o'zgarishsiz qoldi.
3. **`src/ui/CellViewer.tsx`:**
   - `useOV` dan `mode` o'qiladi: `'atlas'` faol bo'lsa hujayra ko'ruvchi `'atlas'` ranglari va `NeutralToneMapping` yorug'ligi bilan ochiladi; boshqa rejimlarda `'real'` saqlanadi.

## O'zgargan fayllar (hammasi AG-8 "Tegadigan fayllar" ro'yxatida)
- `src/engine/ao.ts`
- `src/scenes/S2-retina/index.ts`
- `src/engine/palette.ts`
- `src/engine/materials.ts`
- `src/engine/Engine.ts` (faqat `applyMode`)
- `src/ui/CellViewer.tsx`
- `docs/qa/AG-8-fix-*.jpg` (4 ta), `docs/qa/AG-8-*.jpg` (9 ta)
- `docs/handoff/AG-8.md`

Kontrakt (`src/contract.ts`), `Header`, `caps.ts`, `slide.ts` va boshqa sahnalarga tegilmadi.

## Tekshiruv
- `npx tsc -p tsconfig.app.json --noEmit` — **0 xato**
- `npm run build` — **0 xato** (`dist/` o'chirildi)
- `node scripts/validate-content.mjs` (`OV_SOURCES=~/Documents/Loyihalar/organum-visus-sources`) — **✅ 112/112 id (0 pending), 105 savol, 0 xato**
- **10 sahna × 4 rejim** (`real`, `atlas`, `he`, `schema`) — Apple M4 Metal GPU:
  - Konsol va sahifa xatolari: **0**
  - 4 rejim almashib `real` ga qaytganda ranglar tiklanishi: **10/10 sahnada 0 farq**
  - `'atlas'` rejimida FPS: `S0-bulbus` 61, `S1-cornea` 61, `S1-uvea` 61, `S1-lens` 60, `S2-retina` 61, `S2-fovea` 60, `S3-photoreceptor` 60, `S1-adnexa` 60, `S0-development` 61, `_example` 61 (**barchasi ≥ 60 FPS**).
  - `S2-retina` H&E + Z-kesim: **268 484 uchburchak** (≤ 300k), **60 FPS**.
- **Screenshotlar (barchasi ≤ 197 KB):**
  - 1-commit tuzatishlari: `docs/qa/AG-8-fix-ao-dpr1.jpg` (41 KB), `docs/qa/AG-8-fix-ao-dpr2.jpg` (111 KB), `docs/qa/AG-8-fix-ao-off.jpg` (41 KB), `docs/qa/AG-8-fix-retina-he-clip.jpg` (98 KB)
  - Real vs Rangli (Atlas): `docs/qa/AG-8-cornea-real.jpg` / `AG-8-cornea-atlas.jpg`, `docs/qa/AG-8-retina-real.jpg` / `AG-8-retina-atlas.jpg`, `docs/qa/AG-8-uvea-real.jpg` / `AG-8-uvea-atlas.jpg`, `docs/qa/AG-8-cell-real.jpg` / `AG-8-cell-atlas.jpg`, `docs/qa/AG-8-mobile-atlas.jpg` (390×844, 197 KB).

## Manbalar bo'yicha eslatma
- Kitob/atlas rasmlari repoga ko'chirilmadi; ranglar darslik/atlas uslubi (to'qima turlari bo'yicha ajratish) uchun kodda tanlandi, kontent JSON o'zgarmadi.

## Ochiq savollar / qolgan ishlar
- Yo'q. `CX-8`, `CX-9` va `CX-10` sahnalari `S1-wall` / yangi id'larni qo'shganda `ATLAS_OVERRIDE` dagi ranglarni avtomatik oladi.

## Ko'rib chiqish (CL to'ldiradi)
