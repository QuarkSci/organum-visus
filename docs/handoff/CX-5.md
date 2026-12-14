# CX-5 — Tayoqcha va kolbacha (CX, `cx/CX-5`, 2026-12-14)

## Nima qilindi

- S2-retinadan tayoqcha yoki kolbachani ikki marta bosib S3 sahnasiga o‘tiladi. Yonma-yon joylashgan hujayralar tepasida apikal o‘simtalari bilan bitta pigment epiteliotsiti (RPE) bor.
- Tayoqchaning tashqi segmentida membranadan ajralgan dumaloq disklar, kolbachada esa umumiy membrana bilan tutashgan burmalar bor. Ikkalasida bog‘lovchi kiprikcha, ichki segment mitoxondriyalari, yadro va akson tasvirlandi. Kolbacha ellipsoidida lipid tomchisi, aksonlar uchida tayoqcha sferulasi va kolbacha pedikulasi ko‘rsatilgan.
- Uchta animatsiya: to‘rt qadamli fototransduksiya, disk hosil bo‘lishidan RPE fagotsitozigacha bo‘lgan yangilanish va melanosomalarning apikal o‘simtalarga borib, hujayra tanasiga qaytishi.
- Oltita S3 tuzilmasi va RPE bosiladi. Geometriyalar yopiq, H&E ranglari `ctx.material(sid)` orqali olinadi.

Sahna masshtabi **1 birlik = 0,1 mkm**. Geometriya mkm’da qurilib, sahnaga 10 koeffitsiyent bilan qo‘yildi.

| Tuzilma | Modeldagi o‘lcham (mkm) |
| --- | --- |
| Tayoqcha tashqi segmenti | 25 uzunlik × 2 diametr |
| Kolbacha tashqi segmenti | 13 uzunlik × tagida 3, uchida 1 diametr |
| Bog‘lovchi kiprikcha | 1,05 uzunlik × 0,28 diametr |
| Ichki segmentlar | tayoqcha 21 × 2, kolbacha 29 × 5,5 |
| Sinaptik uchlar | sferula 2,4, pedikula 8 diametr |
| RPE tanasi | 10 balandlik × 20,8 kenglik |

## O‘zgargan fayllar

- `src/scenes/S3-photoreceptor/index.ts` va `motion.ts`
- `docs/qa/CX-5-*.png` va `docs/handoff/CX-5.md`

## Tekshiruv

- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` muvaffaqiyatli. Validator 95/95 ID va 95 savolni tasdiqladi. Vite asosiy paket hajmi chegarasi bo‘yicha ogohlantirdi.
- Chrome, Apple M4 (ANGLE Metal), 960×620. Real va H&E rejimlarida 60 fps. S3 geometriyalari instanslar va animatsiya belgilarini hisobga olganda 38 364 uchburchakdan iborat. Takroriy uchlar birlashtirib tekshirilganda 16 ta alohida geometriyaning har bir qirrasi qarama-qarshi yo‘nalgan ikki uchburchakka tegishli.
- S2-retina orqali kirish, olti S3 ID va RPE’ni bosish, Z bo‘yicha kesim, H&E virtual preparati, animatsiyalarning har bir bosqichi va yakunda boshlang‘ich holatga qaytish tekshirildi.
- Skrinshotlar: [H&E](../qa/CX-5-he.png), [fototransduksiya](../qa/CX-5-phototransduction.png), [disk yangilanishi](../qa/CX-5-renewal.png), [melanosomalar](../qa/CX-5-melanosomes.png).

## Manbalar bo‘yicha eslatma

| To‘xtayevdagi asos | Bet va rasm | Matndan aynan |
| --- | --- | --- |
| Tayoqchada ajralgan disklar, kolbachada tutash burmalar | 403, 11.9-rasm 404-betda | «plazmatik mеmbranadan batamom ajralgan, ya’ni to‘liq disklardir» va «tashqi sеgmеnt burmalari hujayra qobig‘idan ajralmaydi» |
| Kolbacha ellipsoidi | 404, 11.9-rasm | «lipid tomchisidan va uni atrofida» |
| Fototransduksiya bosqichlari | 405, 11.10-rasm | «rodopsining tarkibi o‘zgaradi.» va «Na+-kanallarining yopilishiga olib kеladi.» |
| Disklar soni va to‘liq yangilanish muddati | 412 | «80 ga yaqin disk еmirilib, o‘rniga shunchasi hosil bo‘ladi.» va «hujayraning yangilanish jarayoni 9-12 kun davom etadi.» |
| RPE fagotsitozi | 412 | «har biri 30-40 disk tutgan 60-120 ta fagosoma» |
| Pigmentning yorug‘lik va qorong‘ilikka javobi | 409 | «o‘simtalariga yo‘nalib, fotorеtsеptorlarning o‘simtalarini» va «qorong‘ida esa (kеchasi) sitoplazmada» |

- Yushkantseva–Bykov atlasining 61-betidagi 129-rasm H&E ko‘rinishiga, 130-rasm fotoretseptor ultrastrukturasiga vizual etalon bo‘ldi.
- Shakl va proporsiyalar markazdan tashqaridagi fotoretseptorlar uchun tanlandi. RPE eni va hujayralar oralig‘i yonma-yon ko‘rsatish uchun tanlangan model qiymatlari. 108 ta disk, 52 ta burma va animatsiya tezligi o‘quv sxemasida ajratib ko‘rish uchun soddalashtirildi. [Webvision, tashqi va ichki segmentlar](https://retina.anatomy.upenn.edu/pdfiles/5807.pdf#page=9), [kiprikcha o‘lchami](https://pmc.ncbi.nlm.nih.gov/articles/PMC5886464/), [pedikula](https://www.ncbi.nlm.nih.gov/books/NBK11522/?report=printable), [RPE balandligi](https://pmc.ncbi.nlm.nih.gov/articles/PMC8941496/).
- Fototransduksiya yakunida glutamat ajralishining kamayishi ko‘rsatilgan. [Webvision, fototransduksiya](https://www.ncbi.nlm.nih.gov/books/NBK52768/?report=reader).
- Kunduz va tun bo‘yicha pigment siljishi animatsiya matnida To‘xtayev sxemasi deb belgilangan. Bu yorug‘likka javob baliq va amfibiyalarda tasdiqlangan. Odam RPE’sida bunday kunduz–tun siljishi bahsli. [Inson RPE’sidagi optoretinografik javob](https://pmc.ncbi.nlm.nih.gov/articles/PMC12458432/).

## Ochiq savollar / qolgan ishlar

- CL ko‘rigi.

## Ko‘rib chiqish (CL to‘ldiradi)

### CL ko'rigi — 2026-12-14 (`d79fa75`) — ✅ birlashtirildi

- Doira toza: `S3-photoreceptor/**`, `docs/qa/CX-5-*`, handoff.
- tsc + build + ikkala validator: 0 xato; konsol toza; 7 sid registrda; `ctx.material` va InstancedMesh; renderer `31 100` uchburchak.
- Bbox handoff jadvaliga mos (tayoqcha OS 25 × 2 mkm, kolbacha OS 13 mkm, kiprikcha 1,05 × 0,28 mkm, RPE 10 mkm).
- 9 ta To'xtayev iqtibosi o'sha betlarda (403 ×2, 404, 405 ×2, 409, 412 ×3); xalqaro 3/3 to'g'ri; Ross/Junqueira bet raqami yo'q.
- Fototransduksiyada foton sinaps tomondan keladi (invertirlangan to'r parda) — to'g'ri.
- Kichik (keyinroq): Real rejimida animatsiya izohi pedikulani yopadi — `frame` ni biroz yuqoriga surish kerak.
- Screenshot: `docs/qa/CL-review-CX-5-he.png`, `docs/qa/CL-review-CX-5-renewal.png`.
