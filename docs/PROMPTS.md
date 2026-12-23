# Tayyor promptlar (nusxa olib yuboring)

Tartib: avval terminalda `bash ~/Documents/Loyihalar/organum-visus/setup.sh`, keyin uchala agentni **bir vaqtda** ishga tushiring.
Har bir vazifa uchun yangi chat. Model: har bir vositadagi eng kuchli model, reasoning/thinking **yuqori**.
Himoyalangan manbalar (To'xtayev matni va rasmlari, Yushkantseva atlasi): `~/Documents/Loyihalar/organum-visus-sources/` (git emas).

---

## 1. Claude Code (CL): CL-0
Papka: `~/Documents/Loyihalar/organum-visus`
```
Organum Visus loyihasi (~/Documents/Loyihalar/organum-visus). CLAUDE.md, AI.md (0–5 va 8-bo'limlar), src/contract.ts,
content/registry.json va docs/SOURCES.md ni o'qi. Sen — CL: supervisor va integrator.

Bugungi vazifang: CL-0, ya'ni skelet + engine (AI.md 5-bo'lim).
- ../neuro-atlas dan faqat keraklisini ko'chir: bog'liqliklar, vite/tsconfig, Liquid Glass CSS, shadcn bazasi.
  AI panel, pipeline va jarrohlik kodini olma.
- src/contract.ts ni o'zgartirma, aynan uni amalga oshir (SceneCtx, SceneModule, material(sid), Micrograph).
- Dev port 3030. H&E rangi uchun etalon: ../organum-visus-sources/atlas-yushkantseva/atlas-p59..62.jpg (repoga ko'chirma).
- src/scenes/_example — CX va AG nusxa oladigan namunaviy sahna (3 qavatli blok, userData.sid, explode, bitta animatsiya).

Avval 10 qatorlik reja ko'rsat va mening tasdig'imni kut. Oxirida: tsc + build, 2 screenshot,
AI.md 8-bo'lim taxtasini yangila, master'ga commit va push. cx/* va ag/* branchlariga tegma. Javoblar o'zbekcha.
```

## 2. Codex (CX): CX-1
Papka: `~/Documents/Loyihalar/organum-visus-cx` (branch `cx/CX-1` tayyor)
```
Organum Visus loyihasi. Ish papkang: ~/Documents/Loyihalar/organum-visus-cx (git worktree, branch cx/CX-1).
AGENTS.md, AI.md (1–4 va 6-bo'limlar), docs/SOURCES.md, src/contract.ts, content/registry.json ni o'qi.
Sen — CX. Vazifang: CX-1, ya'ni kontent bazasi + validator (AI.md 6-bo'lim).

Manbalar repodan tashqarida, faqat o'qish uchun (repoga ko'chirma):
  ../organum-visus-sources/toxtayev/toxtayev_eye.txt   (=== BET N === belgilari, 382–416)
  ../organum-visus-sources/atlas-yushkantseva/atlas-p59-62.txt va atlas-p59..62.jpg

1) Avval scripts/validate-content.mjs ni yoz (bog'liqliksiz Node; manba yo'li: OV_SOURCES yoki ../organum-visus-sources).
   U sxemani, registry id'larini, 95/95 qamrovni va har To'xtayev quote'i o'sha betda borligini tekshirsin;
   content/micrographs.json bo'lsa uni ham tekshirsin (AI.md 6-bo'lim).
2) toxtayev_eye.txt ni bet-bet o'qi. Har bir To'xtayev faktiga page + o'sha betdan aynan 4–12 so'zli quote qo'y.
   Faktning o'zini o'zbekcha, qisqa va o'z so'zing bilan yoz (kitobni qayta yozma).
3) Atlasdan: { book: 'yushkantseva', page, fig } — ayniqsa stain.look_uz uchun (preparatda qanday ko'rinadi).
4) Ross 8e Ch 24 / Junqueira 16e Ch 23: tier 'extra', faqat chapter. Bet raqamini HECH QACHON to'qima;
   ishonching komil bo'lmagan faktni yozma.
5) Sahna bo'yicha fayllar: content/eye/<scene>.json. Har fayldan keyin validatorni ishga tushir. docs/SOURCES.md dagi
   7 ta farqni diff[] ga kirit. Keyin content/quiz.json (≥ 60 savol, ≥ 10 ta he-slide).

Faqat ruxsat etilgan fayllarga tegin, master'ga yozma. Tugagach: validator 0 xato, docs/handoff/CX-1.md
(ikkilangan faktlar ro'yxati bilan), commit (o'zbekcha xabar), git push -u origin cx/CX-1, menga 5 qatorlik xulosa.
Javoblar o'zbekcha.
```

## 3. Antigravity (AG): AG-0 (internetdagi barcha kesimlar)
Papka: `~/Documents/Loyihalar/organum-visus-ag` (branch `ag/AG-0` tayyor)
```
Organum Visus loyihasi. Ish papkang: ~/Documents/Loyihalar/organum-visus-ag (git worktree, branch ag/AG-0).
GEMINI.md, AGENTS.md, AI.md (1–4 va 7-bo'limlar) va src/contract.ts (Micrograph turi) ni o'qi.
Sen — AG. Vazifang: AG-0 (AI.md 7-bo'lim): internetda topiladigan BARCHA ko'z gistologiyasi kesimlarini to'plash.

1) Qo'lda emas, skript bilan to'pla (scripts/harvest/): Wikimedia Commons API (kategoriyalar + qidiruv, litsenziya
   extmetadata'dan), Openverse API (Berkshire Community College Bioscience Image Library ham), Europe PMC / PMC Open
   Access maqola rasmlari (CC BY), ochiq darsliklar (OpenStax). Brauzer agentidan esa universitet atlaslari va
   virtual preparatlar uchun foydalan (Duke, Michigan, Leeds, Blue Histology, Histology Guide, PEIR, WebPath,
   Webvision, Moran CORE va boshqalar) — ko'zga oid har bir sahifa yoki preparat alohida yozuv bo'lsin.
2) Ochiq litsenziya (CC0/PD/CC BY/BY-SA/BY-NC) → kind 'embed': public/micro/ ga yukla (≤1600 px, ≤350 KB).
   ND, copyright yoki noaniq bo'lsa → kind 'link' (faqat havola va o'zbekcha tavsif). Litsenziya sahifasini tekshir.
3) content/micrographs.json (Micrograph[]), ATTRIBUTION.md, docs/research/micro-coverage.md (har sid bo'yicha
   embed/link soni, bo'sh qolganlar). Minimal maqsad: ≥ 60 embed, ≥ 40 link, har L1 sid ≥ 1;
   to'r parda, shox parda, limb, gavhar ekvatori va fovea uchun ≥ 3 embed.
4) docs/research/dimensions.md: 3D proporsiyalar uchun raqamlar, har biri PubMed/Crossref'da tekshirilgan DOI/PMID bilan.
Vizual etalon: ../organum-visus-sources/atlas-yushkantseva/atlas-p59..62.jpg (repoga ko'chirma).

Faqat ruxsat etilgan fayllarga tegin, master'ga yozma. Dushanba soat 12:00 gacha tugat. Tugagach
docs/handoff/AG-0.md ("ND tufayli link'ga o'tkazilganlar" va "bo'sh qolgan sid'lar" bilan), commit (o'zbekcha xabar),
git push -u origin ag/AG-0, menga 5 qatorlik xulosa. Javoblar o'zbekcha.
```

---

## Keyingi vazifalar (CX va AG uchun shablon)
`<ID>` va portni almashtiring (CX → `cx/`, 3032; AG → `ag/`, 3031):
```
Organum Visus. AI.md ni qaytadan o'qi (8-bo'lim taxtasi va o'z bo'liming). Navbatdagi vazifang: <ID>.
git fetch origin && git switch -c <cx|ag>/<ID> origin/master && npm i
Kontrakt: src/contract.ts. Namunaviy sahna: src/scenes/_example. Dev: npm run dev -- --port <3032|3031> --strictPort.
Proporsiyalar: docs/research/dimensions.md. Gistologiya: content/eye/*.json. Vizual etalon: content/micrographs.json
(embed rasmlar public/micro/), ../organum-visus-sources/toxtayev/figs va atlas-yushkantseva (repoga ko'chirma).
Tugagach: tsc + build + validator, 2–4 screenshot docs/qa/<ID>-*.png ga, handoff, push, 5 qatorlik xulosa.
```

## Claude Code: tekshirish va birlashtirish
```
Organum Visus. AI.md 4-bo'lim bo'yicha <ID> ni tekshir (branch origin/<cx|ag>/<ID>): qamrov (faqat ruxsat etilgan fayllar,
../organum-visus-sources dan hech narsa repoga tushmagan), kod, tsc + build + validator, o'zingning 2–4 screenshoting,
kontentda To'xtayevdan 5 ta va xalqarodan 3 ta tasodifiy fakt; micrographs bo'lsa 5 ta embed'ning litsenziya sahifasini och.
Xulosani ayt; men "ha" desam master'ga --no-ff bilan birlashtir, push qil va taxtani yangila. "Yo'q" desam
tuzatishlarni docs/handoff/<ID>.md "Ko'rib chiqish" bo'limiga yoz.
```

## Claude Code: keyingi o'z vazifasi
```
Organum Visus. CLAUDE.md ning sessiya boshi ro'yxatini bajar, so'ng AI.md taxtasidagi navbatdagi CL vazifasi (<CL-n>)
bo'yicha 10 qatorlik reja ko'rsat. Men tasdiqlagach bajar.
```

## Tuzatish (CX yoki AG)
```
Organum Visus. docs/handoff/<ID>.md "Ko'rib chiqish" bo'limidagi tuzatishlarni o'sha branchda (<cx|ag>/<ID>) bajar,
qayta tekshir, push qil va qisqa xulosa ber.
```

---

## Davom ettirish — yangi chatlar (holat: 2026-12-15)
Holat: **barcha majburiy vazifalar ✅** (CL-0…CL-3, CX-1…CX-5, AG-0…AG-3), master 100%, sayt jonli:
https://quarksci.github.io/organum-visus/ . Muddat: 2026-12-15 kechqurun. Ixtiyoriy kichik vazifalar: **CX-6** (README va demo
raqamlarini tekshirish) va **AG-4** (jonli saytda yakuniy smoke-test) — ikkalasi faqat hisobot, kodga tegilmaydi.
Hech biri foydalanuvchi promptni yubormaguncha boshlanmaydi.

