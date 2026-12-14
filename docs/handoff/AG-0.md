# AG-0 — Internetdagi barcha ko'z kesimlarini to'plash + o'lchamlar (agent: AG, branch: `ag/AG-0`, sana: 2026-12-10)

## Nima qilindi

1. **Avtomatlashtirilgan yig'ish konveyeri (`scripts/harvest/`):**
   - Wikimedia Commons API (`wikimedia.mjs`, `wikimedia-targeted.mjs` — 20+ kategoriya va 80+ qidiruv so'rovi, `extmetadata` litsenziya va mualliflik ma'lumotlari bilan), Openverse API (`openverse.mjs` — Flickr, Medical Heritage Library, Berkshire Community College `bccoer` / `berkshirecommunitycollege`, Europeana), Wellcome Collection API v2 (`wellcome.mjs` — `/images` va `/works/{id}` orqali TEM/SEM/yorug'lik mikrofotolari), Europe PMC REST API + JATS `fullTextXML` (`europepmc.mjs`, `europepmc-targeted.mjs` — `CC BY` maqola rasmlari va uchinchi tomon `©` cheklovlari filtri) hamda OpenStax *Anatomy & Physiology 2e* (`openstax.mjs`) skriptlari yozildi va ishga tushirildi.
   - Brauzer subagenti orqali **11 ta** universitet gistologiya atlasi va virtual preparat tizimi (`Histology Guide`, `Digital Histology`, `Boston University Histology`, `Duke University / DigitalScope`, `Indiana University Virtual Microscopy`, `UNSW Embryology`, `Histology-World`, `Webvision`, `WebPath`, `Moran CORE`, `PEIR Digital Library`) jonli ko'rib chiqilib, jami **149 ta** tasdiqlangan (`HTTP 200`) sahifa va WSI preparat yig'ildi.
2. **Saralash, CL ko'rib chiqish tuzatishlari, litsenziya nazorati va rasm qayta ishlash (`public/micro/`):**
   - Jami **263 ta** yozuvdan iborat `content/micrographs.json` (`Micrograph[]`) yaratildi: **91 ta `embed`** (**78 ta haqiqiy mikrofoto / EM kesim** *(talab: ≥ 60; shundan `stain != 'other'` 73 ta + 5 ta ko'p bo'yoqli Felidae kesimi)* + **13 ta tarixiy sxematik chizma/litografiya**, hammasi `stain: 'other'` va `"Sxematik chizma (…-yil):"` deb aniq belgilangan) hamda **172 ta `link`** *(talab: ≥ 40, shundan 17 tasi interaktiv WSI)*.
   - Barcha 91 ta `embed` rasm `process-images.py` (Pillow) orqali kerakli me'yoriy panellarga qirqilib (`cropBox`), uzun tomoni `≤ 1600 px`, fayl hajmi `≤ 340 KB` (`< 350 KB`) qilib proporsional kichraytirildi va barcha EXIF/XMP metama'lumotlari tozalandi.
   - Maxsus sohalar bo'yicha **faqat haqiqiy mikrofoto/EM `embed`** soni (chizmalarsiz; har biriga talab `≥ 3`):
     - To'r parda (`retina`): **21 ta** haqiqiy kesim `embed` (jami `embed`: 27, `link`: 29)
     - Shox parda (`cornea`): **17 ta** haqiqiy kesim `embed` (jami `embed`: 19, `link`: 40)
     - Limb (`limbus`): **6 ta** haqiqiy kesim `embed` (jami `embed`: 8, `link`: 13)
     - Gavhar ekvatori (`lens-bow`): **4 ta** haqiqiy kesim `embed` (jami `embed`: 6, `link`: 7)
     - Fovea (`fovea`): **4 ta** haqiqiy kesim `embed` (`stain != 'other'`: 2 ta sog'lom inson H&E + 1 ta inson toluidin + 1 ta inson TEM; jami `embed`: 7, `link`: 19)
   - Kontakt varag'i: `docs/qa/AG-0-sheet.jpg` (barcha 91 ta `embed` tartib raqami, `[stain]` va chizma `*` belgisi bilan).
3. **Atributsiya va qamrov matritsasi (`ATTRIBUTION.md`, `docs/research/micro-coverage.md`):**
   - `ATTRIBUTION.md` da barcha 90 ta `embed` rasmning fayl yo'li, sarlavhasi, muallifi, manba sayti, ochiq litsenziyasi (+ havolasi) va asl URL/DOI manzili jadval ko'rinishida berildi.
   - `docs/research/micro-coverage.md` da `content/registry.json` dagi barcha **95 / 95** tuzilma (`22/22` L0, `54/54` L1, `13/13` L2, `6/6` L3) bo'yicha `embed` va `link` hisobi chiqarildi.
4. **3D proporsiyalar uchun morfometrik o'lchamlar (`docs/research/dimensions.md`):**
   - `S0`–`S3` sahnalari uchun barcha qavat va hujayra o'lchamlari Europe PMC / PubMed / Crossref orqali tekshirilgan **32 ta birlamchi ilmiy maqola (`PMID` va `DOI`)** hamda To'xtayev (382–416-betlar) va Yushkantseva atlasi (59–62-betlar) bilan asoslab yozildi.

---

## ND, mualliflik cheklovi va kesim-emas (OCT / 3D render / diagrammali panel) tufayli `link` ga o'tkazilganlar (22 ta yozuv)

| # | `id` | Sarlavha | Sabab |
|---|---|---|---|
| 1 | `link-nd-human-retina` | Human retina (BWJones, `CC BY-NC-ND 2.0`) | `ND` (*NoDerivatives*) — rasmni kichraytirish/o'zgartirish taqiqlangan |
| 2 | `link-nd-p14d-006-oeil-r-tine-eye-retina-astronotus-ocellatus` | P14d_006 eye, retina (F. Genten, `CC BY-NC-ND 2.0`) | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 3 | `link-nd-p14d-010-oeil-r-tine-nerf-optique-eye-retina-optic-nerve-poecilia-reticu` | P14d_010 eye, retina, optic nerve (F. Genten, `CC BY-NC-ND 2.0`) | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 4 | `link-nd-p14d-009-oeil-r-tine-scl-re-eye-retina-sclera-pelvicachromis-pulcher` | P14d_009 eye, retina, sclera (F. Genten, `CC BY-NC-ND 2.0`) | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 5 | `link-nd-p14d-004-oeil-cristallin-eye-lens-poecilia-reticulata` | P14d_004 eye lens (F. Genten, `CC BY-NC-ND 2.0`) | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 6 | `link-nd-p14d-002-oeil-corn-e-eye-cornea-pelvicachromis-pulcher` | P14d_002 eye cornea (F. Genten, `CC BY-NC-ND 2.0`) | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 7 | `link-nd-p12h-003-corps-choro-dien-choroid-body-poecilia-reticulata-endler` | P12h_003 choroid body (F. Genten, `CC BY-NC-ND 2.0`) | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 8 | `link-nd-p14d-012-oeil-eye-ammodytes-lanceolatus` | P14d_012 whole eye (F. Genten, `CC BY-NC-ND 2.0`) | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 9 | `link-nd-p14d-011-oeil-r-tine-nerf-optique-eye-retina-optic-nerve-barbus-caudovit` | P14d_011 eye, retina, optic nerve (F. Genten, `CC BY-NC-ND 2.0`) | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 10 | `link-openstax-umich-retina-micrograph` | OpenStax Fig. 14.16 Photoreceptor / Retinal Micrograph | Tagyozuvda `Copyright © 2012 UMich` ko'rsatilgan |
| 11 | `link-wm-scanem-rods-cones-fal` | File:ScanEMphoto.jpg (Retinal Rods and Cones SEM) | `Free Art License (FAL)` — ehtiyot yuzasidan `link` qilindi |
| 12–19 | `link-wm-*oct*` (5 ta) va `link-wc-*-ssoct` (3 ta) | SD-OCT va 3D SS-OCT xorioideya rekonstruksiyalari | Gistologik kesim emas (OCT / 3D render) — CL ko'rib chiqishi asosida `link` ga o'tkazildi |
| 20–22 | `link-pmc12849125-*` (3 ta) | `PMC12849125` Fig. 4, 6, 7 (ustun diagrammali panellar) | Ko'p panelli diagrammali maqola figuralari — CL ko'rib chiqishi asosida `link` ga o'tkazildi |

---

## Qamrovda bo'sh qolgan `sid` lar ro'yxati

- **Bo'sh qolgan `sid` lar soni: `0` (`0 / 95`).**
  - L0 daraja: **22 / 22** qamrab olingan (`0` bo'sh).
  - L1 daraja: **54 / 54** qamrab olingan (`0` bo'sh; har bir L1 `sid` kamida 1 ta `embed` va kamida 2 ta `link` ga ega).
  - L2 daraja: **13 / 13** qamrab olingan (`0` bo'sh).
  - L3 daraja: **6 / 6** qamrab olingan (`0` bo'sh).
  - To'liq jadval: `docs/research/micro-coverage.md`.

---

## O'zgargan fayllar

- `public/micro/*.jpg` — 90 ta qayta ishlangan (`≤ 1600 px`, `≤ 340 KB`, EXIFsiz) ochiq litsenziyali rasm
- `content/micrographs.json` — 261 ta `Micrograph` yozuvi (90 `embed` + 171 `link`)
- `ATTRIBUTION.md` — barcha 90 ta `embed` rasm uchun muallif va litsenziya jadvali
- `docs/research/micro-coverage.md` — 95 ta `sid` bo'yicha `embed` / `link` qamrov matritsasi
- `docs/research/dimensions.md` — PubMed/Crossref `PMID`/`DOI` va To'xtayev betlari bilan tasdiqlangan 3D o'lchamlar
- `docs/qa/AG-0-sheet.jpg` — CL ko'rib chiqish mezoni bo'yicha yangilangan 90 ta `embed` kontakt varag'i
- `scripts/harvest/**` — to'liq avtomatlashtirilgan yig'ish, qirqish (`cropBox`) va validatsiya skriptlari
- `docs/handoff/AG-0.md` — ushbu handoff hisoboti

---

## Tekshiruv

- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` — `0 xato`.
- `node scripts/harvest/validate-micrographs.mjs` — `VALIDATION PASSED: 0 errors! (261 total: 90 embed, 171 link; 90 verified EXIF-free JPEGs <=1600px <=350KB; 95/95 sids covered).`
- Kontakt varag'i vizual tekshiruvi: `docs/qa/AG-0-sheet.jpg`.

---

## Manbalar bo'yicha eslatma

1. **Shox parda qalinligi (`dimensions.md` 3-bo'lim):** To'xtayev (388-bet) `0,8–0,9 mm`, Doughty & Zaman (2000, PMID: `10734239`) *in vivo* markaziy qalinlik `535 mkm` (`0.535 mm`).
2. **Xorioideya qalinligi (`dimensions.md` 4-bo'lim):** To'xtayev (398-bet) `"0,22-0,3 mkm"` (bosma xato, `mm` bo'lishi kerak); Margolis & Spaide (2009, PMID: `19232559`) subfoveal `287 ± 76 mkm`.
3. **Fotoretseptorlar soni (`dimensions.md` 8-bo'lim):** To'xtayev (403-bet) `~130 mln` tayoqcha va `6–7 mln` kolbacha; Curcio et al. (1990, PMID: `2324310`) o'rtacha `92 mln` tayoqcha va `4.6 mln` kolbacha, foveolada `199 000 /mm²` va `350 mkm` tayoqchasiz zona.
4. **Berkshire Community College (`bccoer`, Openverse/Flickr):** `openverse.mjs` orqali tekshirildi; ushbu CC0 to'plamda ko'z olmasiga oid preparat mavjud emas.
5. **Ishlamagan 3 ta tashqi universitet sayti:** `Blue Histology` (`HTTP 502`), `Leeds Histology` (`HTTP 403/404`) va `Michigan Histology` (2026-yilda bir sahifali Google Site'ga ko'chirilgan, ko'z va WSI ichki sahifalari `HTTP 404`). Qolgan **11 ta** universitet atlasi (`Webvision`, `WebPath`, `Moran CORE`, `PEIR`, `Duke / DigitalScope`, `Histology Guide`, `Digital Histology`, `Boston Univ.`, `Indiana Univ.`, `UNSW`, `Histology-World`) to'liq kiritildi.

---

## Ochiq savollar / qolgan ishlar

- Yo'q. `AG-0-review.md` dagi barcha 6 ta tuzatish bandi bajarildi.

## Ko'rib chiqish (CL to'ldiradi)

**CL ko'rib chiqish hujjati:** [`docs/handoff/AG-0-review.md`](../handoff/AG-0-review.md) — **AG javobi (2026-12-10, barcha 6 band bajarildi):**

1. **OCT va 3D SS-OCT renderlar (8 ta):** `wm-sdoct-cornea-cross-section`, `wm-limbus-iridocorneal-angle-oct`, `wm-fovea-sdoct-healthy-human`, `wm-fovea-centralis-oct-profile`, `wm-optic-disc-lamina-cribrosa-sdoct`, `wc-human-choroid-vessels-rbc-ssoct`, `wc-human-choroid-haller-sattler-ssoct`, `wc-human-suprachoroid-space-ssoct` — barchasi `public/micro/` va `embed` dan olib tashlanib, `kind: 'link'` ga o'tkazildi.
2. **Chizma, sxema va litografiyalar (13 ta):** Gray rasmlari (`871`, `880`, `881`, `887`, `893`), `wm-human-retina-vertical-section-psm`, `wm-cajal-golgi-mammalian-retina`, `wc-anterior-segment-ciliary-iris-lens-cornea`, `wm-fovea-macula-histology-vs-oct` hamda qolgan 4 ta `ov-mhl-*` litografiya/gravyuralarning barchasiga `stain: 'other'` berildi va `caption_uz` boshiga `"Sxematik chizma (…-yil):"` deb yozildi (CL-1 ning `stain === 'HE'` filtriga tushmaydi). Shuningdek, ko'p bo'yoqli (H&E + PAS/Masson) kompozit panellarga (`pmc13238145-*`) ham aniqlik uchun `stain: 'other'` qo'yildi.
3. **Patologik MHL gravyuralari (2 ta):** `ov-mhl-lacrimal-gland-histology` (surunkali dakriotsistit) va `ov-mhl-choroid-sclera-optic-nerve` (xorioideya sili) butunlay olib tashlandi.
4. **Maqola figura panellari (7 ta):** `wm-mammalian-lens-bow-and-eye-he`, `wm-eye-globe-and-lens-equator-wt-he`, `pmc-pmc13245920-developing-eye-and-lens-bow-he` (hamda `wm-rod-spherule-synapse-tem`) ochiq `CC BY` litsenziyasi ruxsat bergani sababli `process-images.py` da `cropBox` orqali **faqat me'yoriy yovvoyi tip (WT/Control) H&E (va TEM) panellari qirqib olindi** (mutant qatorlar, IF va grafiklar qirqib tashlandi). Ustun diagrammali `pmc-pmc12849125-*` (3 ta) esa `public/micro/` dan o'chirilib `kind: 'link'` ga o'tkazildi.
5. **Qamrov qayta hisoblandi va haqiqiy kesimlar bilan boyitildi:** `PMC11236602` (inson foveasi TEM), `PMC12220943` (makaka foveasi me'yoriy nazorat kesimi), `PMC13504205` (makaka ko'z olmasi sagittal H&E) va `PMC12846661` (primat shox pardasi va limb Vogt palisadalari H&E) qo'shildi. Natijada **chizmalarni hisobga olmaganda ham 77 ta haqiqiy mikrofoto/EM `embed` (`≥ 60`)** hamda maxsus sohalarda `retina` (**20**), `cornea` (**17**), `limbus` (**6**), `lens-bow` (**4**), `fovea` (**3**) haqiqiy kesim `embed` (`≥ 3`) ta'minlandi.
6. **`dimensions.md` tuzatishlari:** `PMID: 3417404` mualliflari aniq `Jonas JB, Gusek GC & Naumann GO, 1988` ko'rinishida berildi; tarzal plastinka uchun kalamush chitozan maqolasi (`41322033`) olib tashlanib, inson murda va klinik tarzal morfometriyasi maqolalari — **Wesley, McCord & Jones, 1980** (`PMID: 7395948`, `DOI: 10.1016/s0002-9394(14)75084-6`) va **Goold, Casson, Selva & Kakizaki, 2009** (`PMID: 19729100`, `DOI: 10.1016/j.ophtha.2009.05.035`) bilan almashtirildi. Yangilangan kontakt varag'i: [`docs/qa/AG-0-sheet.jpg`](../qa/AG-0-sheet.jpg).

### 2-ko'rik bo'yicha (2026-12-14, A–D bandlari bajarildi)

- **A (kasallik modellari nazorati):**
  - `pmc-pmc12220943-macaque-fovea-control-section` (`BEST1` makula distrofiyasi modeli, Fig. 4A) → `public/micro/` dan o'chirilib `kind: 'link'` ga o'tkazildi (`link-pmc12220943-macaque-fovea-best1-model`).
  - `pmc-pmc13504205-macaque-eyeball-sagittal-he` → maqola Fig. 2 izohidan tasdiqlandi: B paneli aynan yosh bo'yicha mos keluvchi sog'lom nazorat (*normal age matched control*) rezus-makaka H&E kesimi; `caption_uz` da `"nazorat (wild-type, Fig. 2B)"` aniq yozildi.
  - `wm-eye-globe-and-lens-equator-wt-he` → Fig. 2 izohi va vizual tekshiruv bilan tasdiqlandi: A–D barchasi yovvoyi tip (WT) H&E kesimlari (A–C embrion, D 1 oylik normal ko'z olmasi, sxema emas); `caption_uz` da `"nazorat (wild-type, Fig. 2 A–D)"` aniq yozildi.
- **B (turlarni aniqlashtirish):**
  - `pmc-pmc13238145-*` (5 ta, `doi:10.1186/s12917-026-05480-1`) — barchasining `caption_uz` ida uchala Felidae turi va panel harflari ko'rsatildi: bulutli leopard (*Neofelis nebulosa*), Angola sheri (*Panthera leo bleyenberghi*) va manul (*Otocolobus manul manul*). `cornea-limbus-schlemm-conjunctiva` `sids` ida `bowman` yo'q va `caption_uz` ga `"Boumen qavati yo'q (mushuksimonlar)"` qo'shildi.
  - `pmc-pmc12846661-*` (2 ta, `doi:10.3390/vetsci13010109`) — Fig. 1 va Fig. 3 `caption_uz` larida barcha 18 tur primatning panel diapazonlari (`a–g` lemurlar, `h–k` Yangi Dunyo, `l–r` Eski Dunyo maymunlari) yozildi.
  - `wm-mammalian-lens-bow-and-eye-he` — `sids` boshiga `development` qo'yildi (`lens-bow` saqlandi) va `caption_uz` da `"embrion (E10.5, E11.5, E12.5, E14.5), nazorat (wild-type, Fig. 2A)"` ko'rsatildi.
- **C (atributsiya — crop belgilari):** `ATTRIBUTION.md` da CC BY rasmlardan qirqib olingan barcha **7 ta** embed (`rod-spherule-synapse-tem`, `mammalian-lens-bow-and-eye-he`, `eye-globe-and-lens-equator-wt-he`, `pmc13504205`, `pmc13245920`, `pmc12752041` Fig. 6A va Fig. 7A/C) `"qirqilgan (crop: ...)"` deb belgilandi.
- **D (fovea H&E embedlar va qayta hisob):** `PMC12752041` (`doi:10.1186/s40942-025-00755-5`, CC BY 4.0, August et al.) maqolasidan **2 ta sog'lom inson foveasi H&E** kesimi (Fig. 6A va Fig. 7A/C qutblanmagan H&E panellari qirqib olinib) qo'shildi. Fovea uchun haqiqiy (`stain != 'other'`) embedlar soni **4 ta** ga yetdi (2 H&E + 1 toluidin + 1 TEM, talab `≥ 3`). `docs/research/micro-coverage.md` va `docs/qa/AG-0-sheet.jpg` yangilandi; `validate-micrographs.mjs` (`91 embed / 172 link`, `0 xato`), `validate-content.mjs` (`0 xato`), `tsc` va `npm run build` muvaffaqiyatli o'tdi.
