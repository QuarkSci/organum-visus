# CX-7 — v2 kontenti va hujayra modellari (CX, cx/CX-7, 2026-12-21)

## Nima qilindi

A qismida 17 tuzilma uchun gistologiya, vazifa va H&E tavsifi yozildi. Oltita yangi L2 tuzilmaning har biriga savol qo‘shildi. Sklera, kiprikli mushak va kiprikli o‘simta uchun uchta tartiblash mashqi, mushak uchun qo‘shimcha tanlov savoli bor.

## O‘zgargan fayllar

- content/eye/wall.json, content/eye/uvea.json, content/eye/cornea.json
- content/quiz.json, content/registry.json (17 yozuvning pending va tox maydonlari)
- docs/research/dimensions.md, docs/handoff/CX-7.md

## Tekshiruv

TypeScript va production build muvaffaqiyatli yakunlandi. Vite asosiy JS fayli 1200 kB chegarasidan oshishini bildirdi. Validator mahalliy To‘xtayev matni bilan 112/112 id, 0 pending, 105 savolni tasdiqladi.

## Manbalar bo‘yicha eslatma

Sklera tutamlari uchun 387-bet, kornea plastinkalari uchun 389-bet, kiprikli tana va xorioideya uchun 396–399-betlar tekshirildi. Skleraning uch qavatga ajratilishi va xoriokapillyar endoteliy fenestralarining yo‘nalishi Ross 8e, 24-bobga tayandi. Kiprikli bazal plastinka yozuvi stromaga qaragan pigmentli epiteliy bazal membranasini ifodalaydi. Limb hujayrasi diametri va kornea lamellasi qalinligi uchun tadqiqot havolalari o‘lchamlar jadvalida berildi.

## B qismi — hujayra modellari

AG-5 va A qismi birlashtirilgan `2f2195c` asosida `src/cells/` ichiga 14 ta mustaqil CellModel qo‘shildi. Har bir fayl nomi registry id bilan bir xil. Model va qismlar nomlari o‘zbekcha, lotincha va inglizcha. Har bir meshda hujayra id va qism id bor.

| Guruh | Modellar | Shakl va masshtab uchun manba |
|---|---|---|
| Shox parda | cornea-epi-basal, cornea-epi-wing, cornea-epi-squam, keratocyte, cornea-endo | To‘xtayev, 388–390-betlar (kontentdagi iqtiboslar), Ross 8e, Ch 24. Keratosit uchun AG-5 namunasi, endoteliy uchun dimensions.md. Oldingi epiteliy hujayralarining eni va yuzaki hujayra qalinligi uchun [Clinical applications of corneal confocal microscopy](https://pmc.ncbi.nlm.nih.gov/articles/PMC2693976/). |
| Sklera va xorioideya | scleral-fibroblast, melanocyte-choroid, choriocap-endo | To‘xtayev, 387 va 399-betlar (wall.json). Ross 8e, Ch 24. Fenestrali yupqa soha yuzadan ko‘rsatilgan, diafragmalar ko‘rinishi uchun kattalashtirilgan. |
| Kiprikli tana | ciliary-pig-epi, ciliary-npe, m-ciliaris | To‘xtayev, 397–398-betlar (uvea.json), Ross 8e, Ch 24. Epiteliy juft qavatining qalinligi alohida hujayra o‘lchami sifatida ishlatilmadi. |
| Retina va gavhar | rpe-cell, lens-epi, lens-fibers | dimensions.md, To‘xtayevning retina va gavhar kontentida keltirilgan manbalari, Ross 8e, Ch 24. RPE foveal proporsiyada. Yetilgan yadrosiz gavhar tolasining qisqa bo‘lagi 9:2 ko‘ndalang nisbatda. |

## B qismi tekshiruvi

- TypeScript va production build o‘tdi. Validator 112/112 id, 0 pending va 105 savolni tasdiqladi.
- 14 model registr orqali yuklandi. Uch tildagi qism nomlari, mesh identifikatorlari, qism qamrovi va geometriya koordinatalari tekshirildi.
- Chromium/SwiftShader bilan 900 × 620 oynada har bir model inspektordagi tugma orqali ochildi, qism yorlig‘i bosildi va ko‘ruvchi Escape bilan yopildi. Sinovda sahifa va konsol xatolari kuzatilmadi.
- 14 ta ko‘ruvchi skrinshotidan tuzilgan kontakt varaq: `docs/qa/CX-7-cells.jpg` (255 407 bayt).

## Ochiq savollar / qolgan ishlar

Apple M4 apparatidagi FPS o‘lchanmadi. O‘lchami uchun alohida ishonchli son aniqlanmagan hujayralarda o‘lcham satri bo‘sh qoldirildi.

## Ko‘rib chiqish (CL to‘ldiradi)

**CL, 2026-12-21 — A qism ✅ birlashtirildi** (lokal klondan, push qilinmagan: Codex muhitida github.com DNS yo'q).
Qamrov ✅, tsc + build ✅, validator 112/112 / 0 pending / 105 savol. To'xtayev 5/5 ✅ (387, 396, 398-betlarda iqtibos aynan).
Xalqaro: `limbal-stem` ✅, `choriocap-endo` ✅, `ciliary-basal` 3-fakti noaniq edi — CL tuzatdi: "Orqada xorioideyaning Brux membranasiga
(bazal kompleks) davom etadi." B qism: `git fetch /Users/apple/Documents/Loyihalar/organum-visus master && git merge FETCH_HEAD`, keyin 14 model.

**CL, 2026-12-21 — B qism ✅ birlashtirildi** (lokal `5231825`). Qamrov ✅, tsc + build ✅, validator 112/112, 14/14 model ochiladi.
Keyingi vazifalarda tuzating: `lens-fibers` — olti burchakli ko'ndalang kesim ko'rinsin (CX-10); `cornea-epi-wing` — qanotlar bazal
hujayralar ustiga yopiladigan o'simtalar bo'lsin, ellips emas (CX-8); bo'sh `size` satrlari (6 ta) manbali to'ldirilsin.

