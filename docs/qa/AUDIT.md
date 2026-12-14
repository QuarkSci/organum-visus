# CL-3 — Mustaqil fakt auditi

Sana: 2026-12-14 · master `46140bf` + CL-3 tuzatishlari · Auditor: CL (Claude Code)

## 1. Avtomatik tekshiruv

| Tekshiruv | Natija |
|---|---|
| `node scripts/validate-content.mjs` | ✅ 95/95 id, 95 savol, 0 xato |
| `node scripts/harvest/validate-micrographs.mjs` | ✅ 263 yozuv (91 embed, 172 link), 0 xato; 95/95 sid qamrab olingan |
| Ross/Junqueira havolalarida bet raqami (hamma 54 ta Ross havolasi, Junqueira yo'q) | ✅ 0 ta — faqat bob (`Ross 8e, Ch 24 Eye`) |

Kontentdagi manba havolalari: To'xtayev — 383, Atlas (Yushkantseva) — 74, Ross 8e — 54. `src` li faktlar jami: 427
(To'xtayev iqtibosli — 380, Ross — 47).

## 2. Usul

- Tanlov urug'li va takrorlanadigan: mulberry32, urug' `20261215`, Fisher–Yates aralashtirish. Avval To'xtayev, keyin Ross to'plamidan.
- To'xtayev: `../organum-visus-sources/toxtayev/toxtayev_eye.txt` `=== BET N ===` bo'yicha betlarga bo'lindi. Iqtibos va bet matni
  normallashtirildi (kirill → lotin, `ʻ ʼ ‘ ’ '` olib tashlanadi, satr oxiridagi defisli bo'linish qo'shiladi, tinish belgilari → bo'shliq),
  so'ng iqtibos **aynan ko'rsatilgan betda** qidirildi (bet chegarasidan o'tsa N+1 bilan). Har bir faktning mazmuni iqtibos va atrofidagi
  matn bilan qo'lda solishtirildi.
- Xalqaro: kontentda xalqaro manba sifatida faqat Ross 8e (Ch 24 Eye) ishlatilgan. Fakt mazmuni Ross 24-bob va umumqabul qilingan
  gistologiya bilan solishtirildi; bet raqami bo'lsa — avtomatik ❌ (qoida: bet raqamini to'qib chiqarish xavfi).

## 3. To'xtayev — 20 ta tasodifiy fakt

| # | Fayl / id | Fakt | Bet | Iqtibos (manbada topildi) | Natija |
|---|---|---|---|---|---|
| T1 | `adnexa` / `zeis` | Kiprik ildizi voronkasiga mayda yog‘ bezlari ochiladi. | 414 | «Kipriklar ildizining voronkasiga mayda oddiy tarmoqlangan yog‘ bеzlari ochiladi.» | ✅ |
| T2 | `photoreceptor` / `cone-outer-segment` | Tashqi segment konussimon shaklga ega. | 405 | «Kolbachalarning tashqi sеgmеnti qisqaroq, konus shaklida bo‘lib,» | ✅ |
| T3 | `lens` / `zonula` | Belbog‘ tarangligi o‘zgarishi akkomodatsiyada gavhar qavariqligini boshqaradi. | 393 | «akkomodatsiya jara- yonida muhim rol o‘ynaydi hamda gavhar qavariqligini o‘zga-» | ✅ |
| T4 | `photoreceptor` / `cone-outer-segment` | Kolbacha opsinlari yorug‘likni qabul qilishda qatnashadi. | 405 | «Kolbacha opsinining bir turi – sianopsin faqat» | ✅ |
| T5 | `cornea` / `cornea` | Oldingi epiteliysi ko‘p qavatli yassi muguzlanmaydigan epiteliydir. | 388 | «ko‘p qavatli yassi muguzlanmaydigan epitеliydan iborat bo‘lib,» | ✅ |
| T6 | `cornea` / `descemet` | Dessemet membranasi orqa epiteliyning bazal membranasidir. | 389 | «dеssеmеt mеmbranasi (orqa epitеliyning bazal mеmbranasi)» | ✅ |
| T7 | `retina` / `cone` | Kolbacha uzunligi: 75 atrofida mkm (numbers) | 405 | «uzunligi 75 mkm atrofida, yo‘g‘onligi 1-1,5 mkm bo‘ladi.» | ✅ |
| T8 | `retina` / `horizontal` | Gorizontal neyron aksonlari uzoq masofaga gorizontal yo‘naladi. | 406 | «Gorizontal nеyronlarning aksonlari gorizontal y- o‘nalgan bo‘lib, ancha uzoq» | ✅ |
| T9 | `lens` / `lens` | Kataraktada gavhar xiralashadi. | 394 | «tolalarida ko‘ng‘ir pigmеnt to‘planishi natijasida u xiralashib qoladi. Katarakta» | ✅ |
| T10 | `uvea` / `iris-vasc` | Tomirli qavatda ko‘plab qon tomirlari joylashadi. | 395 | «Tomirli parda (stratum vasculosum) juda ko‘p qon tomir-» | ✅ |
| T11 | `fovea` / `discus-n-optici` | Fotoretseptorlar yo‘qligi sababli disk yorug‘likni sezmaydi. | 411 | «Fotorеtsеptor hujayralarning bo‘lmasligi tufayli to‘r pardaning bu qismi yorug‘likni sеzish» | ✅ |
| T12 | `bulbus` / `pupilla` | Qorachiq rangdor pardaning markazidagi teshikdir. | 395 | «markazida kattaligi o‘zgarib turadigan tеshik – ko‘z qorachig‘i (pupilla) mavjud.» | ✅ |
| T13 | `bulbus` / `pupilla` | Rangdor parda oldingi va orqa kameralar chegarasida joylashadi. | 395 | «qoplangan. U ko‘zning oldingi va orqa kamеralari chеgarasida,» | ✅ |
| T14 | `lens` / `lens-capsule` | Kapsulada IV tur kollagen va glikoproteinlar mavjud. | 392 | «asosan, IV tip kollagеn va glikoprotеidlardan tashkil topgan.» | ✅ |
| T15 | `photoreceptor` / `rod-outer-segment` | Tayoqcha tashqi segmentida plazmatik membranadan ajralgan disklar mavjud. | 403 | «sеgmеntidagi disklar plazmatik mеmbranadan batamom ajralgan, ya’ni» | ✅ |
| T16 | `cornea` / `cornea-epi` | Yuza hujayralari yassilashgan va muguzlanish belgilarini ko‘rsatmaydi. | 388 | «yassilashgan hujayralardan iborat, ularda muguzlanish alomatlari bo‘lmaydi.» | ✅ |
| T17 | `bulbus` / `tunica-vasculosa` | Tomirli parda ko‘z olmasining o‘rta pardasidir. | 386 | «O‘rta tomirli parda (tunica vasculosa bulbi) modda» | ✅ |
| T18 | `lens` / `zonula` | Tolalar gavhar atrofida radial yo‘nalgan. | 393 | «Gavharni o‘z joyida radial yo‘nalgan tolalar guruhi» | ✅ |
| T19 | `retina` / `rod` | Tayoqchalar yorug‘lik va sharpani sezishda qatnashadi. | 403 | «tayoqchalar esa yorug‘likni (yorug‘lik va sharpani) sеzuvchi rеtsеptorlar» | ✅ |
| T20 | `retina` / `cone` | Uning tashqi segmenti burmalari hujayra membranasidan ajralmaydi. | 403 | «fotorеtsеptorlarda esa tashqi sеgmеnt burmalari hujayra qobig‘idan» | ✅ |

20/20 ✅: iqtiboslarning hammasi ko'rsatilgan betda so'zma-so'z bor, faktlar iqtibos mazmunidan chetga chiqmaydi.
Izohlar: T9 — 394-betda katarakta keksalikdagi ko'ng'ir pigment to'planishi bilan bog'langan (fakt umumlashtirilgan, to'g'ri);
T7 — 405-bet: "markazida kolbachalarning uzunligi 75 mkm atrofida" (sariq dog' markazi uchun; yorliqda "markaziy kolbacha").

## 4. Xalqaro (Ross 8e) — 10 ta tasodifiy fakt

| # | Fayl / id | Fakt | Havola | Natija |
|---|---|---|---|---|
| X1 | `adnexa` / `m-levator` | Yuqori qovoqni ko‘taruvchi mushak qisqarishi yuqori qovoqni ko‘taradi. | Ross 8e, Ch 24 Eye | ✅ |
| X2 | `retina` / `rpe-cell` | RPE tight junctionlari qon–to‘r parda to‘sig‘ining tashqi qismini hosil qiladi. | Ross 8e, Ch 24 Eye | ✅ |
| X3 | `adnexa` / `m-orbicularis` | Aylana mushak ko‘ndalang-targ‘il skelet mushagidir. | Ross 8e, Ch 24 Eye | ✅ |
| X4 | `bulbus` / `n-opticus` | Ko‘ruv nervi retinal ganglionar hujayralar signallarini miyaga olib boradi. | Ross 8e, Ch 24 Eye | ✅ |
| X5 | `bulbus` / `pupilla` | Bir ko‘z yoritilganda yorug‘lik refleksi har ikkala iris sfinkterini qisqartiradi va ikki qorachiq torayadi. | Ross 8e, Ch 24 Eye | ✅ |
| X6 | `adnexa` / `zeis` | Kiprik follikulasi bilan bog‘liq yog‘ bezlari Seys bezlari deb ataladi. | Ross 8e, Ch 24 Eye | ✅ |
| X7 | `retina` / `r06-inl` | Yorug‘lik ortib, fotoretseptordan glutamat ajralishi kamayganda ON bipolyar hujayralar depolyarizatsiyalanadi, OFF bipolyar hujayralar esa giperpolyarizatsiyalanadi. | Ross 8e, Ch 24 Eye | ✅ |
| X8 | `fovea` / `lamina-cribrosa` | Ko‘ruv nervi aksonlari plastinkaning teshiklaridan o‘tadi. | Ross 8e, Ch 24 Eye | ✅ |
| X9 | `cornea` / `cornea-stroma` | Stromadagi proteoglikanlar kollagen fibrillalar tartibini saqlashga yordam beradi. | Ross 8e, Ch 24 Eye | ✅ |
| X10 | `uvea` / `suprachoroid` | Tomirlar usti qatlamidagi biriktiruvchi to‘qima xorioideyani skleraga bog‘laydi. | Ross 8e, Ch 24 Eye | ✅ |

10/10 ✅, bet raqami yo'q. X7 (ON/OFF bipolyarlar) — fiziologik fakt, Ross 24-bobda bipolyar hujayralar sinapsi doirasida
berilgan; `tier` to'g'ri belgilangan.

## 5. Xulosa

- ❌ topilmadi: tuzatish talab qilinmadi. 30/30 fakt to'g'ri, validatorlar 0 xato.
- Uslubiy kuzatuv (xato emas): `uvea.json` da 4 ta fakt "To'xtayev … tasvirlaydi/ajratadi" shaklida yozilgan (`iris-ant-epi`,
  `iris` chegaralovchi qavat, sfinkter, bazal kompleks) — manba atributi matnning ichida; iqtiboslar To'xtayev 395 va 399-betlarda.
- Shu audit bilan birga CL-3 da kontentga tegilgan joy: `micrographs.json` — `pmc-pmc12752041-human-fovea-architecture-he`
  izohiga fotoretseptorlarning artefakt ko'chishi aniq yozildi; `pmc13504205` rasmi (Europe PMC: **CC BY**, ND emas) tepasidagi
  21 px qora polosa qirqildi, izohda "qirqib olingan" belgisi bor.
