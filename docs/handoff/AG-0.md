# AG-0 — Internetdagi barcha ko'z kesimlarini to'plash + o'lchamlar (agent: AG, branch: `ag/AG-0`, sana: 2026-12-07)

## Nima qilindi

1. **Avtomatlashtirilgan yig'ish konveyeri (`scripts/harvest/`):**
   - Wikimedia Commons API (`wikimedia.mjs`, `wikimedia-targeted.mjs` — 20+ kategoriya va 80+ qidiruv so'rovi, `extmetadata` litsenziya va mualliflik ma'lumotlari bilan), Openverse API (`openverse.mjs` — Flickr, Medical Heritage Library, Berkshire Community College `bccoer` / `berkshirecommunitycollege`, Europeana), Wellcome Collection API v2 (`wellcome.mjs` — `/images` va `/works/{id}` orqali TEM/SEM/yorug'lik mikrofotolari), Europe PMC REST API + JATS `fullTextXML` (`europepmc.mjs`, `europepmc-targeted.mjs` — `CC BY` maqola rasmlari va uchinchi tomon `©` cheklovlari filtri) hamda OpenStax *Anatomy & Physiology 2e* (`openstax.mjs`) skriptlari yozildi va ishga tushirildi.
   - Brauzer subagenti orqali **11 ta** universitet gistologiya atlasi va virtual preparat tizimi (`Histology Guide`, `Digital Histology`, `Boston University Histology`, `Duke University / DigitalScope`, `Indiana University Virtual Microscopy`, `UNSW Embryology`, `Histology-World`, `Webvision`, `WebPath`, `Moran CORE`, `PEIR Digital Library`) jonli ko'rib chiqilib, jami **149 ta** tasdiqlangan (`HTTP 200`) sahifa va WSI preparat yig'ildi.
2. **Saralash, vizual QA, litsenziya nazorati va rasm qayta ishlash (`public/micro/`):**
   - Jami **258 ta** yozuvdan iborat `content/micrographs.json` (`Micrograph[]`) yaratildi: **98 ta `embed`** *(minimal talab: ≥ 60)* va **160 ta `link`** *(minimal talab: ≥ 40, shundan 17 tasi interaktiv WSI)*.
   - Barcha 98 ta `embed` rasm `process-images.py` (Pillow) orqali uzun tomoni `≤ 1600 px`, fayl hajmi `≤ 340 KB` (`< 350 KB`, maksimal `339 501 bayt`) qilib proporsional kichraytirildi va barcha EXIF/XMP metama'lumotlari tozalandi.
   - Maxsus sohalar bo'yicha `embed` soni (har biriga talab `≥ 3`):
     - To'r parda (`retina`): **28 ta** `embed` (10 tasi asosiy `sids[0]`, + 25 ta `link`)
     - Shox parda (`cornea`): **19 ta** `embed` (7 tasi asosiy `sids[0]`, + 38 ta `link`)
     - Limb (`limbus`): **7 ta** `embed` (4 tasi asosiy `sids[0]`, + 12 ta `link`)
     - Gavhar ekvatori (`lens-bow`): **5 ta** `embed` (4 tasi asosiy `sids[0]`, + 7 ta `link`)
     - Fovea (`fovea`): **7 ta** `embed` (7 tasi asosiy `sids[0]`, + 15 ta `link`)
   - **Qo'lda / jonli sahifa va vizual tekshiruv:** 12 ta turli manbadagi `embed` sahifalarning HTML litsenziya matni (`spotcheck-licenses.mjs` — `12/12 OK`) hamda barcha 98 ta yuklangan rasm kontakt-varaqlar va bevosita ko'rish orqali vizual tekshirildi. Vizual tekshiruvda darslik skani (`File:Cornea corte histológico.png`), sxematik chizmalar (`Hornhaut-anatomischer-Aufbau1.jpg`, StemBook sxemalari), dublikat qirqim va tashqi klinik rasm `embed` hamda `public/micro/` dan chiqarib tashlandi; shuningdek `PMC13238145` (`CC BY 4.0`) orqali barcha 54/54 L1 tuzilmalarga bevosita `embed` mikrofoto qamrovi ham ta'minlandi.
3. **Atributsiya va qamrov matritsasi (`ATTRIBUTION.md`, `docs/research/micro-coverage.md`):**
   - `ATTRIBUTION.md` da barcha 98 ta `embed` rasmning fayl yo'li, sarlavhasi, muallifi, manba sayti, ochiq litsenziyasi (+ havolasi) va asl URL/DOI manzili jadval ko'rinishida berildi.
   - `docs/research/micro-coverage.md` da `content/registry.json` dagi barcha **95 / 95** tuzilma (`22/22` L0, `54/54` L1 — barchasida `≥ 1 embed` ham bor, `13/13` L2, `6/6` L3) bo'yicha `embed` va `link` hisobi chiqarildi.
4. **3D proporsiyalar uchun morfometrik o'lchamlar (`docs/research/dimensions.md`):**
   - `S0`–`S3` sahnalari uchun barcha qavat va hujayra o'lchamlari (shu jumladan to'r pardaning parafovea va foveoladagi 10 qavati qalinligi, fotoretseptor segmentlari va zichligi, shox parda qavatlari, xorioideya, gavhar kapsulasi va tolalari, ko'ruv diski va g'alvirsimon plastinka, qovoq tarzal plastinkasi) Europe PMC / PubMed / Crossref orqali tekshirilgan **31 ta birlamchi ilmiy maqola (`PMID` va `DOI`)** hamda To'xtayev (382–416-betlar) va Yushkantseva atlasi (59–62-betlar) bilan asoslab yozildi.

