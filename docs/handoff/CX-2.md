# CX-2 — Ko‘z olmasi va shox parda (agent CX, `cx/CX-2`, 2026-12-10)

## Nima qilindi

- `S0-bulbus` ko‘z olmasining meridional yarim kesimini quradi. Kesimda uch parda, gavhar, shishasimon tana va uning kanali, oldingi va orqa kameralar, rangdor parda, kiprikli tana, ora serrata, sariq dog‘, ko‘ruv nervi diski va nerv ko‘rinadi. `zoomTo` orqali shox pardadan mikroskopik sahna ochiladi.
- `S1-cornea` besh qavatni oldingi epiteliyning uch xil hujayrasi, stromadagi kesishuvchi kollagen tutamlari va keratositlar hamda olti burchakli endoteliy bilan ko‘rsatadi. Qavatlarni ajratish va H&E kesimi ishlaydi. Takrorlanuvchi hujayralar instanslangan.
- Limb kesimida trabekulalar oralig‘i va Shlemm kanali ko‘rinadi. Suvsimon suyuqlik animatsiyasi kiprikli o‘simtalardan episkleral venalargacha sakkiz bosqichni ko‘rsatadi. Ochiq burchakli glaukoma animatsiyasida trabekulyar qarshilik oshib, zarrachalarning ko‘pi to‘r oldida to‘planadi.

## O‘zgargan fayllar

- `src/scenes/S0-bulbus/index.ts`
- `src/scenes/S1-cornea/{index,flow}.ts`
- `docs/qa/CX-2-*.png` va `docs/handoff/CX-2.md`

## Tekshiruv

- `npx tsc -p tsconfig.app.json --noEmit`, `npm run build` va `node scripts/validate-content.mjs` o‘tdi. Validator 95/95 ID va 95 ta savolni tasdiqladi. Build asosiy ilova to‘plami 1 200 kB chegarasidan katta ekanini eslatdi.
- Chrome sinovida shox pardani bosganda Inspector ochildi, ikki marta bosganda `S1-cornea`ga o‘tildi. Sxema, H&E, kesish va ajratish ishladi. Oddiy oqim venalarga yetdi. Glaukoma animatsiyasida to‘siq va zarrachalar ko‘rindi, to‘xtatilganda ikkalasi yashirildi. Konsolda xato kuzatilmadi.
- Apple M4 / ANGLE Metal, 900 × 560, har rejimda 2 soniyalik o‘lchov. Ko‘z olmasi Real rejimida 33 816, H&E kesimida 73 982 uchburchak. Shox parda Real rejimida 47 728, H&E kesimi va qavatlari ajratilganda 130 210 uchburchak. Barcha o‘lchovlarda 60 FPS.
- Skrinshotlar. [Ko‘z olmasi](../qa/CX-2-bulbus-real.png) · [Shox parda, Sxema](../qa/CX-2-cornea-schema.png) · [H&E kesimi va ajratilgan qavatlar](../qa/CX-2-cornea-he-cut.png) · [Trabekulyar qarshilik animatsiyasi](../qa/CX-2-cornea-outflow.png).

## Manbalar bo‘yicha eslatma

