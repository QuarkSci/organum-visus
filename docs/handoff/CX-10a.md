# CX-10a — Ko‘z olmasi (`S0-bulbus`) va qovoq (`S1-adnexa`) realizmi (agent: AG, branch: `ag/CX-10a`, 2026-12-22)

## Nima qilindi

### 1. `S0-bulbus` (commit `26b8731` + ko‘rik tuzatishlari)
- **Silliq profil va yopiq qavatlar:** Ko‘z olmasi 56-segmentli yopiq yarim-aylanish bilan qayta qurildi (`src/scenes/S0-bulbus/geometry.ts`). Sklera, limb va shox parda aniq umumiy nuqtalarda tutashadi.
- **Tuzilmalar ajratilgan:** `corpus-ciliare`, `processus-ciliares`, `pars-caeca`, `iris`, `camera-anterior`, `camera-posterior` va `vitreous` umumiy chegara egri chiziqlari bilan bir-biridan to‘liq ajratildi; `ora-serrata` atrofidagi qora tirqishlar yopildi (`pars-optica`, `ora-serrata` va `pars-caeca` bitta umumiy tishli chegara `applySharedOraSerration` bilan tutashadi).
- **Tashqi realizm (`details.ts`):** sklera kollagen teksturasi (`noCap`), sfera bo‘ylab silliq Catmull-Rom daraxtsimon shoxlanuvchi episkleral tomirlar (`stain = 'retinal-vessels'`), yassi egri 3 ta to‘g‘ri mushak tasmalari (pay skleraga silliq qo‘shiladi, mushak uning bevosita davomi, qat’iy `z ≤ 0`), ko‘ruv nervi dura qobig‘i + ichki nerv tanasi + markaziy tomirlar + disk markazidan burchaksiz boshlanuvchi to‘r parda tomir arkalari va Sinn tolalari (doim ko‘rinadi, `cellLayer` olib tashlangan).
- `zoomTo` dagi `sclera / choroidea / tunica-vasculosa → 'S1-wall'` saqlandi; 3 parda uchun `layers` qavslari qo‘shildi.

### 2. `S1-adnexa` (commit `f0e7534` + ko‘rik tuzatishlari `b9d5118`)
- **Yoriqsiz qovoq profili (`geometry.ts`, `lid.ts`):** 5 ta umumiy to‘lqinli sirtdan (`palpebra-skin`, `palpebra`, `tarsus`, `conjunctiva` + forniks) yopiq hajmli sagittal blok; umumiy ichki chegaralarda `bevel = 0` (qora yoriqlar yo‘q), faqat tashqi qirralar yumaloqlangan va qovoqning erkin cheti yumaloq qilib tutashtirilgan.
- **Meybomiy bezlari:** markaziy chiqaruv yo‘li (devor + erkin chetga ochiluvchi suyuqlik bo‘shlig‘i) + kalta yon yo‘lchalar + ularga yopishgan zich atsinus to‘plamlari `z = 0` kesimida ham, old yuzada (`z = 15.35`) ham birga ko‘rinadi.
- **Ko‘z yoshi apparati (`lacrimal.ts`):** ko‘z yoshi kanalchalari, qopcha, burun-yosh yo‘li va 6 ta chiqaruv yo‘li devor + bo‘shliq (`stain = 'camera-anterior'`) bilan qurildi; 6 ta chiqaruv yo‘li konyunktiva gumbaziga uzluksiz tutashadi. Ko‘z yoshi bezi bo‘lakchalari yupqa stroma/kapsula bilan birlashtirilgan, mioepitelial hujayralar atsinusga yopishgan, yadrolar seroz hujayralarning bazal qismida yotadi.
- **Mushak, kiprik va hujayralar (`lid.ts`, `cells.ts`):** `m-orbicularis` Poisson-disk bo‘yicha turli o‘lchamdagi zich tutamlar; kiprik follikulasi + Seys + Moll (bo‘shliqli) `z = 0` va old yuzada birga ko‘rinadi; teri va konyunktiva yadrolari uzluksiz qatorlarda, sebotsit yadrolari atsinus ichida (`z = 0` va old yuzada).
- **Qavslar (`index.ts`):** `layers` 1–4 chapdan o‘ngga va yuqoridan pastga kesishmasdan joylashtirilgan.