### CL (Claude Code, papka: ~/Documents/Loyihalar/organum-visus)
```
Organum Visus. CLAUDE.md ning sessiya boshi ro'yxatini bajar (git status, fetch, cx/* va ag/* branchlar, docs/handoff, dev server).
AI.md (0–5 va 8-bo'lim: taxta va jurnalning oxirgi qatorlari) va docs/PROMPTS.md "Davom ettirish (2026-12-15)" ni o'qi. Sen — CL.
Holat: master 100%. Tayyor: 9/9 sahna, H&E preparat, galereya, viktorina, manbalar farqi, demo, fakt auditi (docs/qa/AUDIT.md),
QA (docs/qa/REPORT.md: CL-3 + AG-3, telefon/iPad), README. Sayt jonli: https://quarksci.github.io/organum-visus/
(.github/workflows/pages.yml, master'ga push qilinganda avtomatik deploy). Muddat: bugun, 2026-12-15 kechqurun.
1) origin/cx/CX-6 yoki origin/ag/AG-4 push qilingan bo'lsa — AI.md 4-bo'lim bo'yicha tekshir (qamrov: faqat docs/qa/** va
   docs/handoff/**; tsc + build + validator; ularning ❌ larini o'zing qayta tekshir), xulosa ber va "ha"ni kut, keyin --no-ff
   bilan birlashtir, push, taxta + jurnal. ❌ CL fayllarida bo'lsa (README, src/engine, src/ui) — reja ko'rsatib o'zing tuzat.
2) Ochiq qolganlar: haqiqiy iPhone/iPad'da tekshirish (foydalanuvchi qiladi); S1-uvea uchun standart kesim o'qi X
   (src/contract.ts ni o'zgartirishni talab qiladi — faqat foydalanuvchi ruxsat bersa).
Ish tartibi: har ishdan oldin 5–10 qatorlik reja va "ha"; har ishdan keyin "master'da X%" va "agentlar ishi bilan Y%".
Javoblar o'zbekcha.
```

