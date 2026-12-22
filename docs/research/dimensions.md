# Ko'z olmasi va to'qima qavatlarining miqdoriy o'lchamlari (`dimensions.md`)

> **Vazifa:** AG-0 — 3D sahnalar (`S0-bulbus`, `S1-cornea`, `S1-uvea`, `S1-lens`, `S2-retina`, `S2-fovea`, `S3-photoreceptor`, `S1-adnexa`) proporsiyalarini qurish uchun tasdiqlangan morfometrik ko'rsatkichlar.
> **Manba qoidasi:** Har bir raqam **Europe PMC / PubMed / Crossref** orqali tekshirilgan **PMID / DOI** va/yoki **To'xtayev Q.R. "Gistologiya" (2019)** darsligining aniq beti hamda **Yushkantseva S.I., Bykov V.L. Gistologiya atlasi (59–62-betlar)** vizual nisbatlariga tayanadi. To'xtayev va xalqaro adabiyot o'rtasidagi birlik yoki miqdor tafovutlari alohida ko'rsatilgan (`3D sahna uchun tavsiya` ustunida anatomik haqiqiy o'lcham berilgan).

---

## 1. Sahnalar masshtabi (`content/registry.json` bo'yicha)

| Sahna ID | Masshtab | Asosiy 3D blok o'lchami (kod birliklarida) | Egasi |
|---|---|---|---|
| `S0-bulbus` | `1 birlik = 1 mm` | Ko'z olmasi diametri ≈ `24.0` birlik (24 mm) | CX |
| `S1-cornea` | `1 birlik = 10 mkm` | Shox parda markaziy qalinligi ≈ `53.5` birlik (535 mkm) | CX |
| `S1-uvea` | `1 birlik = 10 mkm` | Subfoveal xorioideya ≈ `28.7` birlik (287 mkm); siliar tana ≈ `65` birlik | CX |
| `S1-lens` | `1 birlik = 0.1 mm` | Gavhar diametri ≈ `95` birlik (9.5 mm), qalinligi ≈ `40` birlik (4.0 mm) | CX |
| `S2-retina` | `1 birlik = 1 mkm` | Parafoveal to'r parda umumiy balandligi ≈ `315–330` birlik (315–330 mkm) | AG |
| `S2-fovea` | `1 birlik = 10 mkm` | Fovea diametri ≈ `150` birlik (1500 mkm); ko'ruv diski ≈ `180 × 190` birlik | AG |
| `S3-photoreceptor` | `1 birlik = 0.1 mkm` | Tayoqcha tashqi segmenti ≈ `250–280` birlik uzunlik × `18` birlik diametr | AG |
| `S1-adnexa` | `1 birlik = 0.1 mm` | Yuqori tarzal plastinka balandligi ≈ `100` birlik (10 mm), qalinligi ≈ `10` birlik (1 mm) | CX |

---

## 2. Ko'z olmasi, sklera va kameralar (`S0-bulbus`, `1 birlik = 1 mm`)

| Tuzilma (`sid`) | Ko'rsatkich | Xalqaro morfometriya | To'xtayev (2019) | 3D uchun tavsiya | Manba (PMID / DOI / bet) |
|---|---|---|---|---|---|
| `bulbus` | Ko'ndalang (transversal) diametr | `24.2 mm` (diapazon `21–27 mm`) | ≈ `2,5 sm` (25 mm) | `24.2 mm` | Bekerman et al., 2014 — PMID: `25431659`, DOI: `10.1155/2014/503645`; To'xtayev s. 386 |
| `bulbus` | Sagittal (vertikal) diametr | `23.7 mm` | ≈ `2,5 sm` | `23.7 mm` | Bekerman et al., 2014 — PMID: `25431659`, DOI: `10.1155/2014/503645` |
| `bulbus` | O'q (aksial / old-orqa) uzunligi | `22.0–24.8 mm` (o'rtacha `~23.8–24.0 mm`) | ≈ `2,5 sm` | `24.0 mm` | Bekerman et al., 2014 — PMID: `25431659`, DOI: `10.1155/2014/503645` |
| `sclera` | Orqa qutbda (ko'ruv nervi atrofida) qalinligi | `1.0–1.35 mm` | `1,2–1,5 mm` | `1.2 mm` | To'xtayev s. 387; Jonas et al., 2003 — PMID: `14638716`, DOI: `10.1167/iovs.03-0174` |
| `sclera` | Ekvatorda qalinligi | `0.4–0.6 mm` | `0,6 mm` gacha | `0.55 mm` | To'xtayev s. 387 |
| `sclera` | To'g'ri mushaklar birikish joyi orqasida | `0.3–0.4 mm` (eng yupqa joyi) | `0,3–0,4 mm` | `0.35 mm` | To'xtayev s. 387 |
| `camera-anterior` | Markaziy chuqurligi (endoteliydan gavhar oldingi qutbigacha) | `~3.0–3.2 mm` (akkomodatsiyada kamayadi) | — | `3.1 mm` | Dubbelman et al., 2005 — PMID: `15571742`, DOI: `10.1016/j.visres.2004.07.032` |
| `vitreous` | Nur sindirish ko'rsatkichi / hajmi | `n = 1.336`; ko'z bo'shlig'ining ~80% (~4.0 ml) | `n = 1,33` | Aksial ~`16.5 mm` | To'xtayev s. 394 |

---

## 3. Shox parda va limb (`S1-cornea`, `1 birlik = 10 mkm`)

> **Tafovut eslatmasi (`docs/SOURCES.md` #3):** To'xtayev (388-bet) shox parda markaziy qalinligini `0,8–0,9 mm`, chekkasini `>1,1 mm` deb beradi (bu fiksatsiya/postmortem shishgan preparat qiymati). Tirik inson ko'zida 300 ta tadqiqot meta-tahlili markazda `0.534–0.536 mm` (`535 mkm`), chekkada `~0.67–0.70 mm` ekanini ko'rsatadi. 3D sahna haqiqiy *in vivo* nisbatda quriladi.

| Tuzilma (`sid`) | Ko'rsatkich | Miqdor (mkm / mm) | To'xtayev (2019) | 3D qalinlik (`10 mkm` birlikda) | Manba (PMID / DOI / bet) |
|---|---|---|---|---|---|
| `cornea` | Gorizontal diametri (*white-to-white*) | `11.71 ± 0.42 mm` (erkak `11.77`, ayol `11.64 mm`) | Fibroz pardaning `1/16` yuzasi | Diametr `1170` (`11.7 mm`) | Rüfer, Schröder & Erb, 2005 — PMID: `15778595`, DOI: `10.1097/01.ico.0000148312.01805.53`; To'xtayev s. 387 |
| `cornea` | Oldingi egrilik radiusi va sindirish kuchi | `R ≈ 7.8 mm`, `n = 1.376`, `~40–43 D` | `R = 7,8 mm`, `n = 1,37`, `40 D` | `R = 7.8 mm` | To'xtayev s. 388 |
| `cornea` | Umumiy qalinlik (markaz — CCT / periferiya) | Markaz: `534–536 mkm` (`0.534 mm`); chekka: `~670 mkm` | Markaz: `0,8–0,9 mm`; chekka: `>1,1 mm` | Markaz `53.5`, chekka `67.0` | Doughty & Zaman, 2000 — PMID: `10734239`, DOI: `10.1016/s0039-6257(00)00110-7`; To'xtayev s. 388 |
| `cornea-epi` | Oldingi epiteliy (4–5 / 5–7 hujayra qavati: bazal, 2–3 qanotli, 2 yuza yassi) | Markazda `52.5 ± 2.4 mkm` (OCT) / `53.4 ± 4.6 mkm` (VHF-US) | 4–5 qavat hujayra | `5.3` (`53 mkm`: bazal ~18, qanotli ~22, yuza ~13 mkm) | Tao et al., 2011 — PMID: `21460260`, DOI: `10.1167/iovs.09-4748`; Reinstein et al., 2008 — PMID: `18581782`, DOI: `10.3928/1081597x-20080601-05`; To'xtayev s. 388 |
| `bowman` | Boumen membranasi (`lamina limitans anterior`) | *In vivo* UHR-OCT: markazda `17.7 ± 1.6 mkm`, periferiyada `19.8–20.0 mkm`; fiksatsiyalangan kesmada `8–12 mkm` | `6–9 mkm` | `1.2` (`12 mkm`, kesmada yaqqol ko'rinishi uchun) | Tao et al., 2011 — PMID: `21460260`, DOI: `10.1167/iovs.09-4748`; To'xtayev s. 389 |
| `cornea-stroma` | Xususiy modda (stroma, ~200–250 kollagen plastinka + `keratocyte`) | `~450–460 mkm` (umumiy qalinlikning ~85–88%); tutam diametri `0.3–0.6 mkm` | Tutam `0,3–0,6 mkm`, ~1000 fibrilla | `45.5` (`455 mkm`) | Doughty & Zaman, 2000 — PMID: `10734239`; To'xtayev s. 389 |
| *(Dua qavati)* | Pre-Dessemet stromasi (`tier: 'extra'`) | `10.15 ± 3.6 mkm` (`6.3–15.8 mkm`) | Kiritilmagan | Stroma orqa qismi | Dua et al., 2013 — PMID: `23714320`, DOI: `10.1016/j.ophtha.2013.01.018` |
| `descemet` | Dessemet membranasi (`lamina limitans posterior`) | Oldingi chiziqli qavat `~2 mkm` (doimiy) + orqa qavat 10 yoshda `~2 mkm` → 80 yoshda `~10 mkm` (jami `4–12 mkm`) | `5–10 mkm`, fibrilla `~10 nm` | `1.0` (`10 mkm`) | Johnson, Bourne & Campbell, 1982 — PMID: `7150061`, DOI: `10.1001/archopht.1982.01030040922011`; To'xtayev s. 389 |
| `cornea-endo` | Orqa epiteliy ("endoteliy", 1 qavat olti burchakli hujayralar) | Qalinligi `4–5 mkm`, hujayra kengligi `~18–20 mkm` | 1 qavat poligonal yassi/past prizmatik | `0.5` (`5 mkm`) | To'xtayev s. 390; Yushkantseva s. 59 (126-rasm) |
| `limbus` | Korneoskleral o'tish sohasi eni | `~1.0–1.5 mm` (`1000–1500 mkm`) | O'tish qismi | Eni `120` (`1200 mkm`) | Kagemann et al., 2015 — PMID: `26132890`, DOI: `10.3791/52611`; To'xtayev s. 391 |
| `trabecular-meshwork` | Trabekulyar to'r uzunligi (meridional kesmada) va qalinligi | Meridional uzunligi `~500–750 mkm`, qalinligi `~100–170 mkm` | Labirintsimon yoriqlar | `60 × 14` (`600 × 140 mkm`) | Kagemann et al., 2015 — PMID: `26132890`, DOI: `10.3791/52611`; To'xtayev s. 390–391, 398 |
| `schlemm` | Shlemm kanali (`sinus venosus sclerae`) | Meridional diametri `~200–350 mkm`, tirqish balandligi `~25–50 mkm` | Noto'g'ri shaklli venoz sinus | `28 × 4` (`280 × 40 mkm`) | Kagemann et al., 2015 — PMID: `26132890`, DOI: `10.3791/52611`; To'xtayev s. 391, 398 |

---

## 4. Tomirli parda: rangdor parda, kiprikli tana va xorioideya (`S1-uvea`, `1 birlik = 10 mkm`)

> **Tafovut eslatmasi (`docs/SOURCES.md` #1):** To'xtayev (398-bet) xorioideya qalinligini orqa qutbda `"0,22-0,3 mkm"`, chetda `"0,1-0,15 mkm"` deb yozgan — bu bosma xato (`mkm` o'rniga **mm** bo'lishi kerak: `0.22–0.30 mm = 220–300 mkm`). Margolis & Spaide (2009) EDI-OCT o'lchovi subfoveal xorioideya o'rtacha `287 ± 76 mkm` (`0.287 mm`) ekanini tasdiqlaydi!

| Tuzilma (`sid`) | Ko'rsatkich | Xalqaro morfometriya | To'xtayev (2019) | 3D tavsiya (`10 mkm` birlikda) | Manba (PMID / DOI / bet) |
|---|---|---|---|---|---|
| `iris` / `pupilla` | Rangdor parda diametri / qalinligi; qorachiq diametri | Diametri `~12 mm`, stroma qalinligi `~350–450 mkm`; qorachiq `2–8 mm` (o'rtacha `3.5–4.0 mm`) | 5 qavatli disksimon diafragma | Qalinligi `40` (`400 mkm`) | To'xtayev s. 395–396; Yushkantseva s. 60 (128-rasm) |
| `m-sphincter-pupillae` | Qorachiq sfinkteri (halqasimon silliq mushak) | Eni `~750–900 mkm`, qalinligi `~80–100 mkm` (qorachiq qirg'og'ida) | Qorachiq qirg'og'ida halqa | `80 × 9` (`800 × 90 mkm`) | To'xtayev s. 386, 395–396; Yushkantseva s. 60 |
| `m-dilatator-pupillae` | Qorachiq dilatatori (radial mioepitelial qavat) | Qalinligi `~4–8 mkm` (orqa pigment epiteliy oldida radial) | Tashqi varaqdan hosil bo'lgan radial qavat | `0.8` (`8 mkm`), pigment epiteliy `~20 mkm` | To'xtayev s. 386, 395–396 |
| `corpus-ciliare` | Kiprikli tana uzunligi va maksimal qalinligi | Meridional uzunligi `~5.5–6.5 mm`; maksimal qalinligi (CMT1) `~600–750 mkm` | Ko'ndalang kesmada uchburchak halqa | Uzunligi `600`, balandligi `70` (`700 mkm`) | Oliveira et al., 2005 — DOI: `10.1016/j.ajo.2005.01.047`; Namba et al., 2026 — PMID: `42565660`, DOI: `10.1167/tvst.15.8.4`; To'xtayev s. 396 |
| `processus-ciliares` / `ciliary-epi` | Siliar o'simtalar (~70–80 ta) va ikki qavatli siliar epiteliy | O'simta uzunligi `~1.5–2.0 mm`, balandligi `~0.8 mm`; ikki qavatli kub/ustunsimon epiteliy `~20–25 mkm` | 2 qavat ustunsimon epiteliy (pigmentli + pigmentsiz) | Epiteliy `2.4` (`24 mkm`) | To'xtayev s. 397–398; Yushkantseva s. 60 (128-rasm) |
| `choroidea` | Umumiy qalinligi (subfoveal / periferik) | Subfoveal: `287 ± 76 mkm` (`0.287 mm`); nazal 3 mm da `~145 mkm`; periferiyada `100–150 mkm` | Orqada `"0,22–0,3 mkm"` (= `0.22–0.30 mm`), chetda `"0,1–0,15 mkm"` (= `0.10–0.15 mm`) | Subfoveal `28.5` (`285 mkm`), periferiya `13.0` | Margolis & Spaide, 2009 — PMID: `19232559`, DOI: `10.1016/j.ajo.2008.12.008`; To'xtayev s. 398 |
| `suprachoroid` | Tomirlar usti plastinkasi | `~30 mkm`, kollagen tolalar `2–3 mkm` | `30 mkm atrofida`, tolalar `2–3 mkm` | `3.0` (`30 mkm`) | To'xtayev s. 399 |
| `lamina-vasculosa` | Yirik (Galler) va o'rta (Zattler) tomirlar plastinkasi | Subfoveal `~240–245 mkm` (xorioideyaning asosiy hajmi) | Galler va Zattler tomir qavatlari | `24.2` (`242 mkm`) | Margolis & Spaide, 2009 — PMID: `19232559`; To'xtayev s. 399 |
| `choriocapillaris` | Xoriokapillyar plastinka | Kapillyar bo'shlig'i qalinligi `~7–10 mkm` (keng fenestratsiyalangan sinusoidal kapillyarlar) | Har xil kalibrdagi sinusoidal kapillyarlar | `1.0` (`10 mkm`) | Spaide & Curcio, 2011 — PMID: `21844839`, DOI: `10.1097/iae.0b013e3182247535`; To'xtayev s. 399 |
| `bruch` | Bazal kompleks (Brux membranasi) | Yosh katta odamda `2.0–4.0 mkm` (19 yoshdan keyin qalinlashib boradi) | `1–4 mkm` (3 qavat, xalqaro 5 qavat) | `0.3` (`3 mkm`) | To'xtayev s. 399; van der Schaft et al., 1992 — PMID: `1553220`, DOI: `10.1016/s0161-6420(92)31982-7` |

---

## 5. Gavhar va Sinn bog'lami (`S1-lens`, `1 birlik = 0.1 mm`)

| Tuzilma (`sid`) | Ko'rsatkich | Xalqaro morfometriya | To'xtayev (2019) | 3D tavsiya (`0.1 mm` birlikda) | Manba (PMID / DOI / bet) |
|---|---|---|---|---|---|
| `lens` | Ekvatorial diametr va o'q qalinligi | Diametri `~9.0–9.6 mm`; qalinligi `~3.6–4.2 mm` (akkomodatsiyada qalinlashadi; umr bo'yi `1.38 mg/yil` o'sadi) | `R = 6–10 mm`, `n = 1,42`, ikki tomonlama qavariq | Diametr `94` (`9.4 mm`), qalinlik `40` (`4.0 mm`) | Dubbelman et al., 2005 — PMID: `15571742`, DOI: `10.1016/j.visres.2004.07.032`; Augusteyn, 2007 — PMID: `17356512`; To'xtayev s. 392 |
| `lens` | Oldingi va orqa yuza egrilik radiusi | Uzoqqa qaraganda: oldingi `R ≈ 10.2 mm` (yassiroq), orqa `R ≈ 6.0 mm` (qavariqroq); yaqinga akkomodatsiyada oldingi `R ≈ 6.0 mm` gacha qisqaradi | `6–10 mm` (oldingisi yassiroq, orqasi qavariqroq) | Uzoqda `R_ant = 100`, `R_post = 60` | Dubbelman et al., 2005 — PMID: `15571742`, DOI: `10.1016/j.visres.2004.07.032`; To'xtayev s. 392–394 |
| `lens-capsule` | Gavhar kapsulasi qalinligi (soha bo'yicha) | Oldingi qutb: `11–15 mkm`; oldingi o'rta periferiya (maks.): `13.5–16 mkm`; ekvator: `~7 mkm`; orqa qutb (min.): `~3.5 mkm` | `10–20 mkm` | Oldingi `0.15`, orqa `0.04` (vizual minimal bo'rttirish bilan) | Barraquer et al., 2006 — PMID: `16639015`, DOI: `10.1167/iovs.05-1002`; Krag & Andreassen, 2003 — PMID: `14575723`, DOI: `10.1016/s1350-9462(03)00063-6`; To'xtayev s. 392 |
| `lens-epi` / `lens-bow` | Subkapsulyar epiteliy va ekvatorial o'sish zonasi | Faqat oldingi kapsula ostida 1 qavat kubsimon (`~10–14 mkm`), ekvatorda (`lens-bow`) ustunsimon cho'zilib yadrolar kamonini hosil qiladi | 1 qavat kubsimon, ekvatorda balandlashadi | `0.12` (`12 mkm`) | To'xtayev s. 392; Yushkantseva s. 60 (127-rasm) |
| `lens-fibers` | Olti burchakli gavhar prizmalari (tolalari) | Uzunligi `7–10 mm`, eni `8–10 mkm`, qalinligi `2 mkm` | Uzunligi `7–10 mm`, eni `8–10 mkm`, yo'g'onligi `2 mkm` | Kesim nisbati `9 : 2 mkm` (olti burchak) | To'xtayev s. 392 |
| `zonula` | Sinn bog'lami tolalari | Kiprikli o'simtalardan gavhar ekvatorial kapsulasigacha oraliq `~1.0–1.5 mm`, fibrillin mikrofibrillalari | Radial mikrofibrillalar | Uzunligi `12–15` (`1.2–1.5 mm`) | To'xtayev s. 393 |

---

## 6. To'r pardaning 10 qavati: parafovea va fovea qalinliklari (`S2-retina`, `1 birlik = 1 mkm` va `S2-fovea`, `1 birlik = 10 mkm`)

Parafoveal soha (fovea markazidan `~1.0–1.5 mm` uzoqlikda) to'r pardaning **barcha 10 ta qavati to'liq va yaqqol rivojlangan** klassik gistologik kesim sohasidir (`S2-retina` va Yushkantseva 131-rasm etaloni). Foveola markazida (`0 mm`) esa ichki qavatlar (`r05`–`r09` ichki neyron qismlari) chetga surilgan bo'lib, faqat `r01-rpe`, uzun kolbacha segmentlari (`r02`), `r03-olm`, kolbacha yadrolari (`r04-onl`), qiyshiq Genle tolalari (`r05-opl`) va yupqa `r10-ilm` qoladi.

| # | `sid` | Qavat nomi | Parafovea (`~1–1.5 mm`), **mkm** (`S2-retina` birliklari) | Foveola markazi (`0 mm`), **mkm** | Ekvator / Periferiya, **mkm** | Manba (PMID / DOI / bet) |
|---|---|---|---|---|---|---|
| 1 | `r01-rpe` | Pigmentli epiteliy (`stratum pigmentosum`) | **`14 mkm`** (12–16) | **`16 mkm`** (balandroq, s. 409) | `10–12 mkm` | Spaide & Curcio, 2011 — PMID: `21844839`, DOI: `10.1097/iae.0b013e3182247535`; To'xtayev s. 402, 409 |
| 2 | `r02-photoreceptor-layer` | Tayoqcha va kolbachalar qavati (OS + IS) | **`56 mkm`** (OS ~28 + IS ~28) | **`75 mkm`** (OS ~40–45 + IS ~30–35; uzun ingichka kolbachalar) | `40–45 mkm` | Spaide & Curcio, 2011 — PMID: `21844839`; Loduca et al., 2010 — PMID: `20951975`, DOI: `10.1016/j.ajo.2010.06.034`; To'xtayev s. 405 |
| 3 | `r03-olm` | Tashqi chegaralovchi membrana | **`2 mkm`** (adherens birikmalar chizig'i) | **`2 mkm`** | `1.5–2 mkm` | Spaide & Curcio, 2011 — PMID: `21844839`; To'xtayev s. 402, 408 |
| 4 | `r04-onl` | Tashqi donador (yadroli) qavat | **`65 mkm`** (6–8 qator fotoretseptor yadrolari) | **`85 mkm`** (faqat kolbacha yadrolari, ~8–10 qator) | `35–45 mkm` | Loduca et al., 2010 — PMID: `20951975`; Hendrickson et al., 2012 — PMID: `22935600`, DOI: `10.1016/j.ajo.2012.05.007` |
| 5 | `r05-opl` | Tashqi to'rsimon qavat (sinapslar + Genle tolalari) | **`28 mkm`** (24–34) | **`18 mkm`** (qiyshiq Genle aksonlari chetga yo'naladi) | `15–20 mkm` | Loduca et al., 2010 — PMID: `20951975`; Bagci et al., 2008 — PMID: `18707672`, DOI: `10.1016/j.ajo.2008.06.010` |
| 6 | `r06-inl` | Ichki donador (yadroli) qavat (bipolyar, gorizontal, amakrin, Myuller) | **`40 mkm`** (36–44) | **`0 mkm`** (chetga surilgan) | `22–28 mkm` | Loduca et al., 2010 — PMID: `20951975`; Bagci et al., 2008 — PMID: `18707672`; To'xtayev s. 402, 410 |
| 7 | `r07-ipl` | Ichki to'rsimon qavat | **`42 mkm`** (38–46) | **`0 mkm`** (chetga surilgan) | `25–32 mkm` | Loduca et al., 2010 — PMID: `20951975`; Bagci et al., 2008 — PMID: `18707672` |
| 8 | `r08-gcl` | Ganglionar qavat (parafoveada 5–7 qator yadro, periferiyada 1 qator) | **`48 mkm`** (42–55; parafoveal halqada eng qalin) | **`0 mkm`** (chetga surilgan) | `12–18 mkm` (1 qator) | Curcio & Allen, 1990 — DOI: `10.1002/cne.903000103`; Loduca et al., 2010 — PMID: `20951975`; To'xtayev s. 403, 410 |
| 9 | `r09-nfl` | Nerv tolalari qavati (diskka tomon qalinlashadi) | **`26 mkm`** (nazal tomonda `35–50 mkm`, temporalda `18–22 mkm`) | **`0–3 mkm`** | Disk oldida `>100 mkm`, ora serrata oldida `5–10 mkm` | Loduca et al., 2010 — PMID: `20951975`; Bagci et al., 2008 — PMID: `18707672`; To'xtayev s. 402, 408 |
| 10 | `r10-ilm` | Ichki chegaralovchi membrana (Babuxin) | **`2 mkm`** (`1.5–2.5 mkm` bazal plastinka + Myuller oyoqchalari) | **`0.5–1.5 mkm`** (foveolada juda yupqa) | `1–2 mkm` | Hendrickson et al., 2012 — PMID: `22935600`; To'xtayev s. 403, 408 |
| **Jami** | `retina` | **Umumiy qalinlik (RPE dan ILM gacha)** | **`≈ 323 mkm`** (`310–340 mkm`) | **`≈ 197 mkm`** (`185–215 mkm`) | **`≈ 170–200 mkm`** (`ora-serrata` da `~100 mkm`) | Loduca et al., 2010 — PMID: `20951975`; Bagci et al., 2008 — PMID: `18707672` |

---

## 7. Sariq dog' (`macula`), fovea (`fovea`) va ko'ruv nervi diski (`discus-n-optici`) (`S2-fovea`, `1 birlik = 10 mkm`)

| Tuzilma (`sid`) | Ko'rsatkich | Xalqaro morfometriya | To'xtayev (2019) | 3D tavsiya (`10 mkm` birlikda) | Manba (PMID / DOI / bet) |
|---|---|---|---|---|---|
| `macula` | Sariq dog' diametri | Anatomik *area centralis*: `~5.5 mm`; ksantofil sariq pigmentli markaziy zona: `~2.0–3.0 mm` | Diametri `2 mm atrofida` | Markaziy sariq zona `200`, umumiy makula `550` | Hendrickson et al., 2012 — PMID: `22935600`, DOI: `10.1016/j.ajo.2012.05.007`; To'xtayev s. 410 |
| `fovea` | Markaziy chuqurcha (`fovea centralis`) diametri | `~1.5 mm` (`1500 mkm`), cheti qalinlashgan parafoveal val (*foveal rim* `~320–340 mkm`) | Markaziy chuqurcha, faqat kolbachalar | Chuqurcha diametri `150` (`1500 mkm`) | Hendrickson et al., 2012 — PMID: `22935600`; Vajzovic et al., 2012 — PMID: `22898189`, DOI: `10.1016/j.ajo.2012.05.004` |
| `fovea` (foveola) | Tayoqchasiz zona (*rod-free zone*) va foveola tubi | Tayoqchasiz zona gorizontal diametri: `350 mkm` (`0.350 mm`, `1.25°`); foveola tubi `~350 mkm` | Markazda faqat ingichka uzun kolbachalar | Tayoqchasiz markaz `35` (`350 mkm`) | Curcio et al., 1990 — PMID: `2324310`, DOI: `10.1002/cne.902920402`; To'xtayev s. 410 |
| `retinal-vessels` (FAZ) | Tomirsiz foveal zona (*foveal avascular zone*) | Yuza kapillyar to'rida yuzasi `0.266 ± 0.097 mm²` (ekvivalent diametr `~580 mkm`); chuqur to'rda `0.495 ± 0.227 mm²` (`~790 mkm`) | Foveada qon tomirlar kolbachalar ustidan o'tmaydi | FAZ diametri `58` (`580 mkm`) | Samara et al., 2015 — PMID: `26469536`, DOI: `10.1097/iae.0000000000000847`; To'xtayev s. 411 |
| `discus-n-optici` | Ko'ruv nervi diski ("ko'r dog'") o'lchamlari | Gorizontal `1.76 ± 0.31 mm`, vertikal `1.92 ± 0.29 mm` (yuzasi `2.69 ± 0.70 mm²`); fiziologik ekskavatsiya `0.83 × 0.77 mm`; foveadan `~3.4–4.0 mm` nazal tomonda | Fotoretseptorsiz bo'lishsimon so'rg'ich | Disk `176 × 192` (`1.76 × 1.92 mm`) | Jonas JB, Gusek GC & Naumann GO, 1988 — PMID: `3417404`; Higashide et al., 2025 — PMID: `40185895`, DOI: `10.1038/s41598-025-96741-w`; To'xtayev s. 411 |
| `lamina-cribrosa` | G'alvirsimon plastinka qalinligi | Normal ko'zda markaziy qalinligi `~380–450 mkm` (glaukomada sezilarli yupqalashadi) | Skleraning g'alvirsimon plastinkasi | Qalinligi `40` (`400 mkm`) | Jonas, Berenshtein & Holbach, 2003 — PMID: `14638716`, DOI: `10.1167/iovs.03-0174`; To'xtayev s. 411 |
| `n-opticus` | Ganglionar aksonlar soni | `~1.0–1.2 mln` miyelinlashuvchi (diskdan keyin) akson tolalari | `milliondan ortiq tolalar` | — | Curcio & Allen, 1990 — DOI: `10.1002/cne.903000103`; To'xtayev s. 408 |

---

## 8. Fotoretseptorlar ultrastrukturasi va hujayra zichligi (`S3-photoreceptor`, `1 birlik = 0.1 mkm`)

| Tuzilma (`sid`) | Ko'rsatkich | Xalqaro morfometriya | To'xtayev (2019) | 3D tavsiya (`0.1 mkm` birlikda) | Manba (PMID / DOI / bet) |
|---|---|---|---|---|---|
| `rod` | Tayoqchalar umumiy soni va zichligi | O'rtacha `92 mln` (`77.9–107.3 mln`); maksimal zichlik `~150 000–160 000 /mm²` (foveadan `3–5 mm` ekssentriklikda) | `130 mln ga yaqin`; `15–20` tayoqcha → 1 bipolyar | Parafoveada kolbachadan ko'p | Curcio et al., 1990 — PMID: `2324310`, DOI: `10.1002/cne.902920402`; To'xtayev s. 403, 407 |
| `cone` | Kolbachalar umumiy soni va foveal zichligi | O'rtacha `4.6 mln` (`4.08–5.29 mln`); foveola cho'qqisida `199 000 /mm²` (`100 000–324 000 /mm²`), 1 mm uzoqlashganda ~10 barobar kamayadi | `6–7 mln atrofida`; bipolyar bilan `1:1` yoki `1:2` | Foveada faqat kolbacha, parafoveada kamroq | Curcio et al., 1990 — PMID: `2324310`, DOI: `10.1002/cne.902920402`; To'xtayev s. 403, 407 |
| `cone` (foveal) | Foveal kolbacha umumiy uzunligi va diametri | Uzunligi `~70–80 mkm`, ichki/tashqi segment diametri `1.0–1.5 mkm` | Uzunligi `75 mkm atrofida`, yo'g'onligi `1–1,5 mkm` | `750` uzunlik × `12–15` diametr | To'xtayev s. 405; Spaide & Curcio, 2011 — PMID: `21844839` |
| `rod-outer-segment` | Tayoqcha tashqi segmenti va to'liq disklar | Uzunligi `~24–30 mkm`, diametri `~1.5–2.0 mkm`; `~800–1000` erkin disk, disk qadami `~28–30 nm` (qalinligi `~14–16 nm`), kuniga `80–90` disk yangilanadi (`9–13 kun`) | `1000 tagacha` to'liq disk; kuniga `~80` disk, yangilanish `9–12 kun` | Uzunlik `260`, diametr `18` (`26 × 1.8 mkm`) | Young, 1971 — PMID: `19866760`, DOI: `10.1083/jcb.49.2.303`; Spaide & Curcio, 2011 — PMID: `21844839`; To'xtayev s. 403, 412 |
| `cone-outer-segment` | Kolbacha tashqi segmenti (yarim disklar / burmalar) | Parafovea/periferiyada konussimon qisqaroq: uzunligi `~15–22 mkm`, asos diametri `~3.0–4.0 mkm` → uchi `~1.2 mkm` (plazmolemma burmalari) | Qisqaroq, konus shaklida, yarim disklar | Uzunlik `180`, asos `34` → uch `14` | Spaide & Curcio, 2011 — PMID: `21844839`; To'xtayev s. 403, 405 |
| `connecting-cilium` | Bog'lovchi kiprikcha (`9+0` mikronaychalar) | Uzunligi `~1.0–1.5 mkm`, diametri `~0.25–0.30 mkm` (`250–300 nm`) | Tashqi va ichki segmentni bog'lovchi kiprikcha | Uzunlik `12`, diametr `3` (`1.2 × 0.3 mkm`) | Spaide & Curcio, 2011 — PMID: `21844839`; To'xtayev s. 403–404 |
| `inner-segment` | Ichki segment (ellipsoid + mioid) | Uzunligi `~25–30 mkm`; tayoqcha diametri `~2.0–2.5 mkm`, periferik kolbacha ellipsoid diametri `~5–6 mkm` (zich mitoxondriyalar) | Ko'p mitoxondriya, kolbachada ellipsoid (+ lipid tomchisi, s. 404) | Tayoqcha `260 × 22`, kolbacha `260 × 50` | Spaide & Curcio, 2011 — PMID: `21844839`; To'xtayev s. 404 |
| `photoreceptor-perikaryon` | Yadro tutuvchi qism (perikarion) | Tayoqcha yadrosi kichikroq va zich xromatinli (`~5.5–6.5 mkm`), kolbacha yadrosi yirikroq va ochroq (`~7–8 mkm`, OLM ga yaqin yotadi) | Kolbacha yadrosi yirik, dumaloq va oqishroq | Tayoqcha `60`, kolbacha `75` | Spaide & Curcio, 2011 — PMID: `21844839`; To'xtayev s. 404 |
| `photoreceptor-synapse` | Sinaptik oxir (tayoqcha sferulasi / kolbacha pedikulasi) | Tayoqcha sferulasi `~2.5–3.5 mkm` (yumaloq); kolbacha pedikulasi yassi keng piramida `~7–9 mkm` (ko'p sinaptik tasmalar bilan) | Bipolyar va gorizontal dendritlar bilan sinaps | Sferula `30`, pedikula `80` kenglikda | Hendrickson & Zhang, 2019 — PMID: `28074469`, DOI: `10.1002/cne.24170`; To'xtayev s. 404 |
| `rpe-cell` | Pigment epiteliotsit va fagosomalar | Jami `4–6 mln` hujayra; eni `~14–16 mkm` (foveada) dan `~40–60 mkm` gacha (periferiyada); har biri `30–45` fotoretseptor OS ni o'raydi | `4–6 mln` hujayra; `30–45` OS bilan kontakt; kuniga `2–4 ming` disk (`60–120` fagosoma) | Olti burchak eni `160`, balandligi `140` (`16 × 14 mkm`) | To'xtayev s. 408–412; Spaide & Curcio, 2011 — PMID: `21844839` |

---

## 9. Ko'zning yordamchi apparati (`S1-adnexa`, `1 birlik = 0.1 mm`)

| Tuzilma (`sid`) | Ko'rsatkich | Miqdoriy o'lcham | Manba (PMID / DOI / bet) |
|---|---|---|---|
| `tarsus` | Yuqori va pastki tarzal plastinka | Yuqori qovoqda balandligi `~10 mm` (`8–11 mm`), pastki qovoqda `3.7–3.9 mm` (`~4 mm`, murda va tirik inson qovoqlarida), qalinligi `~1.0 mm`, uzunligi `~25–29 mm` | Wesley, McCord & Jones, 1980 (inson tarzal morfometriyasi) — PMID: `7395948`, DOI: `10.1016/s0002-9394(14)75084-6`; Goold et al., 2009 — PMID: `19729100`, DOI: `10.1016/j.ophtha.2009.05.035`; Mandal et al., 2021 — PMID: `34571636`, DOI: `10.4103/ijo.ijo_2822_20`; To'xtayev s. 412 |
| `meibomian` | Meybomiy (tarzal) bezlar soni | Yuqori qovoqda `~25–40` ta, pastki qovoqda `~20–30` ta vertikal joylashgan shoxlangan alveolyar-naysimon golokrin bezlar | To'xtayev s. 414 (`20–30 va undan ortiq`, yuqori qovoqda ko'proq) |
| `glandula-lacrimalis` | Ko'z yoshi bezi chiqaruv yo'llari | `6–12` ta chiqaruv yo'li yuqori kon'yunktiva gumbaziga ochiladi | To'xtayev s. 415 |
| `lacrimal-ducts` | Ko'z yoshi nuqtalari va kanalchalari | Ko'z yoshi nuqtalari diametri `~0.5 mm`; ko'z yoshi yo'llari diametri `~1 mm`, uzunligi `~8 mm` | To'xtayev s. 415 |

---

## 10. Tekshirilgan adabiyotlar ro'yxati (Europe PMC / PubMed / Crossref)

1. **Bekerman I, Gottlieb P, Vaiman M.** *Variations in eyeball diameters of the healthy adults.* J Ophthalmol. 2014;2014:503645. PMID: `25431659` · DOI: `10.1155/2014/503645`
2. **Doughty MJ, Zaman ML.** *Human corneal thickness and its impact on intraocular pressure measures: a review and meta-analysis approach.* Surv Ophthalmol. 2000;44(5):367–408. PMID: `10734239` · DOI: `10.1016/s0039-6257(00)00110-7`
3. **Rüfer F, Schröder A, Erb C.** *White-to-white corneal diameter: normal values in healthy humans obtained with the Orbscan II topography system.* Cornea. 2005;24(3):259–261. PMID: `15778595` · DOI: `10.1097/01.ico.0000148312.01805.53`
4. **Reinstein DZ, Archer TJ, Gobbe M, Silverman RH, Coleman DJ.** *Epithelial thickness in the normal cornea: three-dimensional display with Artemis very high-frequency digital ultrasound.* J Refract Surg. 2008;24(6):571–581. PMID: `18581782` · DOI: `10.3928/1081597x-20080601-05`
5. **Tao A, Wang J, Chen Q, et al.** *Topographic thickness of Bowman's layer determined by ultra-high resolution spectral domain-optical coherence tomography.* Invest Ophthalmol Vis Sci. 2011;52(6):3901–3907. PMID: `21460260` · DOI: `10.1167/iovs.09-4748`
6. **Dua HS, Faraj LA, Said DG, Gray T, Lowe J.** *Human corneal anatomy redefined: a novel pre-Descemet's layer (Dua's layer).* Ophthalmology. 2013;120(9):1778–1785. PMID: `23714320` · DOI: `10.1016/j.ophtha.2013.01.018`
7. **Johnson DH, Bourne WM, Campbell RJ.** *The ultrastructure of Descemet's membrane. I. Changes with age in normal corneas.* Arch Ophthalmol. 1982;100(12):1942–1947. PMID: `7150061` · DOI: `10.1001/archopht.1982.01030040922011`
8. **Kagemann L, Wang B, Wollstein G, et al.** *Trabecular meshwork response to pressure elevation in the living human eye.* J Vis Exp. 2015;(100):e52611. PMID: `26132890` · DOI: `10.3791/52611`
9. **Margolis R, Spaide RF.** *A pilot study of enhanced depth imaging optical coherence tomography of the choroid in normal eyes.* Am J Ophthalmol. 2009;147(5):811–815. PMID: `19232559` · DOI: `10.1016/j.ajo.2008.12.008`
10. **van der Schaft TL, Mooy CM, de Bruijn WC, Oron FG, Mulder PG, de Jong PT.** *Histologic features of the early stages of age-related macular degeneration: a statistical analysis.* Ophthalmology. 1992;99(2):278–286. PMID: `1553220` · DOI: `10.1016/s0161-6420(92)31982-7`
11. **Oliveira C, Tello C, Liebmann JM, Ritch R.** *Ciliary body thickness increases with increasing axial myopia.* Am J Ophthalmol. 2005;140(2):324–325. DOI: `10.1016/j.ajo.2005.01.047`
12. **Namba M, Heur A, Humayun LL, et al.** *Quantitative ciliary body imaging using image-registered swept-source AS-OCT and ultrasound biomicroscopy.* Transl Vis Sci Technol. 2026;15(8):4. PMID: `42565660` · DOI: `10.1167/tvst.15.8.4`
13. **Dubbelman M, Van der Heijde GL, Weeber HA.** *Change in shape of the aging human crystalline lens with accommodation.* Vision Res. 2005;45(1):117–132. PMID: `15571742` · DOI: `10.1016/j.visres.2004.07.032`
14. **Augusteyn RC.** *Growth of the human eye lens.* Mol Vis. 2007;13:252–257. PMID: `17356512`
15. **Barraquer RI, Michael R, Abreu R, Lamarca J, Tresserra F.** *Human lens capsule thickness as a function of age and location along the sagittal lens perimeter.* Invest Ophthalmol Vis Sci. 2006;47(5):2053–2060. PMID: `16639015` · DOI: `10.1167/iovs.05-1002`
16. **Krag S, Andreassen TT.** *Mechanical properties of the human lens capsule.* Prog Retin Eye Res. 2003;22(6):749–767. PMID: `14575723` · DOI: `10.1016/s1350-9462(03)00063-6`
17. **Curcio CA, Sloan KR, Kalina RE, Hendrickson AE.** *Human photoreceptor topography.* J Comp Neurol. 1990;292(4):497–523. PMID: `2324310` · DOI: `10.1002/cne.902920402`
18. **Curcio CA, Allen KA.** *Topography of ganglion cells in human retina.* J Comp Neurol. 1990;300(1):5–25. DOI: `10.1002/cne.903000103`
19. **Spaide RF, Curcio CA.** *Anatomical correlates to the bands seen in the outer retina by optical coherence tomography: literature review and model.* Retina. 2011;31(8):1609–1619. PMID: `21844839` · DOI: `10.1097/iae.0b013e3182247535`
20. **Loduca AL, Zhang C, Zelkha R, Shahidi M.** *Thickness mapping of retinal layers by spectral-domain optical coherence tomography.* Am J Ophthalmol. 2010;150(6):849–855. PMID: `20951975` · DOI: `10.1016/j.ajo.2010.06.034`
21. **Bagci AM, Shahidi M, Ansari R, Blair M, Blair NP, Zelkha R.** *Thickness profiles of retinal layers by optical coherence tomography image segmentation.* Am J Ophthalmol. 2008;146(5):679–687. PMID: `18707672` · DOI: `10.1016/j.ajo.2008.06.010`
22. **Hendrickson A, Possin D, Vajzovic L, Toth CA.** *Histologic development of the human fovea from midgestation to maturity.* Am J Ophthalmol. 2012;154(5):767–778.e2. PMID: `22935600` · DOI: `10.1016/j.ajo.2012.05.007`
23. **Vajzovic L, Hendrickson AE, O'Connell RV, et al.** *Maturation of the human fovea: correlation of spectral-domain optical coherence tomography findings with histology.* Am J Ophthalmol. 2012;154(5):779–789.e2. PMID: `22898189` · DOI: `10.1016/j.ajo.2012.05.004`
24. **Hendrickson A, Zhang C.** *Development of cone photoreceptors and their synapses in the human and monkey fovea.* J Comp Neurol. 2019;527(1):38–51. PMID: `28074469` · DOI: `10.1002/cne.24170`
25. **Samara WA, Say EA, Khoo CT, et al.** *Correlation of foveal avascular zone size with foveal morphology in normal eyes using optical coherence tomography angiography.* Retina. 2015;35(11):2188–2195. PMID: `26469536` · DOI: `10.1097/iae.0000000000000847`
26. **Young RW.** *The renewal of rod and cone outer segments in the rhesus monkey.* J Cell Biol. 1971;49(2):303–318. PMID: `19866760` · DOI: `10.1083/jcb.49.2.303`
27. **Jonas JB, Gusek GC, Naumann GO.** *Optic disc, cup and neuroretinal rim size, configuration and correlations in normal eyes.* Invest Ophthalmol Vis Sci. 1988;29(7):1151–1158. PMID: `3417404`
28. **Jonas JB, Berenshtein E, Holbach L.** *Anatomic relationship between lamina cribrosa, intraocular space, and cerebrospinal fluid space.* Invest Ophthalmol Vis Sci. 2003;44(12):5189–5195. PMID: `14638716` · DOI: `10.1167/iovs.03-0174`
29. **Higashide T, Udagawa S, Araie M, et al.** *Relationships between distance from the fovea to the disc and macular retinal layer thickness differ between normal and glaucomatous eyes.* Sci Rep. 2025;15:11829. PMID: `40185895` · DOI: `10.1038/s41598-025-96741-w`
30. **Wesley RE, McCord CD Jr, Jones NA.** *Height of the tarsus of the lower eyelid.* Am J Ophthalmol. 1980;90(1):102–105. PMID: `7395948` · DOI: `10.1016/s0002-9394(14)75084-6`
31. **Goold LA, Casson RJ, Selva D, Kakizaki H.** *Tarsal height.* Ophthalmology. 2009;116(9):1831–1831.e2. PMID: `19729100` · DOI: `10.1016/j.ophtha.2009.05.035`
32. **Mandal SK, Majumdar B, Ganguly P, et al.** *Total or subtotal replacement of tarsal plate by novel silicone plate for upper eyelid reconstruction in malignant tumors.* Indian J Ophthalmol. 2021;69(10):2788–2793. PMID: `34571636` · DOI: `10.4103/ijo.ijo_2822_20`
33. **To'xtayev Q.R.** *Gistologiya, sitologiya va embriologiya.* Toshkent, 2019 — XI bob ("Ko'ruv a'zosi"), 382–416-betlar.
34. **Yushkantseva S.I., Bykov V.L.** *Gistologiya, sitologiya va embriologiya atlasi* (o'zbekcha nashri) — 59–62-betlar, 125–132-rasmlar.

### CX-7 — hujayra va plastinka masshtabi

| Tuzilma | O‘lchanadigan belgi | O‘lcham | Manba |
|---|---|---|---|
| `stroma-lamella` | Inson shox pardasi stromasidagi bitta kollagen plastinkasining qalinligi | 1–3 mkm | [Inson shox pardasining lamellyar tuzilishi, SHG mikroskopiyasi, 2023](https://doi.org/10.1038/s41377-023-01224-0) |
| `limbal-stem` | Limb epiteliysidagi kam differensiallashgan ildiz hujayrasi diametri | ≤12 mkm | [Limb epitelial ildiz hujayralari, 2024](https://doi.org/10.1186/s12967-024-05603-y) |
| `suprachoroid` | Xorioideyaning skleraga tutash tashqi plastinkasi qalinligi | ≈30 mkm | To‘xtayev, 399-bet, «qalinligi 30 mkm atrofida» |