## O‘zgargan fayllar

- `src/scenes/S0-bulbus/{geometry,details,index}.ts`
- `src/scenes/S1-adnexa/{geometry,lid,lacrimal,cells,index}.ts`
- `docs/qa/CX-10a-bulbus-{real,atlas,he,cells,closeup,mobile}.jpg`
- `docs/qa/CX-10a-adnexa-{real,atlas,he,cells,closeup,mobile}.jpg`
- `docs/handoff/CX-10a.md`

(`S1-lens`, engine, palitra, kontrakt, registry va kontent fayllariga tegilmadi.)

## Tekshiruv

- **Prettier + tsc + build + validator:** `npx prettier --no-semi --single-quote --print-width 180 --check src/scenes/S0-bulbus/*.ts src/scenes/S1-adnexa/*.ts`, `npx tsc -p tsconfig.app.json --noEmit`, `npm run build && rm -rf dist`, `node scripts/validate-content.mjs` — barchasi 0 xato.
- **Brauzer (Chrome + Metal, Apple M4):**
  - `S0-bulbus`: 4 rejim, 3× yaqinlashtirilgan old yuz + tashqi sklera tekshiruvi, Z/X kesim (oq bo‘shliqsiz), **61 fps**, kesim bilan **255 770** uchburchak (≤ 300k), virtual preparatda 45 nuqta / 7 tuzilma mos, `390×844` kadrga sig‘adi, konsol **0** xato.
  - `S1-adnexa`: 4 rejim, 3× yaqinlashtirilgan old yuz (yoriqsiz), Z/X kesim (oq bo‘shliqsiz), Hujayralar kesimdan oldin va keyin, ajratish, **60 fps**, kesim + hujayralar bilan **235 646** uchburchak (≤ 300k), virtual preparatda 21 nuqta / 7 tuzilma mos, `390×844` kadrga sig‘adi, konsol **0** xato.
- **Screenshotlar (barchasi ≤ 95 KB):** `docs/qa/CX-10a-{bulbus,adnexa}-{real,atlas,he,cells,closeup,mobile}.jpg`

## Manbalar bo‘yicha eslatma

- `S0-bulbus`: diametr ~23,7 mm (Bekerman et al. 2014, `dimensions.md`), sklera qalinligi 1,2 / 0,55 / 0,38 mm (To‘xtayev s. 387), shox parda `R = 7,8 mm`, 535 mkm (Doughty & Zaman 2000; To‘xtayev s. 388), gavhar 9,4 × 4,1 mm (Dubbelman et al. 2005).
- `S1-adnexa`: tarzal plastinka 8,2 × 1,1 mm (Wesley et al. 1980, Goold et al. 2009, To‘xtayev s. 412), Meybomiy/Seys/Moll bezlari va teri/konyunktiva tomirlari (To‘xtayev s. 414), ko‘z yoshi bezi 6 chiqaruv yo‘li va drenaj yo‘llari (To‘xtayev s. 415).

## Ochiq savollar / qolgan ishlar

- Yo‘q; `S1-lens` CX-10b da Codex tomonidan bajariladi.

## Ko‘rib chiqish (CL to‘ldiradi)

- 1-ko'rik (`8e14e40`) 🔧, **2-ko'rik (`81c26a1` + CL `b1f52d4`) ✅ — CL, 2026-12-23.** Chrome + Metal: 4 rejim, Z/X/Y kesim, yaqin planlar, 390×844;
  60 fps, kesimda ko'pi bilan 250 272 uchburchak, konsol 0. Preparat nomlari mos, faqat bulbus z=0.35 da 1344 nuqtadan 6 tasi (`camera-posterior`) emas.
- CL tuzatishi: `sagittalLayer`, `closedTube` va mushak tasmasi uchburchaklari ichkariga qaragan edi. `adnexa-real` va `adnexa-closeup` screenshotlari
  tuzatishdan keyin yangilandi, qolganlari undan oldingi holat.
- Qoldi (CX-10a-2, AG): to'r parda tomirlari diskdan bitta dasta bo'lib tushib, keyin buriladi; temporal arkadalar foveani aylanib o'tishi kerak.