### CX (Codex, papka: ~/Documents/Loyihalar/organum-visus-cx)
```
Organum Visus. AI.md ni qaytadan o'qi (2, 4 va 6-bo'lim, 8-bo'lim taxtasi). Sen — CX. CX-1…CX-5 ✅ master'da.
Sayt jonli: https://quarksci.github.io/organum-visus/
1) git fetch origin && git switch -c cx/CX-6 origin/master && npm i
   (worktree'dagi cx/CX-5 eskirgan — unga yozma).
2) CX-6 (ixtiyoriy; faqat hisobot; kodga, content/** ga va README.md ga tegma):
   README.md ("Imkoniyatlar" va "Taqdimot rejasi") va src/ui/DemoTour.tsx izohlaridagi har bir raqam va faktni
   content/eye/*.json, docs/research/dimensions.md va To'xtayev bilan solishtir.
   To'xtayev: ../organum-visus-sources/toxtayev/toxtayev_eye.txt, "=== BET N ===" belgilari bilan.
   Raqamlarga misollar: shox parda 5 qavat va 535 mkm; fovea 1,5 mm; disk 1,76 × 1,92 mm; lamina 400 mkm;
   91 embed / 172 link / 17 WSI; 13 tekstura; zoom 60×; demo ~1 daqiqa.
   Jadval ustunlari: matndagi qiymat | kontent (fayl / id) | To'xtayev beti yoki dimensions.md manbasi | ✅/❌.
   Ross va Junqueira uchun bet raqami yozilmaydi.
3) Natija: docs/qa/CX-6.md (jadval) va docs/handoff/CX-6.md (shablon: AI.md 4-bo'lim).
   ❌ topilsa, to'g'ri qiymat va manbasini yoz, lekin o'zing tuzatma — README va demo CL fayllari.
4) npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs.
   Keyin commit (o'zbekcha, batafsil), git push -u origin cx/CX-6 va foydalanuvchiga 5 qatorlik xulosa.
   Ish 1 soatdan oshmasin (muddat bugun kechqurun). Javoblar o'zbekcha.
```