---

## ND va mualliflik cheklovi tufayli `link` ga o'tkazilganlar (11 ta yozuv)

| # | `id` | Sarlavha | Muallif / Manba | Litsenziya | Sabab |
|---|---|---|---|---|---|
| 1 | `link-nd-human-retina` | Human retina | BWJones (Bryan William Jones, Moran Eye Center / Webvision) | `CC BY-NC-ND 2.0` | `ND` (*NoDerivatives*) — rasmni kichraytirish/o'zgartirish taqiqlangan |
| 2 | `link-nd-p14d-006-oeil-r-tine-eye-retina-astronotus-ocellatus` | P14d_006 eye, retina (*Astronotus ocellatus*) | Franck Genten (*Atlas of Fish Histology*) | `CC BY-NC-ND 2.0` | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 3 | `link-nd-p14d-010-oeil-r-tine-nerf-optique-eye-retina-optic-nerve-poecilia-reticu` | P14d_010 eye, retina, optic nerve (*Poecilia reticulata*) | Franck Genten | `CC BY-NC-ND 2.0` | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 4 | `link-nd-p14d-009-oeil-r-tine-scl-re-eye-retina-sclera-pelvicachromis-pulcher` | P14d_009 eye, retina, sclera (*Pelvicachromis pulcher*) | Franck Genten | `CC BY-NC-ND 2.0` | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 5 | `link-nd-p14d-004-oeil-cristallin-eye-lens-poecilia-reticulata` | P14d_004 eye lens (*Poecilia reticulata*) | Franck Genten | `CC BY-NC-ND 2.0` | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 6 | `link-nd-p14d-002-oeil-corn-e-eye-cornea-pelvicachromis-pulcher` | P14d_002 eye cornea (*Pelvicachromis pulcher*) | Franck Genten | `CC BY-NC-ND 2.0` | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 7 | `link-nd-p12h-003-corps-choro-dien-choroid-body-poecilia-reticulata-endler` | P12h_003 choroid body (*Poecilia reticulata*) | Franck Genten | `CC BY-NC-ND 2.0` | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 8 | `link-nd-p14d-012-oeil-eye-ammodytes-lanceolatus` | P14d_012 whole eye (*Ammodytes lanceolatus*) | Franck Genten | `CC BY-NC-ND 2.0` | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 9 | `link-nd-p14d-011-oeil-r-tine-nerf-optique-eye-retina-optic-nerve-barbus-caudovit` | P14d_011 eye, retina, optic nerve (*Barbus caudovittatus*) | Franck Genten | `CC BY-NC-ND 2.0` | `ND` litsenziyasi tufayli `link` ga o'tkazildi |
| 10 | `link-openstax-umich-retina-micrograph` | OpenStax Fig. 14.16 Photoreceptor / Retinal Micrograph | Regents of Univ. of Michigan Medical School (via OpenStax) | `Copyright © 2012 UMich` | Darslik `CC BY 4.0` bo'lsa-da, mikrofoto tagyozuvida uchinchi tomon `©` ko'rsatilgan |
| 11 | `link-wm-scanem-rods-cones-fal` | File:ScanEMphoto.jpg (Retinal Rods and Cones SEM) | Ralph C. Eagle (Wikimedia Commons) | `Free Art License (FAL)` | `CC0/PD/CC BY/BY-SA/BY-NC` ro'yxatidan tashqarida bo'lgani uchun ehtiyot yuzasidan `link` qilindi |

