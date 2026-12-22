# CX-10a — Ko‘z olmasi (`S0-bulbus`) va qovoq (`S1-adnexa`) realizmi (agent: AG, branch: `ag/CX-10a`, 2026-12-22)

## Nima qilindi

### 1. `S0-bulbus` (commit `26b8731`)
- **Silliq profil va yopiq qavatlar:** Ko‘z olmasi 56-segmentli yopiq yarim-aylanish bilan qayta qurildi (`src/scenes/S0-bulbus/geometry.ts`). Sklera, limb va shox parda aniq umumiy nuqtalarda tutashadi (bo‘shliq yo‘q).
- **Eski xato tuzatildi:** `corpus-ciliare`, `processus-ciliares`, `pars-caeca`, `iris`, `camera-anterior`, `camera-posterior` va `vitreous` umumiy chegara egri chiziqlari bilan bir-biridan to‘liq ajratildi; endi preparatda nom va tasvir mos keladi.
- **Tashqi realizm (`details.ts`):** sklera yuzasida kollagen tolalar teksturasi (`noCap`), tarmoqlangan episkleral tomirlar (`stain = 'retinal-vessels'`, `noCap`), 3 ta to‘g‘ri mushak payi va qisqa mushak bo‘laklari (`noCap`), ko‘ruv nervi dura qobig‘i + ichki nerv tanasi + markaziy retinal arteriya/vena.
- **Hujayralar va qavslar:** `userData.cellLayer = true` da retinal tomir arkalari va Sinn tolalari; 3 parda (sklera, xorioideya, to‘r parda) uchun `layers` qavslari qo‘shildi. `zoomTo` dagi `sclera / choroidea / tunica-vasculosa → 'S1-wall'` saqlandi.

### 2. `S1-adnexa` (commit `f0e7534`)
- **Haqiqiy qovoq profili (`geometry.ts`, `lid.ts`):** tekis plitalar o‘rniga 5 ta umumiy to‘lqinli sirtdan (`palpebra-skin`, `palpebra`, `tarsus`, `conjunctiva` + yuqori forniks) yopiq hajmli sagittal blok qurildi.
- **Ichki tuzilmalar:** ko‘z doiraviy mushagi (`m-orbicularis`) ko‘ndalang tutamlari (`InstancedMesh`, ±15% jitter), tarzal plastinka ichida 3 qator Meybomiy bezlari (markaziy chiqaruv yo‘li + golokrin atsinuslar, markaziy bez `z = 0` kesimda to‘g‘ri tushadi), levator mushagi va pay tolalari, 6 ta kiprik follikulalari bilan, Seys yog‘ bezlari, Moll apokrin bezlari hamda teri/konyunktiva tomir chigallari (`stain = 'retinal-vessels'`).
- **Ko‘z yoshi apparati (`lacrimal.ts`):** ko‘z yoshi bezi seroz atsinus rozetkalari + mioepitelial hujayralar + 6 ta chiqaruv yo‘li + kattalashtirilgan atsinus kesmasi; drenaj tizimi (ko‘z yoshi kanalchalari, qopchasi va burun-ko‘z yoshi yo‘li) yopiq naychalarda.
- **Hujayralar oynasi va `layers` (`cells.ts`, `index.ts`):** Poisson-disk + ±15% jitter yadrolar (epidermis, orbicularis, tarzal fibroblast, Meybomiy sebotsit, konyunktiva, ko‘z yoshi bezi) va 4 ta asosiy qavat qavsi.

## O‘zgargan fayllar

- `src/scenes/S0-bulbus/geometry.ts`, `src/scenes/S0-bulbus/details.ts`, `src/scenes/S0-bulbus/index.ts`
- `src/scenes/S1-adnexa/geometry.ts`, `src/scenes/S1-adnexa/lid.ts`, `src/scenes/S1-adnexa/lacrimal.ts`, `src/scenes/S1-adnexa/cells.ts`, `src/scenes/S1-adnexa/index.ts`
- `docs/qa/CX-10a-bulbus-{real,atlas,he,cells,mobile}.jpg`
- `docs/qa/CX-10a-adnexa-{real,atlas,he,cells,mobile}.jpg`
- `docs/handoff/CX-10a.md`