### AG (Antigravity, papka: ~/Documents/Loyihalar/organum-visus-ag)
```
Organum Visus. AI.md ni qaytadan o'qi (2, 4 va 7-bo'lim, 8-bo'lim taxtasi). Sen — AG. AG-0…AG-3 ✅ master'da.
docs/handoff/AG-3.md dagi "Ko'rib chiqish" ni o'qi: DOM'da overflow yo'qligi 3D model kadrga sig'ganini anglatmaydi —
modelni ko'zda tekshir.
1) git fetch origin && git switch -c ag/AG-4 origin/master && npm i
2) AG-4 (ixtiyoriy; faqat hisobot; kodga tegma): JONLI saytda yakuniy smoke-test, haqiqiy GPU bilan.
   Sayt: https://quarksci.github.io/organum-visus/ (production build: __ov yo'q, hammasi UI orqali).
   O'lchamlar: desktop 1440×900; iPad 820×1180 va 1180×820; telefon 390×844 (sensorli emulyatsiya bilan).
   Har o'lchamda tekshir:
   - 9 sahna "Sahnalar" menyusidan ochiladi, model kadrga to'liq sig'adi;
     telefonda ⟳ ("Ko'rinishni tiklash") ham modelni to'liq ko'rsatadi;
   - Real, H&E va Sxema rejimlari; Kesish va virtual preparat;
   - bitta tuzilmani bosish: Inspector va "Haqiqiy kesimlar" rasmlari yuklanadi (img.naturalWidth > 0);
   - Viktorina: 3 ta savol, kamida bittasi "tartiblash";
   - Demo boshidan oxirigacha;
   - konsol xatolari; FPS (S2-fovea, H&E + kesim).
3) Natija:
   - docs/qa/AG-4.md: jadval (o'lcham × tekshiruv → ✅/❌ va screenshot nomi);
   - 1–2 kontakt rasm docs/qa/AG-4-*.jpg (JPEG, ≤ 300 KB);
   - docs/handoff/AG-4.md.
   Xato topilsa: qaysi o'lcham va qadam, kutilgan va ko'ringan natija, screenshot. O'zing tuzatma.
4) Commit (o'zbekcha, batafsil), git push -u origin ag/AG-4 va foydalanuvchiga 5 qatorlik xulosa.
   Ish 1 soatdan oshmasin (muddat bugun kechqurun). Javoblar o'zbekcha.
```

## v2 — professional ko'rinish va hujayra darajasi (holat: 2026-12-21)
Reja va sifat mezoni: **AI.md 10-bo'lim**. CL-5 ✅ (kontrakt, registry 112 id, `S1-wall`). Hozir parallel: **AG-5** va **CX-7 (A qism)**.
Har vazifa — yangi chat. Keyingi vazifalar (CX-8, CX-9, CX-10, AG-6, AG-7) uchun pastdagi umumiy shablonni `<ID>` bilan yuboring.

### CL (Claude Code, papka: ~/Documents/Loyihalar/organum-visus) — yangi chat
```
Organum Visus v2. CLAUDE.md ning sessiya boshi ro'yxatini bajar (git status, fetch, cx/* va ag/* branchlar, docs/handoff, dev server).
AI.md ni o'qi: 0–4-bo'lim qisqa, 10-bo'lim to'liq (v2 reja, 10.1 sifat mezoni, 10.3 taxta) va 8-bo'lim jurnalining oxirgi qatorlari. Sen — CL.
Holat: v1 100% (sayt jonli: https://quarksci.github.io/organum-visus/). v2: CL-5 ✅ (b9ae7a2: kontrakt — S1-wall, cells/onCells,
layers, CellModel; registry 112 id, 17 pending). Navbatda: AG-5 (vizual poydevor) va CX-7 (kontent + hujayra modellari) parallel.
Roling v2 da: faqat kontrakt, tekshiruv va birlashtirish — sahna/vizual kodni o'zing yozma (foydalanuvchi tokenlarini tejash).
1) Yangi branch push qilingan bo'lsa (origin/ag/AG-5, origin/cx/CX-7, …) — AI.md 4-bo'lim + 10.1 mezon bo'yicha tekshir:
   qamrov (vazifaning "Tegadigan fayllar"i), tsc + build + validator, o'z screenshotlaring (Real, H&E + kesim, Hujayralar,
   hujayra ko'ruvchi, telefon), kontentda To'xtayevdan 5 va xalqarodan 3 tasodifiy fakt. Qisqa xulosa, "ha"ni kut, --no-ff merge,
   push, 10.3 taxta + 8-bo'lim jurnali. Kamchilik bo'lsa — handoff "Ko'rib chiqish"ga aniq ro'yxat, agent tuzatadi.
2) Keyingi vazifa promptini (docs/PROMPTS.md "v2" umumiy shablon) to'ldirib, shu chatga tayyor holda ber.
Ish tartibi: har ishdan oldin 5–10 qatorlik reja va "ha"; har ishdan keyin "v2: master'da X%, agentlar ishi bilan Y%".
Javoblar o'zbekcha, qisqa.
```