- Makromodelning ekvatorial diametri 23,7 mm. Markaziy shox parda blokining umumiy qalinligi 535 mkm. Qavatlar oldindan orqaga 53, 12, 455, 10 va 5 mkm. Morfometriya uchun AG-0 ning `docs/research/dimensions.md` (commit `2efd3c6`) hamda Bekerman va Doughty/Zaman ishlari ishlatildi. [Ko‘z olmasi morfometriyasi](https://pmc.ncbi.nlm.nih.gov/articles/PMC4238270/) · [Shox parda qalinligi meta-tahlili](https://pubmed.ncbi.nlm.nih.gov/10734239/).
- Vizual etalon Yushkantseva va Bykov atlasidagi 59-bet, 125–126-rasmlar hamda 61-bet, 129-rasm. Modeldagi limb va suyuqlik yo‘li o‘quv sxemasi sifatida qisqartirilgan, 535 mkm o‘lchov chapdagi markaziy blokka tegishli.

## Ochiq savollar / qolgan ishlar

- Uvea, gavhar, to‘r parda va fovea uchun navigatsiya yo‘nalishlari ularning sahnalari qo‘shilganda ochiladi.

## Ko‘rib chiqish (CL to‘ldiradi)

### CL xulosasi — 2026-12-10, `460bb65`

**Holat:** ✅ birlashtirishga tayyor, limb proporsiyasi CX-3 boshida majburiy tuzatiladi (pastda 1-band).

**Scope:** faqat ruxsat etilgan fayllar (`src/scenes/S0-bulbus/**`, `src/scenes/S1-cornea/**`, `docs/qa/CX-2-*`, `docs/handoff/CX-2.md`). `content/**`, kontrakt va engine'ga tegilmagan.

**Integratsiya** (`master` `a59bf1a` + CX-2, vaqtinchalik worktree): tsc 0 xato, build o'tdi, validator 95/95 id va 95 savol.
Brauzerda tekshirildi: S0 Real, S0 H&E kesimi (Z −0,3 va +0,9), S1 H&E kesimi (Z va X). CL-1a virtual preparati ikkala sahnada ishladi, konsolda xato yo'q.

**Kontrakt va 3D qoidalari:** hamma bosiladigan mesh'da `userData.sid` bor, materiallar faqat `ctx.material()`, yordamchi meshlar `helper`.
Geometriya yopiq (lathe + ikki meridian yuzasi, box, cylinder, extrude), takroriy hujayralar InstancedMesh. `zoomTo` AI.md dagi barcha yo'nalishlarni qamraydi.

**O'lchamlar (`docs/research/dimensions.md` bilan solishtirildi):**
- S0: diametr 23,7 mm ✓, aksial uzunlik ≈24,8 mm ✓, oldingi kamera chuqurligi ≈3,0 mm ✓, shox parda radiusi 7,8 mm ✓, gavhar 4,45 × 9,46 mm ✓.
  Sklera 1,2 / 0,55 / 0,38 mm (orqa qutb / ekvator / mushaklar ortida) ✓. Xorioideya 0,24 → 0,12 mm ✓. To'r parda 0,29 → 0,15 mm ✓.
  Ko'ruv nervi ≈2,9 mm ✓, disk–fovea oralig'i ≈4,1 mm ✓.
- S1 markaziy blok: 53 / 12 / 455 / 10 / 5 mkm = 535 mkm ✓. Endoteliy ≈22 mkm ✓. Shlemm kanali 250 × 40 mkm ✓ (etalon 280 × 40).

**Tuzatish kerak (CX-3 ning birinchi ishi):**
1. **Limb/burchak sxemasining masshtabi aralash.** Shlemm kanali haqiqiy o'lchamda, lekin uning atrofi 3–8 baravar kichraytirilgan. Sahnada bitta "1 birlik = 10 mkm" masshtab chizig'i bor, shuning uchun bu talabani chalg'itadi: rangdor parda shox parda epiteliysidan ham yupqa ko'rinadi. AI.md 2.6 ga zid.

   | Tuzilma | Modelda | Etalon |
   |---|---|---|
   | Rangdor parda | ≈50–90 mkm | ≈400 mkm |
   | Kiprikli tana | ≈200 mkm | ≈700 mkm |
   | Periferik shox parda | ≈100 mkm | ≈650 mkm |
   | Limb eni | 600 mkm | ≈1200 mkm |
   | Trabekulyar to'r | 210 × 90 mkm | ≈600 × 140 mkm |
   | Oldingi kamera chuqurligi | ≈520 mkm | ≈3000 mkm |

   **Ikki yo'l:**
   - Burchakni haqiqiy o'lchamga keltirish. Kerak bo'lsa blokdan o'ngga surib, kamerani `frame` bilan moslash.
   - Yoki burchakni sahnadan olib tashlab, faqat limb-trabekula-Shlemm qismini haqiqiy o'lchamda qoldirish.
2. (kichik) S0 dagi shox parda bir xil 0,55 mm qalinlikda. Periferiyada ≈0,65–0,7 mm gacha qalinlashishi kerak.
3. (eslatma) CX-1 xulosasidagi 4 ta kontent ishi hali bajarilmagan: xorioideya `diff` raqami, shablon `note_uz`, bowman `kind: typo`, umumiy `extra` faktlar. Ular ham CX-3 bilan birga bajariladi.

**CL tomonidagi ish (CX emas):** engine shaffof meshlarga qopqoq chizmaydi. Shu sababli S0 virtual preparatida shox parda va gavhar ko'rinmaydi (ular `opacity` 0,58 va 0,83). Buni CL engine'da tuzatadi: shaffof tuzilmalar ham kesimda qopqoq oladi, preparatda esa doim to'liq ko'rinadi.

**Screenshot:** `docs/qa/CL-review-CX2-bulbus-he.png`, `docs/qa/CL-review-CX2-cornea-he.png`.
