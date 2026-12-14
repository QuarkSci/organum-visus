# AG-2 — S2-fovea (sariq dog' va ko'r dog') + S2-retina nomlarini qisqartirish (agent: AG, branch: `ag/AG-2`, sana: 2026-12-14)

## Nima qilindi

1. **`src/scenes/S2-fovea/` — "Sariq dog' va ko'r dog'" 3D sahnasi (`1 birlik = 10 mkm`):**
   - **Yagona uzluksiz orqa qutb kesmasi (`layout.ts`, `geo.ts`, `tube.ts`, `index.ts`):** fovea markazi `x = 0`, ko'ruv nervi diski `3,5 mm` nazal tomonda (`x = 350`), oldingi kesim yuzasi (`z = 0`) ikkala markazdan o'tuvchi meridional kesim sifatida qurildi (To'xtayev 410–411-betlar, 11.11–11.12-rasmlar va Yushkantseva atlasi 61–62-betlar asosida).
   - **Sariq dog' va markaziy chuqurcha (`macula`, `fovea`):** `Ø ≈ 1,5 mm` fovea chuqurchasi, parafoveal valda ichki qavatlar (`r06-inl`, `r07-ipl`, `r08-gcl`, `r09-nfl`) chetga surilgan; `350 mkm` tayoqchasiz foveolada faqat uzun va ingichka kolbachalar (`cone`, `InstancedMesh`), atrofida tayoqchalar (`rod`) hamda INL/GCL yadrolari (`bipolar`, `ganglion`); qon tomirlari (`retinal-vessels`) `Ø ≈ 580 mkm` tomirsiz zona (FAZ) halqasida to'xtaydi (AG-0 `dimensions.md` 6–7-bo'limlar).
   - **Ko'r dog' (`discus-n-optici`, `lamina-cribrosa`, `n-opticus`):** disk chegarasida barcha fotoretseptor va donador qavatlar tugaydi; `r09-nfl` tolalari dastalar holida diskka burilib, teshikli `lamina-cribrosa` (qalinligi `400 mkm`) orqali ko'ruv nerviga o'tadi; fiziologik ekskavatsiyadan markaziy retinal arteriya va vena chiqib arkadalarga tarmoqlanadi.
   - **Interaktivlik va animatsiya:** barcha 22 ta tuzilma `userData.sid` bilan bosiladi va `ctx.material(sid)` orqali `Real / H&E / Sxema` rejimlarida hamda virtual H&E preparatda (`Kesish`, yopiq geometriya) to'g'ri ishlaydi; `explode` (qavatlarga ajratish), `zoomTo` (`S3-photoreceptor`, `S2-retina`, `S1-uvea`) va 4 qadamli `"Yorug'lik foveada va ko'r dog'da"` (`fovea-light`) animatsiyasi qo'shildi.
   - **Geometriya byudjeti:** `122 416` uchburchak (`≤ 150k`).
2. **`src/scenes/S2-retina/` — AG-1 ko'rigi eslatmasi bo'yicha nomlarni qisqartirish:**
   - Sahna nomi: `"To'r parda: 10 qavat"` (`src/scenes/S2-retina/index.ts`).
   - Animatsiya nomlari: `"Vertikal yo'l"` va `"Konvergensiya"` (`src/scenes/S2-retina/animations.ts`).
3. **`S3-photoreceptor`:** vazifa taqsimoti bo'yicha CX'ga o'tgani uchun tegilmadi; `src/scenes/index.ts` ga tegilmadi.

## O'zgargan fayllar

- `src/scenes/S2-fovea/layout.ts` — orqa qutb qavatlari qalinligi, fovea, FAZ va ko'r dog' parametrik profili
- `src/scenes/S2-fovea/geo.ts` — yopiq qavat bloklari (`slabGeometry`), `lamina-cribrosa`, `n-opticus` va yuza qoplamalari
- `src/scenes/S2-fovea/tube.ts` — yopiq konussimon naychalar (qon tomirlari va NFL akson dastalari)
- `src/scenes/S2-fovea/index.ts` — `S2-fovea` `SceneModule`, `InstancedMesh` hujayralar va `fovea-light` animatsiyasi
- `src/scenes/S2-retina/index.ts` — sahna nomi `"To'r parda: 10 qavat"` ga qisqartirildi
- `src/scenes/S2-retina/animations.ts` — animatsiya nomlari `"Vertikal yo'l"` va `"Konvergensiya"` ga qisqartirildi
- `docs/qa/AG-2-real.png` — `S2-fovea` Real ko'rinishi (900×560)
- `docs/qa/AG-2-he-slide.png` — `S2-fovea` H&E rejimi + Z-kesim virtual preparat + Inspector (900×560)
- `docs/qa/AG-2-schema-explode.png` — `S2-fovea` Sxema rejimi + qavatlarga ajratish (`explode: 1`) (900×560)
- `docs/qa/AG-2-anim-light.png` — `fovea-light` animatsiyasi (fovea, parafovea va ko'r dog'da yorug'lik nurlari) (900×560)
- `docs/handoff/AG-2.md` — ushbu hisobot

## Tekshiruv

- `npx tsc -p tsconfig.app.json --noEmit` — **0 xato**.
- `npm run build && rm -rf dist` — **0 xato** (`S2-fovea` alohida chunk: `11.45 kB`, gzip `5.21 kB`).
- `node scripts/validate-content.mjs` — **0 xato** (`✅ Kontent valid: 95/95 id, 95 savol`).
- Uchburchaklar soni (dev brauzer tekshiruvi): **`122 416` (`≤ 150 000`)**, **22** ta bosiladigan `sid`, konsol xatolari: `0`.
- Screenshotlar (`OV_URL=http://localhost:3031/`):
  - `docs/qa/AG-2-real.png`
  - `docs/qa/AG-2-he-slide.png`
  - `docs/qa/AG-2-schema-explode.png`
  - `docs/qa/AG-2-anim-light.png`

## Manbalar bo'yicha eslatma

- Fovea va ko'ruv nervi diski morfologiyasi: To'xtayev (2019), 410–411-betlar (11.11–11.12-rasmlar); Yushkantseva atlasi 61–62-betlar.
- Qavat qalinliklari va diametrlar (`fovea` 1,5 mm, tayoqchasiz foveola 350 mkm, FAZ ~580 mkm, disk 1,76×1,92 mm, `lamina-cribrosa` 400 mkm): `docs/research/dimensions.md` (AG-0, 6–7-bo'limlar: Spaide & Curcio 2011, Loduca 2010, Hendrickson 2012, Curcio 1990, Samara 2015, Jonas 1988/2003).

## Ochiq savollar / qolgan ishlar

- Yo'q. `S2-fovea` sahnasi va `S2-retina` nom tuzatishlari tayyor.

## Ko'rib chiqish (CL to'ldiradi)

### CL ko'rigi — 2026-12-14 (`7c8088e`) — ✅ birlashtirildi

- Doira: `S2-fovea/**`, `docs/qa/AG-2-*`, handoff; `S2-retina` da faqat 3 ta nom (AG-1 ko'rigidagi topshiriq) — qabul.
- tsc + build + `validate-content` (95/95) + `validate-micrographs`: 0 xato; konsol toza; renderer `122 344` uchburchak.
- Bbox (1 birlik = 10 mkm): fovea 150, makula 220, disk 179,5 × 2·97,9, lamina 40, xorioideya 25; foveolada 35 kolbacha / 0 tayoqcha
  (eng yaqin tayoqcha 214 mkm); qavatlar foveola markazida ~197 mkm, parafoveada 323 mkm; fovea–disk 3,5 mm (manba 3,4–4,0 mm).
- To'xtayev 410–411: "diametri 2 mm", markazda faqat uzun kolbachalar, ichki qavatlar chetga surilgan, tomirlar ustidan o'tmaydi,
  yorug'lik to'g'ridan-to'g'ri kolbachalarga, ko'r dog'da fotoretseptor yo'q — 5/5 tasdiqlandi, izohlardagi betlar to'g'ri.
- Telefonda (390×844) S2-retina pastki paneli Inspector ustiga chiqmaydi — ochiq muammo yopildi.
- Kichik (keyinroq, to'smaydi): disk sohasida preparatda qavatlar (y −25) va lamina (y −28) orasida ~30 mkm oq chiziq.
- Screenshot: `docs/qa/CL-review-AG-2-he.png`, `docs/qa/CL-review-AG-2-retina-phone.png`.