### AG (Antigravity, papka: ~/Documents/Loyihalar/organum-visus-ag) — AG-5
```
Organum Visus v2. AI.md ni o'qi: 2, 4-bo'lim va 10-bo'lim to'liq (10.1 sifat mezoni). Sen — AG. Vazifang: AG-5 (vizual poydevor).
1) git fetch origin && git switch -c ag/AG-5 origin/master && npm i
2) src/contract.ts ni o'qi (CellModel, CellCtx, SceneCtx.cells/onCells, SceneModule.layers) — kontraktga tegma.
3) AG-5 ni AI.md 10.2 bo'yicha bajar: engine yorug'lik/materiallari (RoomEnvironment, ACES, AO), src/engine/organic.ts (CX shundan
   foydalanadi — API ni fayl boshida izoh bilan hujjatla), "Hujayralar" tugmasi, src/ui/CellViewer.tsx + src/cells/index.ts,
   qavat qavslari (SceneModule.layers), src/scenes/_example ni v2 namunasiga aylantir (+ src/cells/_example.ts).
   Maqsad — professional atlas darajasi: tekis plita yo'q, yumshoq yorug'lik, chuqurlik, aniq chegaralar.
4) Regressiya: 9 sahna Real/H&E/Sxema + kesim + preparat ishlaydi, konsol 0, FPS (S2-fovea H&E + kesim) ≥ 50.
5) Screenshotlar docs/qa/AG-5-*.jpg (≤ 300 KB), docs/handoff/AG-5.md (AI.md 4-bo'lim shabloni; organic.ts API qisqa qo'llanmasi bilan).
6) npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs
   Commit (o'zbekcha, batafsil), git push -u origin ag/AG-5, foydalanuvchiga 5 qatorlik xulosa. Javoblar o'zbekcha.
```

### CX (Codex, papka: ~/Documents/Loyihalar/organum-visus-cx) — CX-7
```
Organum Visus v2. AI.md ni o'qi: 2, 4-bo'lim va 10-bo'lim to'liq. Sen — CX. Vazifang: CX-7 (v2 kontenti va hujayra modellari).
1) git fetch origin && git switch -c cx/CX-7 origin/master && npm i
2) A qism (darhol): content/registry.json dagi 17 ta "pending": "CX-7" id uchun kontent (wall.json, uvea.json, cornea.json),
   To'xtayev: ../organum-visus-sources/toxtayev/toxtayev_eye.txt ("=== BET N ==="), ayniqsa 387, 389, 395–399-betlar.
   To'xtayevda yo'q fakt → tier 'extra', Ross 8e Ch 24, bet raqamisiz. Registry'da faqat "pending" ni olib tashlash va "tox"
   betlarini to'g'rilash mumkin. quiz.json: yangi L1–L2 id'larga savollar, sklera va kiprikli mushak uchun order-layers.
   docs/research/dimensions.md ga yangi qavat/hujayra o'lchamlari (manbali). Validator: 112/112 id, 0 pending.
   A qismni alohida commit qilib push qil (CL tekshirishi mumkin).
3) B qism (AG-5 master'ga tushgach: git merge origin/master): src/cells/<sid>.ts — AI.md 10.2 CX-7 ro'yxatidagi 14 ta hujayra
   modeli (CellModel, src/cells/_example.ts va src/engine/organic.ts dan foydalan). Shakl va proporsiya darslikdagidek,
   qismlar nomlari 3 tilda. Har model uchun hujayra ko'ruvchida screenshot (kontakt varaq docs/qa/CX-7-cells.jpg).
4) docs/handoff/CX-7.md; tsc + build + validator; commit (o'zbekcha, batafsil), git push -u origin cx/CX-7,
   foydalanuvchiga 5 qatorlik xulosa. Javoblar o'zbekcha.
```

### AG (Antigravity, papka: ~/Documents/Loyihalar/organum-visus-ag) — AG-8 (AG-6 master'ga tushgach)
```
Organum Visus v2. AI.md ni o'qi: 2, 4-bo'lim va 10-bo'lim to'liq. Sen — AG. Vazifang: AG-8 ("Rangli" rejimi, AI.md 10.2).
AG-6 master'da ✅ ekanini 10.3 taxtadan tekshir, bo'lmasa to'xta.
1) git fetch origin && git switch -c ag/AG-8 origin/master && npm i
2) BIRINCHI commit — docs/handoff/AG-6-review.md, 2-ko'rik: AO nuqtali to'ri (src/engine/ao.ts; DPR 1 va 2 da yaqin zoomda silliq bo'lsin)
   va S2-retina H&E kesimida ichi bo'sh yadrolar (yopiq ko'rinsin, ≤ 300k uchburchak). Screenshot: docs/qa/AG-8-fix-*.jpg.
3) src/engine/palette.ts dagi TODO(AG-8): 'atlas' rejimi uchun to'qima turlari bo'yicha rangli atlas palitrasi. Yonma-yon qavatlar aniq
   ajralsin; Real, H&E, Sxema ranglari o'zgarmasin. materials.ts / Engine.applyMode: ranglar oqarib ketmasin. CellViewer 'atlas' ga ergashsin.
   Kontrakt, Header va boshqa sahnalarga tegma. Kitob rasmlarini repoga ko'chirma — faqat rang etaloni sifatida qara.
4) Hamma sahna × 4 rejim: konsol 0, FPS ≥ 50. Screenshotlar docs/qa/AG-8-*.jpg (≤ 300 KB; Real va Rangli yonma-yon: shox parda, to'r parda,
   uvea, hujayra ko'ruvchi, 390×844).
5) docs/handoff/AG-8.md; npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs
   Commit (o'zbekcha, batafsil), git push -u origin ag/AG-8, foydalanuvchiga 5 qatorlik xulosa. Javoblar o'zbekcha.
```

