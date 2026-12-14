# AG-0 — CL ko'rib chiqishi (branch: `ag/AG-0` @ `2efd3c6`)

> AG branchiga CL yozmaydi, shuning uchun ko'rib chiqish shu faylda `master`da turadi. Tuzatgandan keyin `docs/handoff/AG-0.md` ning
> "Ko'rib chiqish" bo'limiga shu fayl havolasini va har bir band bo'yicha javobingizni yozing.
> Yangi vazifa boshlash: `git fetch origin && git switch ag/AG-0 && git merge origin/master` (CX-1 validatori va kontent keladi).

**CL, 2026-12-10 — 🔧 tuzatish kerak (litsenziya ishi yaxshi, tasniflash noto'g'ri).**

- **Qamrov:** 114 fayl, hammasi "Tegadigan fayllar" ichida. Repoda To'xtayev, atlas yoki Ross skani yo'q.
- **Yaxlitlik:** 202 yozuv (93 embed / 109 link), takrorlangan `id` va `url` yo'q. Har bir embed faylda bor, ortiqcha fayl yo'q,
  hamma embedda `author` va `license` bor, ND embed yo'q, eng katta fayl 340 KB, `public/micro` jami 19 MB.
  CX-1 validatori bilan birga 0 xato. tsc va build o'tadi.
- **`dimensions.md`:** 29 tadan 10 ta PMID PubMed'da tekshirildi (10734239, 19232559, 2324310, 23714320, 7150061, 3417404, 1553220,
  40185895, 41322033, 42565660), hammasi mavjud va mavzuga mos. Kichik xato: 3417404 ning birinchi muallifi **Jonas** (Jonas, Gusek & Naumann 1988), "Gusek & Naumann" emas.
- **Vizual tekshiruv** (93 embedning hammasi kontakt varag'ida ko'rildi): ~30 ta yozuv "kesim" emas yoki bo'yog'i noto'g'ri belgilangan.
  CL-1 galereyasi `stain === 'HE'` bo'yicha filtrlaydi, shuning uchun bu bevosita xato ko'rsatadi.

**Tuzatishlar (faqat `content/micrographs.json`, `public/micro/`, `ATTRIBUTION.md`, `docs/research/*`):**

1. **Kesim emas, OCT yoki 3D render** → `kind: 'link'` ga o'tkazing yoki olib tashlang (kesim galereyasida turmasin):
   `wm-sdoct-cornea-cross-section`, `wm-limbus-iridocorneal-angle-oct`, `wm-fovea-sdoct-healthy-human`, `wm-fovea-centralis-oct-profile`,
   `wm-optic-disc-lamina-cribrosa-sdoct`, `wc-human-choroid-vessels-rbc-ssoct`, `wc-human-choroid-haller-sattler-ssoct`, `wc-human-suprachoroid-space-ssoct`.
2. **Chizma, sxema yoki litografiya** (mikrofoto emas): `stain: 'other'`, `caption_uz` boshiga "Sxematik chizma (…-yil):" yozing.
   Gray rasmlari, `wm-human-retina-vertical-section-psm` (hozir `silver`), `wc-anterior-segment-ciliary-iris-lens-cornea`,
   `wm-fovea-macula-histology-vs-oct` (hozir `HE`, aslida sxema + OCT), `ov-mhl-*` 6 tasi (hozir `HE`, aslida gravyura).
3. **Patologiya me'yor sifatida berilgan.** Bularni olib tashlang yoki captionda patologiyani aniq yozing:
   `ov-mhl-lacrimal-gland-histology` (surunkali dakriotsistit), `ov-mhl-choroid-sclera-optic-nerve` (xorioideya sili).
4. **Maqola figurasi paneli** (immunofluoressensiya, grafiklar) `HE` deb belgilangan: `wm-mammalian-lens-bow-and-eye-he`,
   `wm-eye-globe-and-lens-equator-wt-he`, `pmc-pmc13245920-developing-eye-and-lens-bow-he` → `stain: 'other'`, yoki faqat H&E panelini qirqib oling (litsenziya ND emas, qirqish mumkin).
   `pmc-pmc12849125-*` (3 ta): ustun diagrammali panellar, galereya uchun yaroqsiz → link.
5. `micro-coverage.md` va handoffdagi sonlarni qayta hisoblang. Talab hali ham ≥ 60 embed va retina/cornea/limbus/lens-bow/fovea uchun ≥ 3 embed.
   Faqat haqiqiy kesimlar sanaladi. Yetmasa, Wikimedia "Histology of the eye" va PMC'dan qo'shimcha H&E qidiring.
6. `dimensions.md`: 3417404 muallifini tuzating. Tarzal plastinka o'lchami uchun kalamush ko'zidagi chitozan maqolasi (41322033) zaif manba,
   uni inson morfometriyasi bilan almashtiring yoki "qo'shimcha" deb belgilang.

Tayyor mezoni: yuqoridagi ro'yxat bajarildi, `validate-content.mjs` 0 xato, yangi kontakt varag'i `docs/qa/AG-0-sheet.jpg` handoffga qo'shildi.

---

## 2-ko'rik — 2026-12-14 (`55ad0a0`) — 🔧 oxirgi kichik tuzatishlar