(`S1-lens`, engine, kontrakt, registry va kontent fayllariga tegilmadi.)

## Tekshiruv

- **Buyruqlar:** `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` — barchasi 0 xato.
- **Brauzer (Chrome + Metal, Apple M4):**
  - `S0-bulbus`: 4 rejim, Z/X kesim chetdan chetgacha (oq bo‘shliq yo‘q), Hujayralar kesimdan oldin va keyin, **61 fps**, kesim + hujayralar bilan **256 662** uchburchak (≤ 300k), virtual preparatda 45 nuqta / 8 tuzilma (`sclera`, `choroidea`, `retina`, `pars-optica`, `vitreous`, `camera-anterior`, `lens`, `n-opticus`) to‘g‘ri tanlandi, `390×844` kadrga sig‘adi, konsol **0** xato.
  - `S1-adnexa`: 4 rejim, Z/X kesim chetdan chetgacha (oq bo‘shliq yo‘q), Hujayralar kesimdan oldin va keyin, ajratish (explode), **61 fps**, kesim + hujayralar bilan **150 960** uchburchak (≤ 300k), virtual preparatda 13 nuqta / 6 tuzilma (`palpebra`, `m-orbicularis`, `tarsus`, `meibomian`, `conjunctiva`, `glandula-lacrimalis`) to‘g‘ri tanlandi, `390×844` kadrga sig‘adi, konsol **0** xato.
- **Screenshotlar (barchasi ≤ 80 KB):**
  - `docs/qa/CX-10a-bulbus-real.jpg`, `CX-10a-bulbus-atlas.jpg`, `CX-10a-bulbus-he.jpg`, `CX-10a-bulbus-cells.jpg`, `CX-10a-bulbus-mobile.jpg`
  - `docs/qa/CX-10a-adnexa-real.jpg`, `CX-10a-adnexa-atlas.jpg`, `CX-10a-adnexa-he.jpg`, `CX-10a-adnexa-cells.jpg`, `CX-10a-adnexa-mobile.jpg`

## Manbalar bo‘yicha eslatma

- `S0-bulbus`: diametr ~23,7 mm (Bekerman et al. 2014, `dimensions.md`), sklera qalinligi orqada 1,2 mm / ekvatorda 0,55 mm / mushak ortida 0,38 mm (To‘xtayev s. 387), shox parda `R = 7,8 mm`, markaziy qalinlik 535 mkm (Doughty & Zaman 2000; To‘xtayev s. 388), gavhar 9,4 × 4,1 mm (Dubbelman et al. 2005).
- `S1-adnexa`: yuqori tarzal plastinka balandligi ~8,2 mm / qalinligi ~1,1 mm (Wesley et al. 1980, Goold et al. 2009, To‘xtayev s. 412), Meybomiy bezlari (To‘xtayev s. 414), teri va konyunktiva tomir chigallari (To‘xtayev s. 414), ko‘z yoshi bezi 6 chiqaruv yo‘li va ko‘z yoshi kanalchalari (To‘xtayev s. 415).
- Soddalashtirish: `S0-bulbus` dagi tashqi to‘g‘ri mushaklar uchun `registry.json` da alohida `sid` yo‘qligi sababli pay qismi `sclera`, mushak qoldig‘i esa `tunica-fibrosa` (`stain = 'm-orbicularis'`) bilan belgilandi.

## Ochiq savollar / qolgan ishlar

- Yo‘q; `S1-lens` CX-10b da Codex tomonidan bajariladi.

## Ko‘rib chiqish (CL to‘ldiradi)