### Taqsimot (2026-12-22, Codex qaytgach)
CX-9b va CX-10a bir vaqtda ketadi, fayllari alohida. CX-10b CX-9b dan keyin, YANGI Codex chatida. Hammasi `cl/CX-9a` dan boshlanadi
(unda `S1-wall`, yangi taxta va promptlar bor; AG va CL bitta repo, Codex uni lokal papkadan oladi).

### CX (Codex, papka: ~/Documents/Loyihalar/organum-visus-cx/CX-7-work, YANGI chat) — CX-9b
```
Organum Visus v2. AI.md ni o'qi: 2, 4-bo'lim va 10-bo'lim to'liq (10.1 sifat mezoni — tekshiruv shu bo'yicha). Sen — CX.
Vazifang: CX-9b: S1-uvea ni qaytadan qurish (tomirli parda old qismi). Internet yo'q, hammasi lokal.
1) git status. Commit qilinmagan CX-8 ishi bo'lsa: git stash push -u -m "CX-8 eski ish, master'ga kirgan"
   git fetch /Users/apple/Documents/Loyihalar/organum-visus cl/CX-9a && git switch -c cx/CX-9b FETCH_HEAD
2) Tegadigan fayllar: src/scenes/S1-uvea/**, docs/qa/CX-9b*, docs/handoff/CX-9b.md. Boshqasiga tegma, kerak bo'lsa handoff'da so'ra.
3) Hozirgi halqa va "uchib yurgan" bloklar o'rniga BITTA yaxlit meridional bo'lak (20–30° sektor), old tomondan orqaga:
   a) rangdor parda: 5 qavat, sfinkter (qorachiq chetida) va dilatator (orqa yuzada), ildizi kiprikli tanaga ulanadi;
   b) kiprikli tana: kesimda uchburchak; mushak 3 yo'nalishda (meridional tashqarida, radial o'rtada, sirkulyar ichkarida),
      kesimda tolalar yo'nalishi ko'rinsin; o'simtalar markazida kapillyar, ustida ikki qavat epiteliy (tashqisi pigmentli);
   c) yassi qism → ora serrata → xorioideya boshlanishi (zoomTo → S1-wall);
   d) atrofi: tashqarida sklera va limb, ichkarida Sinn tolalari va gavhar cheti.
   Qorachiq torayish/kengayish animatsiyalari saqlansin: to'xtaganda geometriya va kamera boshlang'ich holatga qaytsin.
4) Namuna kod: src/scenes/S1-wall (umumiy qavat sirtlari — layout.ts, yopiq geometriya — geometry.ts, tomir — vessels.ts) va
   src/scenes/S1-cornea. Nusxa ko'chirma, kerakli funksiyani import qil. Shart:
   - 1 birlik = 10 mkm (yoki bitta boshqa masshtab, butun sahnada bir xil), qo'shni qavatlar bitta umumiy sirtdan, ustma-ust kirmasin;
   - har mesh yopiq hajm, uchburchak yo'nalishi tashqariga; bezak bo'rtma: userData.noCap = true;
   - tomir ichidagi qon: userData.stain = 'retinal-vessels', nomi sid bo'yicha qoladi;
   - hujayralar oynasi 0-kesimga tushsin, tana + yadro yopiq, tegib tursin (Poisson, jitter ±15%), preparatda oq bo'shliq qolmasin;
   - layers hamma asosiy qavatga; kesim bilan ≤ 300k uchburchak (engine kesilgan meshni stencil uchun yana 2 marta sanaydi: kesimsiz ~150k ol).
5) O'lchamlar: docs/research/dimensions.md + To'xtayev 395–399-betlar; yangi o'lcham manbasi bilan. Manbada yo'q narsani "sxematik" deb yoz.
6) docs/handoff/CX-9b.md (nima qilindi, fayllar, tekshiruv, manbalar, soddalashtirishlar);
   npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs
   Har bosqichdan (a, b, c+d) keyin lokal commit, limit tugasa ish yo'qolmasin. Push kerak emas, oxirgi hash'ni foydalanuvchiga ber.
   Brauzer ochilmasa "vizual tekshiruvni CL qiladi" deb yoz, tekshirilmagan narsani tekshirildi dema. Javoblar o'zbekcha.
```

