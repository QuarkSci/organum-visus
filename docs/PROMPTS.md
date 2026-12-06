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