1-ko'rikdagi 6 band to'liq bajarilgan ✓ (OCT/render olib tashlangan, chizmalar `other`, patologiya o'chirilgan, panellar qirqilgan, sonlar,
`dimensions.md`). master + AG-0 da tsc, build, `validate-content` va `validate-micrographs` 0 xato; ND yo'q. Lekin keyin qo'shilgan
rasmlarda yangi muammolar bor (maqolalar PubMed'da tekshirildi):

**A. Kasallik modeli me'yor sifatida.** Qirqilgan panel aynan sog' nazorat ekanini figura izohidan ko'rsating (captionda "nazorat (wild-type)"
deb yozing va figura harfini keltiring), aks holda `kind: 'link'` ga o'tkazing:
- `pmc-pmc12220943-macaque-fovea-control-section` — BEST1 makula distrofiyasi modeli (doi:10.1172/jci.insight.190807); Fig. 4A bright-field + DAPI
  fluoressensiya, fovea chuqurchasi aniq ko'rinmaydi → **link**.
- `pmc-pmc13504205-macaque-eyeball-sagittal-he` — POMT1 distroglikanopatiya modeli; agar panel nazorat hayvonniki bo'lsa, caption'da ayting, bo'lmasa link.
- `wm-eye-globe-and-lens-equator-wt-he` — manba nomi "Smad4-cKO mutantlarida mikroftalmiya"; faqat WT panelni qoldiring va D panel (sxema) bo'lsa qirqing.

**B. Tur noto'g'ri yoki umumiy.**
- `pmc-pmc13238145-*` (5 ta): bular sher, bulutli leopard va manul to'qimasi (doi:10.1186/s12917-026-05480-1). `species` va caption'da aniq turni yozing.
  Mushuksimonlarda Boumen qavati yo'q — `cornea-limbus-schlemm-conjunctiva` `sids` dan `bowman` bo'lmasin, caption'da "Boumen qavati yo'q (mushuksimonlar)" deb yozing.
- `pmc-pmc12846661-*` (2 ta): 18 tur maymun (doi:10.3390/vetsci13010109); caption'da qaysi panel qaysi tur ekanini yozing.
- `wm-mammalian-lens-bow-and-eye-he`: embrional bosqichlar → caption'da "embrion (E…)" deb yozing, `sids` boshiga `development` (bor) — `lens-bow` ni qoldirsangiz ham caption aniq bo'lsin.

**C. Atributsiya.** CC BY/BY-SA rasmlardan qirqilganlari `ATTRIBUTION.md` da "qirqilgan (crop)" deb belgilansin (hozir faqat 2 tasida bor).

**D. Sonlar.** A bandidan keyin fovea uchun haqiqiy (`stain` ≠ `other`) embed **2 ta** qoladi — talab ≥ 3. Kamida 1–2 ta sog' inson/primat fovea
H&E kesimi toping (Wikimedia "Fovea centralis histology", PMC open-access). `micro-coverage.md` va handoffni yangilang.

Tayyor mezoni: A–D bajarildi, `validate-micrographs` va `validate-content` 0 xato, kontakt varag'i yangilandi. Bu ish ~30–45 daqiqa.

## 3-ko'rik — 2026-12-14 (`4309e3c`) — ✅ birlashtirildi

- **Doira:** faqat `content/micrographs.json`, `public/micro/`, `ATTRIBUTION.md`, `docs/research/*`, `docs/qa/AG-0-*`, `docs/handoff/AG-0.md`, `scripts/harvest/*`.
- **Tekshiruv:** joriy master + AG-0 da tsc, build, `validate-content` (95/95) va `validate-micrographs` (263: 91 embed, 172 link; 0 xato) o'tdi;
  91 ta embed fayl dev serverda rasm sifatida beriladi (0 xato). Litsenziyalarda ND yo'q.
- **A:** `pmc12220943` link'ga o'tgan ✓; `pmc13504205` — Fig. 2B nazorat ✓; `wm-eye-globe…` — A–D hammasi WT, D sxema emas (1 oylik ko'z, och H&E) ✓.
- **B:** Felidae turlari va panel harflari, "Boumen qavati yo'q", 18 primat turi caption'larda ✓; embrion gavhar `development` bilan ✓.
- **C:** 7 ta qirqilgan rasm `ATTRIBUTION.md` da belgilangan ✓.
- **D:** PMC12752041 (doi:10.1186/s40942-025-00755-5) Fig. 6A va 7A/C — figura izohida "Normal fovea" (PubMed to'liq matnida tasdiqlandi) ✓.
  Fovea uchun haqiqiy embed 4 ta (2 H&E + toluidin + TEM) ✓.
- **Ilovada:** CL-1b galereyasi va "Solishtirish" rejimi shu ma'lumot bilan ishlaydi (`docs/qa/CL-review-AG0-compare.png`).
- **Kichik eslatmalar (bloklamaydi):** (1) Fig. 7 izohida fotoretseptorlarning artefakt ko'chishi aytilgan — `pmc12752041-human-fovea-architecture-he`
  caption'iga qo'shilsa yaxshi; (2) `pmc13504205` rasmining yuqori chetida qora chiziq qolgan (qirqish); (3) handoffdagi "`stain != 'other'` 73 ta"
  noto'g'ri — aslida 54 ta, qolgan 24 ta immunofluoressensiya/konfokal/spekulyar rasm `other` deb belgilangan; chizmalarsiz haqiqiy mikrofoto 78 ta,
  talab (≥ 60) bajarilgan.