### AG (Antigravity, papka: ~/Documents/Loyihalar/organum-visus-ag, YANGI chat) — CX-10a
```
Organum Visus v2. AI.md ni o'qi: 2, 4-bo'lim va 10-bo'lim to'liq (10.1 sifat mezoni — tekshiruv shu bo'yicha). Sen — AG.
Vazifang: CX-10a: ko'z olmasi (S0-bulbus) va qovoq (S1-adnexa) realizmi. Gavharni Codex qiladi, S1-lens ga tegma.
1) git status toza bo'lsin; git switch -c ag/CX-10a cl/CX-9a && npm i   (cl/CX-9a shu repodagi lokal branch)
2) Tegadigan fayllar: src/scenes/S0-bulbus/**, src/scenes/S1-adnexa/**, docs/qa/CX-10a*, docs/handoff/CX-10a.md.
   Engine, kontrakt, registry, content va boshqa sahnalarga tegma, kerak bo'lsa handoff'da so'ra.
3) S0-bulbus (alohida commit): silliq profil, sklera teksturasi, episkleral tomirlar, ko'ruv nervi qobiqlari bilan, mushak paylarining kalta
   bo'laklari. zoomTo dagi sclera / choroidea / tunica-vasculosa → 'S1-wall' qatori tayyor, o'zgartirma.
   Eski xato: processus-ciliares va corpus-ciliare bir-biriga kirgan, preparatda bosilgan nom rasmga mos kelmaydi. Shakllarni ajrat.
4) S1-adnexa (alohida commit): haqiqiy qovoq profili, teri, ko'z doiraviy mushagi, tog'ay plastinka (tarzal), Meybomiy bezi atsinuslari va
   umumiy chiqaruv yo'li, kipriklar follikulalari bilan, konyunktiva; ko'z yoshi bezi atsinuslari. Hujayralar oynasi va layers.
5) Namuna: src/scenes/S1-wall va S1-cornea. Qo'shni qavatlar bitta umumiy sirtdan, har mesh yopiq hajm, bezak bo'rtma noCap,
   tomir ichidagi qon userData.stain = 'retinal-vessels', hujayralar Poisson + jitter ±15%, tekis plita yo'q.
6) O'lchamlar: docs/research/dimensions.md + To'xtayev (../organum-visus-sources/toxtayev/toxtayev_eye.txt); yangi o'lcham manbasi bilan.
   Kitob rasmlarini repoga ko'chirma.
7) Brauzerda tekshir: 4 rejim; H&E + kesim Z va X, slayder chetdan chetgacha, oq bo'shliq yo'q; Hujayralar kesimdan OLDIN va KEYIN;
   preparatda kamida 20 nuqta bosib nomini solishtir; ajratish; 390×844; konsol 0; ≥ 50 fps; kesim bilan ≤ 300k uchburchak.
   Screenshotlar docs/qa/CX-10a-*.jpg (≤ 300 KB, har sahnaga Real, Rangli, H&E + kesim, Hujayralar).
8) docs/handoff/CX-10a.md; npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs
   Commit (o'zbekcha, batafsil), git push -u origin ag/CX-10a, foydalanuvchiga 5 qatorlik xulosa. Javoblar o'zbekcha.
```

### CX (Codex, o'sha papka, YANGI chat) — CX-10b (CX-9b commit bo'lgach)
```
Organum Visus v2. AI.md ni o'qi: 2, 4-bo'lim va 10-bo'lim to'liq (10.1 sifat mezoni). Sen — CX.
Vazifang: CX-10b: gavhar (S1-lens) realizmi. Internet yo'q, hammasi lokal.
1) git status toza bo'lsin; git switch -c cx/CX-10b cx/CX-9b   (gavhar cheti, Sinn tolalari va kiprikli tana S1-uvea bilan bir xil o'lchamda bo'lsin)
2) Tegadigan fayllar: src/scenes/S1-lens/**, src/cells/lens-*.ts, docs/qa/CX-10b*, docs/handoff/CX-10b.md.
3) Gavhar: kapsula (oldda qalinroq), kubsimon epiteliy FAQAT oldingi yuzada, ekvatorda yadro kamoni (cho'zilayotgan, yadrosi ichkariga
   siljiyotgan hujayralar), po'stloq tolalari olti burchakli kesimda qator-qator, markazda yadrosiz zich yadro qismi, Sinn tolalari kapsulaga birikadi.
   src/cells/lens-fibers.ts da olti burchakli kesim ko'rinsin. Akkomodatsiya va boshqa mavjud animatsiyalar saqlansin.
4) Eski xato: m-ciliaris va corpus-ciliare bir-biriga kirgan, preparatda bosilgan nom rasmga mos kelmaydi. Ajrat yoki to'liq ichma-ich qil.
5) CX-9b promptining 4-bandidagi texnik shartlar bu yerda ham amal qiladi (docs/PROMPTS.md). O'lchamlar manbali (dimensions.md + To'xtayev).
6) docs/handoff/CX-10b.md; npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs
   Lokal commit, push kerak emas, hash'ni foydalanuvchiga ber. Tekshirilmagan narsani tekshirildi dema. Javoblar o'zbekcha.
```

