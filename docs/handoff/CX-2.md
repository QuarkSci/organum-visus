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
