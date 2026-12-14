# AG-1 — `S2-retina` ⭐: To'r pardaning 10 qavati va neyron zanjiri (agent: AG, branch: `ag/AG-1`, sana: 2026-12-12)

## Nima qilindi

1. **Parafoveal proporsiyadagi 10 qavatli 3D blok (`1 birlik = 1 mkm`, umumiy qalinlik `323.4 mkm`):**
   - `AG-0` morfometrik ko'rsatkichlari (`Spaide & Curcio, 2011`, `PMID: 21844839`; `Loduca et al., 2010`, `PMID: 20951975`), **To'xtayev** (400–410-betlar, 11.7–11.8-rasmlar) va **Yushkantseva atlasi** (61–62-betlar, 129, 131, 132-rasmlar) asosida 10 ta yopiq (watertight) qavat bloki va Brux bazal membranasi (`bruch`) qurildi:
     1. `r01-rpe` (`14 mkm`) — olti burchakli pigment epiteliotsitlar (`rpe-cell` `InstancedMesh`) va fotoretseptorlar tashqi segmentini o'rab turuvchi apikal mikrovorsinkalar;
     2. `r02-photoreceptor-layer` (`56 mkm`) — ko'p sonli silindrsimon tayoqchalar (`rod`) va kamroq sonli konussimon tashqi segmentli, keng ellipsoidli kolbachalar (`cone`);
     3. `r03-olm` (`2.2 mkm`) — tashqi chegaralovchi membrana;
     4. `r04-onl` (`65 mkm`) — 6–7 qator zich joylashgan fotoretseptor yadrolari (kolbachalarning yirik yadrolari OLM ostida bir qatorda, tayoqcha yadrolari chuqurroq qatorlarda — To'xtayev 404-bet);
     5. `r05-opl` (`28 mkm`) — tayoqcha sferulalari, kolbacha pedikulalari hamda bipolyar va gorizontal dendritlar sinaptik qavati;
     6. `r06-inl` (`40 mkm`) — tashqi zonada `horizontal`, o'rtada `bipolar` va `muller` cho'zinchoq yadrolari, ichki zonada `amacrine` neyronlar va 4 qatorli INL yadrolari;
     7. `r07-ipl` (`42 mkm`) — bipolyar aksonlari, amakrin o'simtalari va ganglionar dendritlar tutashgan sinaptik to'r;
     8. `r08-gcl` (`48 mkm`) — yirik multipolyar `ganglion` neyronlar va GCL ga siljigan `amacrine` hujayralar;
     9. `r09-nfl` (`26 mkm`) — ko'ruv nervi diski (`+X`) tomonga parallel yo'nalgan miyelinsiz akson tutamlari;
     10. `r10-ilm` (`2.2 mkm`) — Myuller tolalarining konussimon oyoqchalaridan hosil bo'lgan Babuxin membranasi.
2. **Radial Myuller gliyasi, qon tomirlar va yorug'lik yo'nalishi:**
   - `muller` ustun-hujayralari (`InstancedMesh`) `r03-olm` dan `r10-ilm` gacha barcha qavatlarni tik kesib o'tadi.
   - `retinal-vessels` (`NFL`/`GCL` yuza arteriola/venulalari va `INL`/`OPL` chuqur kapillyarlari) yopiq uchlari bilan qurilgan bo'lib, `CL-1a` virtual H&E preparatida eritrotsitli tomir ko'ndalang kesimlarini hosil qiladi (atlas 131-rasm, `11`).
   - Blok chap tomonida **yorug'lik yo'nalishi strelkasi** (`ILM → fotoretseptorlar`, invertirlangan to'r parda — To'xtayev 410-bet, atlas 132-rasm) joylashtirildi.
3. **Interaktivlik, navigatsiya va 2 ta o'quv animatsiyasi:**
   - `content/registry.json` dagi `S2-retina` ga tegishli barcha **20 / 20 `sid`** (+ `bruch` bazal qavati, jami 21 `sid`) bosiladi (`userData.sid`), materiallar faqat `ctx.material(sid)` orqali olingan.
   - **"Qavatlarga ajratish" (`explode`):** har bir qavat va unga biriktirilgan hujayra guruhi mutanosib ravishda Y o'qi bo'yicha ajraladi.
   - **`zoomTo`:** `r02-photoreceptor-layer`, `rod`, `cone` → `S3-photoreceptor`; `r09-nfl` → `S2-fovea`.
   - **Animatsiya 1 (`vertical-pathway`):** yorug'lik nurining invertirlangan to'r pardadan o'tishi → fotoretseptor → bipolyar → ganglionar → NFL aksonlari bo'ylab ko'ruv diskiga impuls ketishi.
   - **Animatsiya 2 (`lateral-convergence`):** `16` ta tayoqchaning `1` ta tayoqcha bipolyariga konvergensiyasi (`15–20 : 1`, xira yorug'lik sezgirligi) bilan kolbachaning `1 : 1` individual bog'lanishi (yuqori ko'rish o'tkirligi) hamda OPL da `horizontal` va IPL da `amacrine` lateral modulyatsiyasi (To'xtayev 406–408-betlar).

---

## O'zgargan fayllar (hammasi AG-1 "Tegadigan fayllar" ro'yxatida)

- `src/scenes/S2-retina/layout.ts` — 10 qavatning parafoveal mkm o'lchamlari, `explode` siljish xaritasi va deterministik PRNG
- `src/scenes/S2-retina/animations.ts` — doimiy yorug'lik yo'nalishi strelkasi hamda vertikal va lateral/konvergensiya animatsiyalari
- `src/scenes/S2-retina/index.ts` — `S2-retina` sahna moduli (10 qavat, 7 hujayra turi + RPE + qon tomirlar, `InstancedMesh` to'plamlari)
- `docs/qa/AG-1-real.png` — Real rejimi + Inspector (`r04-onl` tanlangan)
- `docs/qa/AG-1-he-slide.png` — H&E rejimi + Z kesimi va `CL-1a` virtual H&E preparati (atlas 131-rasm etaloniga mos)
- `docs/qa/AG-1-schema-explode.png` — Sxema rejimi + `explode` (qavatlarga ajratilgan holat, `muller` tanlangan)
- `docs/qa/AG-1-anim-convergence.png` — 2-animatsiya (`15–20 : 1` tayoqcha konvergensiyasi vs `1 : 1` kolbacha va lateral yo'llar)
- `docs/handoff/AG-1.md` — ushbu handoff hisoboti

---

## Tekshiruv

- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` → **0 xato** (`S2-retina` alohida lazy chunk sifatida yig'ildi, `95/95 id`, `95 savol`).
- Runtime unumdorlik tekshiruvi (`http://localhost:3031/`):
  - Bosiladigan `sid` lar: **21 ta** (`S2-retina` dagi barcha `20/20` `sid` + `bruch`);
  - Uchburchaklar soni: **132 948** *(chegara: ≤ 150 000)* ✅;
  - Draw calls: **37** (`24` ta `InstancedMesh`, MacBook'da barqaror 60 fps) ✅;
  - Screenshotlar (`900×560`): `docs/qa/AG-1-real.png`, `docs/qa/AG-1-he-slide.png`, `docs/qa/AG-1-schema-explode.png`, `docs/qa/AG-1-anim-convergence.png`.

---

## Manbalar bo'yicha eslatma

- Qavatlar yo'nalishi Yushkantseva atlasi (62-bet, 131–132-rasmlar) va To'xtayev (400–401-betlar, 11.7–11.8-rasmlar) dagi klassik o'quv orientatsiyasida qurildi: yuqorida (`+Y`) 1-qavat pigment epiteliy (`r01-rpe`), pastda (`-Y`) 10-qavat ichki chegaralovchi membrana (`r10-ilm`), chapda pastdan yuqoriga yo'nalgan yorug'lik strelkasi. Bu `CL-1a` virtual H&E preparatida kesimni atlas 131-rasm bilan yonma-yon 1:1 solishtirish imkonini beradi.

---

## Ochiq savollar / qolgan ishlar

- Yo'q. Navbatdagi AG vazifasi: `AG-2` (`S2-fovea` + `S3-photoreceptor`).

## Ko'rib chiqish (CL to'ldiradi)

### CL ko'rigi — 2026-12-14 (`3191499`) — ✅ birlashtirildi

- **Doira:** faqat `src/scenes/S2-retina/**`, `docs/qa/AG-1-*`, `docs/handoff/AG-1.md`. Kontrakt, registry va kontentga tegilmagan.
- **Tekshiruv:** joriy master (CX-3 bilan) + AG-1 birlashmasida tsc, build (`S2-retina` alohida 15 kB chunk) va validator (95/95 id, 95 savol) 0 xato;
  sahnani ochishda konsolda 0 xato.
- **Qavatlar (bounding box, 1 birlik = 1 mkm):** RPE 14 · fotoretseptorlar 56 · OLM 2,2 · ONL 65 · OPL 28 · INL 40 · IPL 42 · GCL 48 · NFL 26 · ILM 2,2 ·
  Brux 2,6 → jami 325 mkm. Qavatlar orasida bo'shliq yoki ustma-ust tushish yo'q, tartib To'xtayev 10 qavat tasnifiga va atlas 131-rasmga mos.
  "Babuxin membranasi" (ILM) atamasi To'xtayev matnida bor (733-qator). Yorug'lik strelkasi ILM → fotoretseptor yo'nalishida (atlas 132-rasm) ✓.
- **H&E preparat:** RPE pigmenti, pushti fotoretseptor qavati, zich binafsha ONL/INL, och IPL/OPL, GCL va tomirlardagi eritrotsitlar atlas 131-rasm
  bilan bir xil o'qiladi. Parafoveal proporsiya sababli GCL atlasdagi (periferik) bir qatordan qalinroq — bu to'g'ri tanlov.
- **Screenshotlar:** `docs/qa/CL-review-AG1-he.png`, `docs/qa/CL-review-AG1-real.png`.
- **Kichik eslatmalar (bloklamaydi, AG-2 da):** animatsiya nomlari uzun — H&E + kesish rejimida pastki panel ikki qatorga o'tadi; sahna nomi breadcrumb'da
  qirqiladi ("…va neyron"). Qisqaroq nomlar tavsiya: "Vertikal yo'l", "Konvergensiya", sahna: "To'r parda: 10 qavat".