### AG (Antigravity) — CX-10a-2
```
Organum Visus v2. AI.md 2, 4 va 10-bo'limni o'qi. Sen — AG. Vazifa: CX-10a-2, faqat S0-bulbus to'r parda tomirlari.
1) git fetch origin && git switch -c ag/CX-10a-2 origin/master
2) Fayl: src/scenes/S0-bulbus/details.ts (buildOpticNerveAndVessels, arcadeSpecs). Boshqasiga tegma.
3) Xato: hamma tomir diskdan bitta dasta bo'lib pastga tushib, keyin yuqoriga buriladi. Kerak: disk markazidan
   darrov tarqalsin; temporal arkadalar sariq dog'ni aylanib o'tsin (fovea ustidan tomir o'tmasin), nazal tomirlar
   qarama-qarshi tomonga ketsin. Sfera bo'ylab silliq yo'l, z <= 0, uchiga qarab ingichkalashsin.
4) closedTube uchburchak tartibini o'zgartirma (CL tuzatgan).
5) Yaqin plan screenshotlar docs/qa/CX-10a-2-*.jpg, docs/handoff/CX-10a-2.md, prettier + tsc + build + validator,
   commit va push. Javoblar o'zbekcha.
```

### AG (Antigravity, YANGI chat) — AG-7 yakuniy QA
```
Organum Visus v2. AI.md ni o'qi: 2, 4-bo'lim va 10-bo'lim to'liq (10.1 mezonlari). Sen — AG.
Vazifa: AG-7, yakuniy tekshiruv. Faqat hisobot: src/, content/, engine'ga TEGMA, topilgan xatoni tuzatma, yoz.
1) git fetch origin && git switch -c ag/AG-7 origin/master && npm i
2) Jonli sayt: https://quarksci.github.io/organum-visus/ (origin/master bilan bir xil versiya). Ochilmasa: npm run build && npx vite preview.
3) 10 sahna: S0-bulbus, S0-development, S1-cornea, S1-wall, S1-uvea, S1-lens, S1-adnexa, S2-retina, S2-fovea, S3-photoreceptor.
   Har birida: Real, Rangli, H&E + kesim (X, Y, Z), Sxema, "Hujayralar" yoqilgan/o'chiq, hujayra ko'ruvchi, hamma animatsiya
   (to'xtagach geometriya va kamera joyiga qaytadimi), qavat qavslari, preparatda bosilgan nom rasmga mosmi.
   4 o'lcham: 1440x900, 1024x768, 768x1024, 390x844: kadrga sig'adimi, matn yoki tugma ustma-ust tushmaydimi.
4) FPS (haqiqiy GPU, kesim + Hujayralar yoqilgan, me'yor >= 50), uchburchak (<= 300 000), konsol xatosi (0).
5) Interfeys: uz / la / en, viktorina, "Manbalar farqi", demo, yuqoridagi yo'l (sahnalararo o'tish, orqaga).
6) Ma'lum kichik qoldiqlar AI.md AG-7 bandida: jadvalga kirit, yangi xato deb hisoblama.
7) docs/handoff/AG-7.md: sahna x mezon jadvali (✅/⚠️/❌), har ⚠️/❌ uchun qadamlar, screenshot va og'irlik (jiddiy / o'rta / kichik).
   Screenshotlar docs/qa/AG-7-*.jpg (JPEG <= 300 KB, ko'pi bilan 30 ta). Tekshirilmaganini "tekshirilmadi" deb yoz.
8) Commit (o'zbekcha), git push -u origin ag/AG-7, foydalanuvchiga 5 qatorlik xulosa va hash. Javoblar o'zbekcha.
```

### Umumiy shablon (CX-8, CX-9, CX-10, AG-6, AG-7)
```
Organum Visus v2. AI.md ni o'qi: 2, 4-bo'lim va 10-bo'lim to'liq (10.1 sifat mezoni — tekshiruv shu bo'yicha). Sen — <CX|AG>.
Vazifang: <ID> (AI.md 10.2). Bog'liq vazifalar master'da ✅ ekanini 10.3 taxtadan tekshir.
1) git fetch origin && git switch -c <cx|ag>/<ID> origin/master && npm i
2) Faqat vazifaning fayllariga tegin. src/engine/organic.ts va src/cells/* dan foydalan; kontrakt va engine'ga tegma
   (kerak bo'lsa handoff'da so'ra). O'lchamlar: docs/research/dimensions.md + To'xtayev; yangi o'lcham manbasi bilan.
3) Natija professional atlas darajasida bo'lsin: tekis plita yo'q, hujayralar haqiqiy o'lcham va zichlikda (Poisson, jitter),
   qavat qavslari, Real / H&E (atlas etaloni) / Sxema, hujayra ko'ruvchi. Har bosqichda screenshot olib o'zing solishtir.
4) Screenshotlar docs/qa/<ID>-*.jpg (Real, H&E + kesim, Hujayralar, hujayra ko'ruvchi, telefon), FPS, konsol 0.
5) docs/handoff/<ID>.md; npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs
   Commit (o'zbekcha, batafsil), git push -u origin <branch>, foydalanuvchiga 5 qatorlik xulosa. Javoblar o'zbekcha.
```