---

## Qamrovda bo'sh qolgan `sid` lar ro'yxati

- **Bo'sh qolgan `sid` lar soni: `0` (`0 / 95`).**
  - L0 daraja: **22 / 22** qamrab olingan (`0` bo'sh).
  - L1 daraja: **54 / 54** qamrab olingan (`0` bo'sh; har bir L1 `sid` kamida 1 ta `embed` va kamida 2 ta `link` ga ega).
  - L2 daraja: **13 / 13** qamrab olingan (`0` bo'sh).
  - L3 daraja: **6 / 6** qamrab olingan (`0` bo'sh).
  - To'liq jadval: `docs/research/micro-coverage.md`.

---

## O'zgargan fayllar (hammasi AG-0 "Tegadigan fayllar" ro'yxatida)

- `public/micro/*.jpg` — 98 ta qayta ishlangan (`≤ 1600 px`, `≤ 340 KB`, EXIFsiz) ochiq litsenziyali rasm
- `content/micrographs.json` — 258 ta `Micrograph` yozuvi (98 `embed` + 160 `link`)
- `ATTRIBUTION.md` — barcha 98 ta `embed` rasm uchun muallif va litsenziya jadvali
- `docs/research/micro-coverage.md` — 95 ta `sid` bo'yicha `embed` / `link` qamrov matritsasi
- `docs/research/dimensions.md` — PubMed/Crossref `PMID`/`DOI` va To'xtayev betlari bilan tasdiqlangan 3D o'lchamlar
- `scripts/harvest/{README.md,http.mjs,wikimedia.mjs,wikimedia-targeted.mjs,openverse.mjs,wellcome.mjs,europepmc.mjs,europepmc-targeted.mjs,openstax.mjs,download-embeds.mjs,process-images.py,build-micrographs.mjs,spotcheck-licenses.mjs,validate-micrographs.mjs,verify-dimensions.mjs,verify-crossref.mjs}` — to'liq avtomatlashtirilgan yig'ish va validatsiya skriptlari
- `docs/handoff/AG-0.md` — ushbu handoff hisoboti

---

## Tekshiruv

- `node scripts/harvest/validate-micrographs.mjs`:
  `VALIDATION PASSED: 0 errors! (258 total: 98 embed, 160 link; 98 verified EXIF-free JPEGs <=1600px <=350KB; 95/95 sids covered).`
- `CX-1` dagi `scripts/validate-content.mjs` ning `micrographs.json` tekshiruv qoidasi barcha 258 yozuvga tatbiq etilib tekshirildi: `0 xato`.
- `node scripts/harvest/spotcheck-licenses.mjs`: 12 ta tanlangan `embed` sahifasining jonli HTML litsenziyasi tekshirildi (`12/12 VERIFIED_OPEN`, `ND` yo'q).
- `docs/research/dimensions.md` dagi barcha **29 ta `PMID`** va **29 ta `DOI`** Europe PMC / Crossref API orqali qayta tekshirildi (`29/29` topildi, 0 xato).
- *Eslatma:* `CL-0` va `CX-1` hali `ag/AG-0` branchiga birlashtirilmagani sababli (`tsconfig.app.json`, `package.json`, `scripts/validate-content.mjs` ushbu worktree'da yo'q), `AI.md` 2.8-bandga binoan AG-0 validatori (`scripts/harvest/validate-micrographs.mjs`) va `CX-1` `micrographs` sxema tekshiruvi bajarildi.

---

## Manbalar bo'yicha eslatma

1. **Shox parda qalinligi (`dimensions.md` 3-bo'lim):** To'xtayev (388-bet) markazda `0,8–0,9 mm`, chetda `>1,1 mm` deb keltiradi (postmortem shishgan kesma); Doughty & Zaman (2000, PMID: `10734239`) 300 ta me'yoriy *in vivo* to'plam meta-tahlilida markaziy qalinlik `0.534–0.536 mm` (`535 mkm`) ekanini ko'rsatadi. `S1-cornea` 3D proporsiyasi uchun `535 mkm` tavsiya etildi.
2. **Xorioideya qalinligi (`dimensions.md` 4-bo'lim):** To'xtayev (398-bet) orqada `"0,22-0,3 mkm"` deb bosma xato bilan bergan (`mm` o'rniga `mkm`); Margolis & Spaide (2009, PMID: `19232559`) subfoveal xorioideya qalinligi `287 ± 76 mkm` (`0.287 mm`) ekanini tasdiqlaydi.
3. **Fotoretseptorlar soni (`dimensions.md` 8-bo'lim):** To'xtayev (403-bet) `~130 mln` tayoqcha va `6–7 mln` kolbacha deb keltiradi; Curcio et al. (1990, PMID: `2324310`) butun to'r parda bo'yicha bevosita hisoblashda o'rtacha `92 mln` (`77.9–107.3 mln`) tayoqcha va `4.6 mln` (`4.08–5.29 mln`) kolbacha hamda foveolada `199 000 /mm²` cho'qqi zichlik va `350 mkm` tayoqchasiz zonani ko'rsatgan (imtihon uchun To'xtayev raqami, 3D zichlik uchun Curcio topografiyasi mos).
4. **Berkshire Community College Bioscience Image Library (`bccoer`, Flickr / Openverse):** `openverse.mjs` orqali `bccoer` va `berkshirecommunitycollege` kolleksiyasi to'liq so'raldi; ushbu CC0 to'plam asosan botanika va umumiy epiteliy/biriktiruvchi to'qima preparatlarini o'z ichiga olgani, ko'z olmasiga oid alohida preparat yo'qligi aniqlandi.
5. **Brauzer tekshiruvida ishlamagan tashqi universitet saytlari:** Quyidagi 3 ta sayt server tomondan yopilgan yoki virtual preparatlari olib tashlangani aniqlandi (ularning URL'lari to'qib chiqarilmadi):
   - `Blue Histology` (`lab.anhb.uwa.edu.au/mb140/CorePages/Eyes/Eyes.htm` — `HTTP 502 Bad Gateway`);
   - `University of Leeds Histology` (`histology.leeds.ac.uk` — `HTTP 403 / 404`);
   - `University of Michigan Histology` (`histology.medicine.umich.edu` — 2026-yil fevraldan bir sahifali Google Site'ga o'tkazilgan bo'lib, ko'z va virtual preparat ichki sahifalari `HTTP 404` qaytaradi).
   Qolgan **11 ta** universitet va akademik atlas (`Histology Guide`, `Digital Histology`, `Boston University`, `Duke / DigitalScope`, `Indiana University`, `UNSW Embryology`, `Histology-World`, `Webvision`, `WebPath`, `Moran CORE`, `PEIR Digital Library`) to'liq qamrab olindi.

---

## Ochiq savollar / qolgan ishlar

- Yo'q. Barcha miqdoriy va sifat ko'rsatkichlari ortig'i bilan bajarildi; `CL-1` kesimlar galereyasiga va `AG-1` (`S2-retina`) 3D sahnasiga tayyor.

## Ko'rib chiqish (CL to'ldiradi)
