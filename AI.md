# AI.md — Organum Visus 3D: uch agent uchun yagona ish hujjati

> **Loyiha:** Ko'ruv a'zosi gistologiyasi bo'yicha interaktiv 3D atlas (14-mavzu: "Sezgi a'zolari I. Ko'ruv a'zosi").
> **Muddat:** 2026-12-09 (chorshanba) kechqurun. **Maqsad:** 100 ball.
> **Agentlar:** Claude Code = **CL** (supervisor/integrator), Codex = **CX**, Antigravity = **AG**.
> Foydalanuvchi (MuhammadYusuf) o'zbekcha yozadi → javoblar o'zbekcha, kod izohlari inglizcha.
> O'qish tartibi: 0 → 1 → 2 → 3 → 4 → o'z bo'limingiz (5/6/7) → 8 (taxta).

---

## 0. Ishni boshlash — tayyor promptlar

Hammasi `docs/PROMPTS.md` da ham bor (nusxa olish uchun). Har bir agentga **yangi chat** ochiladi.
**v2 (2026-12-21 dan): 10-bo'lim. Promptlar: `docs/PROMPTS.md` → "v2".** (v1 promptlari: "Davom ettirish — 2026-12-15".)
Bitta vazifa = bitta chat (kontekst va token tejaladi).

---

## 1. Loyiha

**G'oya.** Raqobatchilar (Complete Anatomy, Essential Eye, SEE/PolyU, Heidelberg Retinal Layers) ko'zni
*anatomik* ko'rsatadi. Bizda esa **gistologiya**: bitta uzluksiz zoom bilan a'zodan qavatga, qavatdan hujayraga,
hujayradan diskka tushish, hamda **"Preparat (H&E)" rejimi** (3D blokni kesganda kesim gematoksilin-eozin ranglarida
ko'rinadi va yonida haqiqiy mikrofoto turadi). Har bir fakt manbasi va beti bilan ko'rsatiladi.

**Manbalar (ustuvorlik tartibida):**
> **Mualliflik huquqi bilan himoyalangan manbalar repodan TASHQARIDA turadi:** `~/Documents/Loyihalar/organum-visus-sources/`
> (har bir worktree'dan `../organum-visus-sources/`; skriptlarda `OV_SOURCES` muhit o'zgaruvchisi, standart shu yo'l).
> Bu papkadagi hech narsa repoga, `public/` ga yoki saytga **ko'chirilmaydi**: faqat o'qish va solishtirish uchun.

1. **To'xtayev Q.R. "Gistologiya" (2019, lotin), XI bob, 382–416-betlar.** Imtihon manbasi. To'liq matni:
   `../organum-visus-sources/toxtayev/toxtayev_eye.txt` (`=== BET N ===` belgilari bilan; PDF beti = kitob beti).
   Rasmlari: `../organum-visus-sources/toxtayev/figs/tox-<bet>.jpg`.
2. **Ross & Pawlina, *Histology: A Text and Atlas* (8e), Ch 24 "Eye".**
3. **Junqueira's *Basic Histology* (16e), Ch 23 "The Eye and Ear: Special Sense Organs".**
   2–3 PDF sifatida yo'q, agentlarning o'z bilimidan olinadi → **faqat bob ko'rsatiladi, bet raqami HECH QACHON
   to'qib chiqarilmaydi.** Shubhali xalqaro fakt yozilmaydi.
4. **Yushkantseva S.I., Bykov V.L. Gistologiya atlasi (o'zbekcha, kirill), 59–62-betlar, 125–132-rasmlar**: ko'z
   olmasi, shox parda (H&E), gavhar, kiprikli tana va rangdor parda, orqa devor (sklera + xorioideya + to'r parda,
   H&E), fotoretseptorlarning elektron mikrofotosi, to'r parda. `../organum-visus-sources/atlas-yushkantseva/atlas-p<59–62>.jpg`
   va `atlas-p59-62.txt`. Bu **H&E ranglari va 3D proporsiyalari uchun asosiy vizual etalon**, kitob kodi `yushkantseva`
   (`page` + `fig`).
5. **Internetdagi "kesim" rasmlari** (mikrofotolar va virtual preparatlar): AG-0 to'playdi, ro'yxati
   `content/micrographs.json`. Ikki xil bo'ladi: **embed** (ochiq litsenziya → `public/micro/` ga yuklanadi, saytda
   ko'rinadi) va **link** (mualliflik huquqi bilan himoyalangan yoki litsenziyasi noaniq → faqat havola va tavsif,
   "Manbada ochish" kartasi).

**Masshtab darajalari (sahnalar)** — to'liq ro'yxat `content/registry.json` → `scenes`:

| Sahna | Nima | Egasi |
|---|---|---|
| S0-bulbus | Ko'z olmasi kesmasi: 3 parda, kameralar, gavhar, shishasimon tana | CX |
| S1-cornea | Shox parda 5 qavat + limb, trabekula, Shlemm kanali | CX |
| S1-uvea | Rangdor parda, kiprikli tana, xorioideya + Brux | CX |
| S1-lens | Gavhar (kapsula, epiteliy, o'sish zonasi, tolalar) + Sinn bog'lami | CX |
| S2-retina ⭐ | To'r parda 10 qavat, 7 xil hujayra, yo'llar | AG |
| S2-fovea | Sariq dog'/fovea, ko'r dog', g'alvirsimon plastinka | AG |
| S3-photoreceptor | Tayoqcha va kolbacha ultrastrukturasi | AG |
| S1-adnexa | Qovoq, kon'yunktiva, ko'z yoshi bezi | CX |
| S0-development | Taraqqiyot (ixtiyoriy) | CX |

**Stack** (NeuroAtlas'dan, `../neuro-atlas`): Vite + React 19 + TypeScript + Three.js + Zustand + Tailwind 4 +
Liquid Glass CSS. Hamma 3D geometriya **kodda (prosedural)** yasaladi: tashqi 3D model yo'q (litsenziya va vaqt).

---

## 2. Qat'iy qoidalar (hamma agent uchun)

1. **Aniqlik birinchi.** Har bir `Fact` da kamida bitta `src`. To'xtayev manbasida `page` + `quote` (`toxtayev_eye.txt` dagi o'sha betdan
   4–12 so'z, aynan) majburiy, `node scripts/validate-content.mjs` buni tekshiradi. Imtihon fakti = `tier: 'exam'`
   (To'xtayevda bor), faqat xalqaro kitobda bo'lsa `tier: 'extra'`.
2. **Ziddiyat yashirilmaydi.** To'xtayev va Ross/Junqueira farq qilsa, `diff[]` ga yoziladi (neytral, "imtihonda
   To'xtayev javobi" eslatmasi bilan). Ma'lum farqlar: `docs/SOURCES.md`.
3. **Kontrakt muqaddas.** `src/contract.ts` va `content/registry.json` faqat CL va foydalanuvchi roziligi bilan
   o'zgaradi. Yangi `sid` kerak bo'lsa → handoff'da so'rang, o'zingiz qo'shmang.
4. **Fayl egaligi.** Har vazifa faqat o'zining "Tegadigan fayllar"ini o'zgartiradi. Boshqasiga tegish kerak bo'lsa,
   to'xtab handoff'da so'rang.
5. **`master`ga faqat CL yozadi.** CX → `cx/<id>`, AG → `ag/<id>` branch, har biri o'z worktree'sida.
6. **3D qoidalari:** har bir bosiladigan mesh `userData.sid` ga ega; material faqat `ctx.material(sid)` orqali (H&E va
   sxema rejimi shunga bog'liq); InstancedMesh ko'p hujayra uchun majburiy (≥50 nusxa); sahna ≤ 150k uchburchak,
   MacBook'da ≥ 50 fps; `clearcoat: 0`; `material.side` o'zgarsa `needsUpdate = true`; `ctx.clipPlanes` ni
   qayta tayinlamang. Proporsiyalar haqiqiy o'lchamlarga yaqin (`docs/research/dimensions.md`, AG-0).
7. **Litsenziya:** saytga faqat CC0/PD/CC BY/CC BY-SA/CC BY-NC(-SA) rasmlar yuklanadi (**ND taqiq**: o'zgartirib, masalan
   qirqib bo'lmaydi), har biri `ATTRIBUTION.md` va `micrographs.json` da muallif, havola va litsenziya bilan. Qolgan
   hamma topilgan kesimlar `kind: 'link'` sifatida havola bo'lib kiradi, shu tarzda **internetda topilgan barcha kesimlar
   ishlatiladi**, lekin qonuniy yo'l bilan. To'xtayev, atlas, Ross va Junqueira rasmlari saytga qo'yilmaydi
   (faqat "To'xtayev, 401-bet, 11.8-rasm" kabi havola).
8. **Commit oldidan:** `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs`
   (CL-0 dan oldin faqat validator). Commit xabari o'zbekcha: nima, nega, qanday tekshirildi. Har agent o'z
   `Co-Authored-By:` qatorini qo'shadi. Git akkaunt: **QuarkSci**.
9. **Tekshirilmagan = tayyor emas.** 3D vazifa handoff'ida 2–4 ta screenshot (≈900×560) majburiy.
10. **Token tejash:** `toxtayev_eye.txt` ni bo'lib o'qing (kerakli betlar); katta fayllarni butunlay chiqarmang;
    screenshot kichik.

---

## 3. Muhit va buyruqlar

| Nusxa | Yo'l | Branch | Port |
|---|---|---|---|
| CL (asosiy) | `~/Documents/Loyihalar/organum-visus` | `master` | 3030 |
| AG | `~/Documents/Loyihalar/organum-visus-ag` | `ag/<id>` | 3031 |
| CX | `~/Documents/Loyihalar/organum-visus-cx` | `cx/<id>` | 3032 |
| Manbalar (git emas) | `~/Documents/Loyihalar/organum-visus-sources` | — | — |

- Bir martalik sozlash: `bash setup.sh` (foydalanuvchi terminalda bajaradi, 9-bo'lim).
- Dev: `npm run dev -- --port <port> --strictPort`. Skriptlar `OV_URL` ni o'qiydi (standart `http://localhost:3030/`).
- Screenshot (CL-0 dan keyin): `OV_URL=http://localhost:3031/ node scripts/shot.mjs /tmp/x.png --w 900 --h 560 --setup "__ov.getState().openScene('S2-retina')"`.
- Dev'da global ilgaklar: `window.__ov` (store), `window.__engine`.
- Yangi vazifa boshlash (CX/AG): `git fetch origin && git switch -c cx/CX-2 origin/master && npm i`.

---

## 4. Hamkorlik protokoli

**Rollar.**
- **CL (Claude Code): supervisor.** Engine, UI va integratsiyani yozadi, CX/AG ishini tekshiradi, foydalanuvchi
  **rozi bo'lgandagina** `master`ga birlashtiradi. Taxtani (8-bo'lim) faqat CL yangilaydi.
- **CX (Codex): kontent va old segment.** Kontent JSON, validator, S0/S1 sahnalari.
- **AG (Antigravity): to'r parda va vizual sifat.** Mikrofotolar (brauzer), S2/S3 sahnalari, brauzerda QA.

**Oqim.**
1. CX/AG vazifani taxtadan oladi → o'z branchida ishlaydi → `docs/handoff/<id>.md` yozadi (shablon pastda) →
   commit → `git push -u origin <branch>` → foydalanuvchiga 5 qatorlik xulosa.
2. Foydalanuvchi CL ga "<id> ni tekshir" deydi. CL: qamrov (`git diff --stat master...<branch>` → faqat ruxsat
   etilgan fayllar), kod o'qish, tsc + build + validator, 2–4 o'z screenshoti, kontentda **To'xtayevdan 5 ta va
   xalqaro manbadan 3 ta faktni tasodifiy tekshirish** → foydalanuvchiga xulosa.
3. Foydalanuvchi "ha" desa → `git merge --no-ff`, push, taxtada ✅. Yo'q bo'lsa → handoff'ning "Ko'rib chiqish"
   bo'limiga aniq tuzatishlar, taxtada 🔧, agent o'sha branchda tuzatadi.
4. Bog'liqlik: vazifa `Bog'liq` ustunidagilar ✅ bo'lmaguncha boshlanmaydi (kontentga bog'liq 3D ishlar
   `registry.json` va kontrakt bilan boshlanishi mumkin, kontent keyin ulanadi).

**Handoff shabloni — `docs/handoff/<id>.md`:**
```
# <id> — <nom>   (agent: CX|AG, branch: …, sana)
## Nima qilindi
## O'zgargan fayllar (hammasi vazifaning "Tegadigan fayllar" ro'yxatida)
## Tekshiruv (buyruqlar natijasi, screenshotlar: docs/qa/<id>-*.png)
## Manbalar bo'yicha eslatma (qaysi faktlarda ikkilanding)
## Ochiq savollar / qolgan ishlar
## Ko'rib chiqish (CL to'ldiradi)
```

---

## 5. CL — Claude Code vazifalari

#### CL-0 — Skelet + engine (BIRINCHI, yakshanba kechqurun)
NeuroAtlas'dan kerakli qismlarni ko'chirib (`../neuro-atlas`: package.json bog'liqliklari, vite/tsconfig, Liquid Glass
CSS, shadcn bazasi) toza loyiha. AI panel, BodyParts3D pipeline va jarrohlik qismlari **ko'chirilmaydi**.
- `src/engine/Engine.ts`: renderer, OrbitControls, yorug'lik, `SceneCtx` (contract.ts) ni amalga oshirish,
  `material(sid)` fabrikasi (real / he / schema ranglari: `content/eye/*.json` → `stain.he`, bo'lmasa neytral),
  picking (`userData.sid`, InstancedMesh ham), hover + tanlash yoritilishi, kesish tekisligi + **qopqoq (cap)**,
  explode animatsiyasi, sahnalar registri va navigatsiya (`zoomTo` → ikki marta bosish; breadcrumb orqaga).
- `src/store/useOV.ts` (zustand, dev'da `__ov`): `scene`, `selected`, `mode`, `lang`, `openScene()`, `select()`.
- `src/content/load.ts`: registry + `content/eye/*.json` + `content/quiz.json` ni birlashtiradi.
- UI: Header (breadcrumb L0→L3, til uz/la/en, rejim Real/H&E/Sxema), Inspector (nom 3 tilda, to'qima, faktlar
  `exam`/`extra` belgisi bilan, raqamlar, klinika, manba chiplari "📘 To'xtayev s.401", diff kartasi),
  ScaleBar, AnimationBar.
- `src/scenes/_example/` — kontraktni ko'rsatuvchi namunaviy sahna (3 qavatli blok), CX/AG shundan nusxa oladi.
  `src/scenes/index.ts` — registr (dinamik import, har sahna alohida chunk).
- `scripts/shot.mjs` (puppeteer, `OV_URL`), `.github/workflows/pages.yml` (GitHub Pages, `VITE_BASE=/organum-visus/`).
- **Tayyor mezoni:** build o'tadi; namunaviy sahna ochiladi; bosish → Inspector; H&E rejimi ranglarni almashtiradi;
  kesim qopqog'i ko'rinadi; 2 screenshot. Push `master`.
- **Tegadigan fayllar:** hammasi, `content/**`, `scripts/validate-content.mjs` va `src/scenes/S*` dan tashqari.

#### CL-1 — "Preparat (H&E)" rejimi + kesimlar galereyasi (dushanba)
- Kesim tekisligi bo'yicha kesimni 2D "virtual preparat" sifatida yon panelda ko'rsatish (ortografik kamera, H&E
  ranglari, ozgina shovqin/teksturasi bilan). Ranglar atlas etaloniga moslanadi (`atlas-p59..62.jpg`: sklera — och
  pushti tolalar, xorioideya — qo'ng'ir pigment + sariq eritrotsitlar, ONL/INL — to'q binafsha yadrolar).
- **Kesimlar galereyasi** (tanlangan `sid` bo'yicha, `content/micrographs.json`): embed rasmlar (zoom, izoh, muallif,
  litsenziya chipi), link kartalari (sayt nomi, tavsif, "Manbada ochish ↗"), virtual preparatlar (WSI) alohida
  belgilanadi. Kitob/atlas uchun "📘 To'xtayev 401-bet, 11.8-rasm · 📙 Atlas 61-bet, 129-rasm" havolalari.
- "Solishtirish" rejimi: chapda 3D kesim, o'ngda haqiqiy mikrofoto. Inspector to'liq. CX-1 va AG-0 ni tekshirib birlashtirish.

#### CL-2 — Viktorina, manbalar paneli, demo yo'li (seshanba)
Viktorina dvigateli (`content/quiz.json`): `identify-3d` (sahnada yoritish → nomini tanlash), `order-layers`
(qavatlarni tartiblash), `he-slide` (preparatdan topish), `mcq`. "Manbalar farqi" ko'rinishi (hamma `diff[]`).
**Demo yo'li** (2 daqiqalik avtomatik tur: ko'z olmasi → shox parda → to'r parda → fotoretseptor → H&E → viktorina).

#### CL-3 — Yakuniy audit, deploy (chorshanba)
Mustaqil fakt auditi (validator + To'xtayevdan 20 ta, xalqarodan 10 ta tasodifiy fakt), barcha sahnalar
screenshot galereyasi, README, GitHub Pages, taqdimot uchun qisqa reja.

---

## 6. CX — Codex vazifalari

Ish joyi: `~/Documents/Loyihalar/organum-visus-cx`, port 3032.

#### CX-1 — Kontent bazasi + validator (yakshanba kechqurun → dushanba ertalab) ⭐ eng muhim
- `content/eye/{bulbus,cornea,uvea,lens,retina,fovea,photoreceptor,adnexa,development}.json` — har biri
  `StructureContent[]` (`src/contract.ts`). **`registry.json` dagi barcha 95 ta id** uchun yozuv bo'lsin
  (hujayra ichidagi L3 qismlarda kamida 2 fakt; L0–L2 da kamida 3 histologiya + 1 funksiya fakti).
- Manba matni: `../organum-visus-sources/toxtayev/toxtayev_eye.txt` (atlas: `../organum-visus-sources/atlas-yushkantseva/atlas-p59-62.txt`
  → `{ book: 'yushkantseva', page, fig }`, H&E ko'rinishi (`stain.look_uz`) uchun ayniqsa foydali).
- Har bir To'xtayev fakti: `{ book: 'toxtayev', page, quote }`. `quote` — o'sha betdan aynan 4–12 so'z (kirill
  aralash harflari bilan qanday bo'lsa shunday, validator normallashtiradi). Faktning o'zi o'zbekcha **o'z so'zingiz
  bilan qisqa** (kitobni qayta yozmang).
- Xalqaro faktlar (`tier: 'extra'`): masalan Dua qavati, RPE ning tight junction/qon-to'r parda to'sig'i, kolbacha
  opsin cho'qqilari, fotoretseptor disk yangilanishi (Young), keratan sulfat/proteoglikanlar, tight junctions
  (siliar epiteliy, qon-suyuqlik to'sig'i), keratositlar, gavhar kristallinlari, aquaporin-0. Faqat ishonchli
  bo'lganini yozing, `chapter` bilan.
- `stain.he` + `look_uz` har bir id uchun (masalan Dessemet: kuchli eozinofil gomogen chiziq; ONL: zich
  gematoksilin yadrolar; RPE: qo'ng'ir melanin).
- `diff[]`: `docs/SOURCES.md` dagi ma'lum farqlar + o'qib topganlaringiz.
- `content/quiz.json` — ≥ 60 savol (har bir L1 tuzilmaga ≥ 1; `order-layers`: shox parda 5, to'r parda 10,
  xorioideya 4, rangdor parda 5; `he-slide` ≥ 10), har birida `src`.
- `scripts/validate-content.mjs` (Node, bog'liqliksiz): JSON sxema, id'lar registrda, har id qamrab olingan,
  To'xtayev `quote` o'sha betda bor (manba yo'li: `process.env.OV_SOURCES ?? path.resolve(repo, '..', 'organum-visus-sources')`; normallashtirish: kirill е/о/а/с/р/х/у → lotin, ‘’ʻ' → ', bo'shliq/defis/
  satr ko'chirish olib tashlanadi), sahifa 382–416, `ross/junqueira` da `page` yo'q, `yushkantseva` da `page` 59–62.
  `content/micrographs.json` mavjud bo'lsa: har yozuvda `sid` registrda, `embed` da fayl bor va litsenziya ND emas.
  Xatolar soni 0 → exit 0.
- **Tegadigan fayllar:** `content/eye/**`, `content/quiz.json`, `scripts/validate-content.mjs`, `docs/handoff/CX-1.md`.
- **Tayyor mezoni:** validator 0 xato; 95/95 id; handoff'da "ikkilangan faktlar" ro'yxati.

#### CX-2 — S0-bulbus + S1-cornea (dushanba) — bog'liq: CL-0
- `src/scenes/S0-bulbus/`: meridional kesma (yarim sfera + kesish), sklera, shox parda, xorioideya, to'r parda,
  kiprikli tana, rangdor parda, gavhar, shishasimon tana (+ kanali), kameralar, ko'ruv nervi, tishsimon chiziq;
  haqiqiy o'lchamlar (diametr ~24 mm). `zoomTo`: cornea→S1-cornea, iris/corpus-ciliare/choroidea→S1-uvea,
  lens→S1-lens, retina→S2-retina, macula/discus→S2-fovea.
- `src/scenes/S1-cornea/`: 5 qavatli blok (epiteliy: bazal prizmatik, qanotli, yuza yassi hujayralar
  InstancedMesh; Boumen; stroma — kesishgan plastinkalar + keratositlar; Dessemet; endoteliy olti burchakli
  mozaika), qalinlik nisbatlari to'g'ri; limb: trabekulyar to'r → Shlemm kanali; **animatsiya:** suvsimon suyuqlik
  yo'li (siliar o'simta → orqa kamera → qorachiq → oldingi kamera → burchak → trabekula → Shlemm → venalar) va
  "glaukoma" holati (to'siq).
- **Tegadigan fayllar:** `src/scenes/S0-bulbus/**`, `src/scenes/S1-cornea/**`, `docs/qa/CX-2-*`, `docs/handoff/CX-2.md`.

#### CX-3 — S1-uvea + S1-lens + akkomodatsiya (seshanba)
- Rangdor parda: 5 qavat (To'xtayev 395) + sfinkter (qorachiq qirg'og'ida halqa) + dilatator (radial,
  pigment epiteliy oldida), melanotsitlar; **animatsiya:** qorachiq refleksi (yorug' ↔ qorong'i).
- Kiprikli tana: uchburchak kesma, 3 yo'nalishdagi mushak tutamlari, o'simtalar, ikki qavatli epiteliy (pigmentli/
  pigmentsiz). Xorioideya: 4 plastinka + Brux (3 qavat).
- Gavhar: kapsula, faqat oldingi yuzada epiteliy, ekvatorda o'sish zonasi (yadrolar "kamon"i), olti burchakli
  tolalar kesimi, yadro; Sinn bog'lami. **Animatsiya:** akkomodatsiya (uzoq ↔ yaqin; To'xtayev 393–394, rasm 11.6).
- **Tegadigan fayllar:** `src/scenes/S1-uvea/**`, `src/scenes/S1-lens/**`, `docs/qa/CX-3-*`, `docs/handoff/CX-3.md`.

#### CX-4 — S1-adnexa (+ vaqt qolsa S0-development) (chorshanba ertalab)
Qovoq sagittal bloki (To'xtayev rasm 11.13: teri, aylana mushak, tarzal plastinka va Meybomiy bezlari, levator,
kon'yunktiva, Seys, Moll, kipriklar); ko'z yoshi bezi atsinuslari (seroz + mioepitelial). Development: ko'z
pufakchasi → qadah → gavhar pufakchasi (rasm 11.2–11.3), 3 bosqichli slayder.
- **Tegadigan fayllar:** `src/scenes/S1-adnexa/**`, `src/scenes/S0-development/**`, `docs/qa/CX-4-*`, `docs/handoff/CX-4.md`.

---

#### CX-5 — S3-photoreceptor (2026-12-14, AG-2 dan o'tkazildi)
AG-2 dagi fotoretseptor qismi to'liq shu yerda: tayoqcha va kolbacha yonma-yon (To'xtayev rasm 11.9) — tashqi segment
(to'liq disklar ↔ yarim disklar/burmalar), bog'lovchi kiprikcha, ichki segment (ellipsoid: mitoxondriyalar; kolbachada lipid
tomchisi), perikarion, akson + sinaps (sferula/pedikula), ustida RPE hujayrasi. **Animatsiyalar:** (1) fototransduksiya 4 qadam
(rasm 11.10); (2) disk yangilanishi + RPE fagotsitozi (kuniga ~80 disk, 9–12 kun; 411–412); (3) melanosomalar migratsiyasi (409).
`S2-retina` dan `zoomTo` bu sahnaga allaqachon ulangan. **Tegadigan fayllar:** `src/scenes/S3-photoreceptor/**`, `docs/qa/CX-5-*`,
`docs/handoff/CX-5.md`.

---

## 7. AG — Antigravity vazifalari

Ish joyi: `~/Documents/Loyihalar/organum-visus-ag`, port 3031. Brauzer agentidan foydalaning (qidiruv, litsenziya
sahifasi, vizual QA).

#### AG-0 — Internetdagi BARCHA ko'z kesimlarini to'plash + o'lchamlar (yakshanba kechqurun → dushanba 12:00)
Maqsad: internetda topiladigan **barcha** ko'z gistologiyasi kesimlari (H&E, PAS, Masson, kumush, yarim yupqa,
elektron mikrofoto, virtual preparat/WSI) loyihada bo'lsin: ochiq litsenziyalisi **embed**, qolgani **link**.
- **Usul (skript bilan, qo'lda emas):** `scripts/harvest/` da Node skriptlari (faqat shu papka, saytga kirmaydi):
  1. Wikimedia Commons API (`action=query&generator=search|categorymembers&prop=imageinfo&iiprop=url|extmetadata`): kategoriyalar
     va qidiruvlar: "Histology of the eye", "Retina histology", "Cornea histology", "Human eye micrographs", "Iris (anatomy)",
     "Ciliary body", "Lens (anatomy)", "Choroid", "Optic disc", "Fovea", "Eyelid histology", "Lacrimal gland", "Meibomian gland",
     "Conjunctiva histology" + lotin/inglizcha sinonimlar. Litsenziya `extmetadata.LicenseShortName` dan.
  2. Openverse API (CC rasmlar agregatori, Flickr va boshqalar), shu jumladan **Berkshire Community College Bioscience
     Image Library** (Flickr, katta gistologiya to'plami; litsenziyasini har rasmda tekshiring).
  3. Europe PMC / PMC Open Access: CC BY maqolalardagi inson ko'zi gistologiyasi rasmlari (figure + DOI + litsenziya).
  4. OpenStax *Anatomy & Physiology* va boshqa ochiq darsliklardagi ko'z mikrofotolari (har rasmning o'z litsenziyasi).
  5. **Faqat link** sifatida (mualliflik huquqi bilan himoyalangan yoki litsenziya noaniq): universitetlarning virtual
     preparatlari va atlaslari: Duke, Michigan (Histology), Leeds, Blue Histology (UWA), Histology Guide, PEIR (UAB),
     WebPath, Webvision (retina), Moran CORE va shunga o'xshash saytlar. Har biridan ko'zga oid **har bir** sahifa yoki
     preparat alohida yozuv: `url`, sarlavha, qisqa o'zbekcha tavsif, qaysi `sid` lar ko'rinadi, bo'yoq, kattalashtirish.
- **Har bir embed uchun:** litsenziya sahifasini o'qing (avtomatik metadata + qo'lda 10 ta tasodifiy tekshiruv),
  ND bo'lsa → link. Yuklash: `public/micro/<asosiy-sid>__<qisqa-nom>.jpg` (uzun tomoni ≤ 1600 px, ≤ 350 KB, EXIF
  olib tashlanadi). Hayvon to'qimasi bo'lsa `species` da yozing (inson ustun). Dublikatlar (bir xil rasm turli
  saytlarda) bitta yozuvga birlashtiriladi.
- **`content/micrographs.json`** — `Micrograph[]` (`src/contract.ts`). **`docs/research/micro-coverage.md`** — qamrov
  matritsasi: har bir L0–L1 `sid` uchun embed/link soni; 0 bo'lganlar alohida ro'yxat (qidiruvni kengaytiring).
  Minimal maqsad: **≥ 60 embed, ≥ 40 link, har L1 sid ≥ 1 embed yoki link**; to'r parda, shox parda, limb, gavhar
  ekvatori va fovea uchun ≥ 3 embed. `ATTRIBUTION.md` — har embed: muallif, sarlavha, havola, litsenziya (+ havola).
- **`docs/research/dimensions.md`**: 3D proporsiyalar uchun raqamlar (to'r parda qavatlarining mkm qalinligi
  parafovea va fovea'da, fotoretseptor o'lchamlari va zichligi, shox parda qavatlari, xorioideya, gavhar) — har biri
  PubMed yoki Crossref'da tekshirilgan DOI/PMID bilan yoki To'xtayev beti bilan.
- Vizual etalon sifatida atlasni ko'ring: `../organum-visus-sources/atlas-yushkantseva/atlas-p59..62.jpg` (saytga qo'ymang).
- **Tegadigan fayllar:** `public/micro/**`, `content/micrographs.json`, `ATTRIBUTION.md`, `scripts/harvest/**`,
  `docs/research/**`, `docs/handoff/AG-0.md`.
- **Tayyor mezoni:** yuqoridagi minimal sonlar; validator `micrographs` qismi 0 xato (CX-1 dan keyin); handoff'da
  "ND tufayli link'ga o'tkazilganlar" va "qamrovda bo'sh qolgan sid'lar" ro'yxati.

#### AG-1 — S2-retina ⭐ (dushanba, AG-0 dan keyin) — bog'liq: CL-0
Vizual etalon: atlas 61–62-betlar (129, 131, 132-rasmlar), To'xtayev rasm 11.7–11.8 (400–401-betlar), AG-0 mikrofotolari.
- 10 qavatli to'r parda bloki (parafoveal proporsiyalar, AG-0 raqamlari): RPE (olti burchakli hujayralar,
  mikrovorsinkalar fotoretseptorlarni o'rab), tayoqcha va kolbachalar (InstancedMesh, kolbachalar kamroq),
  OLM chizig'i, ONL yadrolari, OPL sinapslari, INL (bipolyar, gorizontal, amakrin, Myuller yadrolari), IPL,
  GCL (ganglionar + siljigan amakrin), NFL (aksonlar diskka qarab), ILM; **Myuller hujayrasi** OLM dan ILM gacha;
  NFL/GCL da qon tomir.
- Har bir qavat `sid` (r01…r10) bilan bosiladi; har bir hujayra turi alohida `sid`. "Qavatlarga ajratish"
  (explode). Yorug'lik yo'nalishi strelkasi (to'r parda invertirlangan — To'xtayev 410).
- **Animatsiyalar:** (1) vertikal yo'l fotoretseptor → bipolyar → ganglionar → NFL; (2) lateral yo'l (gorizontal,
  amakrin) va konvergensiya (15–20 tayoqcha → 1 bipolyar; kolbacha 1:1) — To'xtayev 406–408.
- **Tegadigan fayllar:** `src/scenes/S2-retina/**`, `docs/qa/AG-1-*`, `docs/handoff/AG-1.md`.

#### AG-2 — S2-fovea (seshanba; S3-photoreceptor → CX-5, 2026-12-14)
- Fovea: chuqurcha, ichki qavatlar chetga surilgan, markazda faqat uzun ingichka kolbachalar, tomirsiz zona.
  Ko'r dog': fotoretseptor yo'q, NFL tolalari burilib ko'ruv nerviga, g'alvirsimon plastinka, markaziy arteriya/vena
  (To'xtayev 410–411, rasm 11.11–11.12).
- Fotoretseptor (To'xtayev rasm 11.9): tayoqcha va kolbacha yonma-yon: tashqi segment (to'liq disklar ↔ yarim
  disklar/burmalar), bog'lovchi kiprikcha, ichki segment (ellipsoid: mitoxondriyalar, kolbachada lipid tomchisi),
  perikarion, akson + sinaps (sferula/pedikula).
- **Animatsiyalar:** (1) fototransduksiya 4 qadam (rasm 11.10: rodopsin o'zgaradi → Na⁺ kanallar yopiladi →
  giperpolyarizatsiya → sinapsga uzatish); (2) disk yangilanishi + RPE fagotsitozi (kuniga ~80 disk, 9–12 kun;
  To'xtayev 411–412); (3) kunduz/kechada melanosomalar migratsiyasi (409).
- **Tegadigan fayllar:** `src/scenes/S2-fovea/**`, `src/scenes/S3-photoreceptor/**`, `docs/qa/AG-2-*`, `docs/handoff/AG-2.md`.

#### AG-3 — Vizual QA (chorshanba)
Brauzerda barcha sahnalar: har sahnada 3 screenshot (real/H&E/sxema), iPad va telefon o'lchamida, fps o'lchovi,
bosib bo'lmaydigan mesh'lar ro'yxati, o'zbekcha matn xatolari. `docs/qa/REPORT.md`. Kodni tuzatmaydi — faqat
hisobot (tuzatishni egasi qiladi). **Tegadigan fayllar:** `docs/qa/**`, `docs/handoff/AG-3.md`.

---

## 8. Holat taxtasi (faqat CL yangilaydi)

**Yangi yakuniy muddat: seshanba 2026-12-15 kechqurun** (maqsad: dushanba 14-dek kechqurun).

⏳ kutmoqda · 🔨 ishlanmoqda · 👀 tekshiruvda · 🔧 tuzatish kerak · ✅ birlashtirildi

| Kun | CL (Claude Code) | CX (Codex) | AG (Antigravity) |
|---|---|---|---|
| Yak 6-dek kechqurun | ✅ CL-0 skelet + engine | ✅ CX-1 kontent + validator | ✅ AG-0 barcha kesimlarni to'plash + o'lchamlar (14-dek; `docs/handoff/AG-0-review.md`) |
| Dush 7-dek | ✅ CL-1a H&E virtual preparat (10-dek); ✅ CL-1b kesimlar galereyasi + solishtirish (14-dek; rasmlar AG-0 bilan keladi); ✅ CX-1 va AG-0 tekshirildi (10-dek) | ✅ CX-2 bulbus + cornea (10-dek; limb masshtabi → CX-3) | ⏳ AG-0 tugatish (12:00 gacha) → ✅ AG-1 retina ⭐ (14-dek) |
| Sesh 8-dek | ✅ CL-2 viktorina + manbalar + demo yo'li (14-dek) | ✅ CX-3 uvea + lens (+ CX-2 limb masshtabi, CX-1 kontent ishlari) (14-dek) | ✅ AG-0 2-ko'rik tuzatishlari (A–D) → ✅ AG-2 fovea (+ retina nomlari) (14-dek) |
| Chor 9-dek | ✅ CL-3 audit + deploy + README (14-dek; https://quarksci.github.io/organum-visus/) | ✅ CX-4 adnexa (+development) (14-dek) · ✅ CX-5 fotoretseptor (14-dek) | ✅ AG-3 vizual QA (AG: Sxema, FPS, picking, matn — `29f245e`; CL: telefon/iPad + kamera tuzatishi) |
| Sesh 15-dek (ixtiyoriy) | — | ✅ CX-6 README va demo raqamlari tekshiruvi (`529773d`; 10 ta ifoda CL tuzatdi) | ✅ AG-4 jonli saytda smoke-test (`f2de826`; S2-fovea kadri CL tuzatdi) |

Yuklama (taxminan): CL ~35% (engine + tekshiruv), CX ~35% (kontent + 4 sahna), AG ~30% (mikrofoto + 3 sahna + QA).
Vaqt yetmasa qisqartirish tartibi: S0-development → S1-adnexa → animatsiyalar soni. **To'r parda, shox parda va
H&E rejimi hech qachon qisqartirilmaydi.**

**Jurnal:**
- 2026-12-06 — Loyiha yaratildi: registry (95 id), kontrakt, To'xtayev matni (382–416), 12 rasm, promptlar.
- 2026-12-06 — Himoyalangan manbalar repodan tashqariga ko'chirildi (`../organum-visus-sources`), atlas 59–62-betlar
  qo'shildi; AG-0 "internetdagi barcha kesimlar" (embed + link) ga kengaytirildi; `Micrograph` turi kontraktga qo'shildi.
- 2026-12-06 — ✅ CL-0 master'da: Vite + React 19 + Three + Zustand skeleti (port 3030), `src/engine/Engine.ts` (SceneCtx,
  `material(sid)` 3 rejim, picking + kesim yuzasidan tanlash, stencil qopqoq, explode, `zoomTo`), Header/Inspector/ScaleBar/AnimationBar,
  `src/scenes/_example` (namuna). **Sahnalar avtomatik ro'yxatga olinadi:** `src/scenes/<SceneId>/index.ts` default export
  qilsa kifoya, `src/scenes/index.ts` ga tegmang. H&E standart ranglari atlas 59–62 dan o'lchangan (`src/engine/palette.ts`),
  `stain.he` kelganda ustidan yoziladi. Screenshot: `docs/qa/CL-0-*.png`.
- 2026-12-10 — ✅ CX-1 master'da (`f6be7f0`, merge --no-ff): 9 ta `content/eye/*.json` (95/95 id, 386 fakt), `quiz.json` (95 savol),
  `scripts/validate-content.mjs`. tsc + build + validator 0 xato. To'xtayevdan 5/5 va xalqaro 3/3 fakt to'g'ri, 7 ta `diff` To'xtayev betida
  tasdiqlandi. Kichik keyingi ishlar (xorioideya `diff` soni, shablon `note_uz`, umumiy `extra` faktlar) CX-2 bilan birga: `docs/handoff/CX-1.md`.
- 2026-12-10 — 🔧 AG-0 qaytarildi (`2efd3c6`): litsenziya va yaxlitlik toza (93 embed / 109 link, ND embed yo'q), lekin ~30 embed kesim emas
  (OCT/render, chizmalar `HE` deb belgilangan, 2 patologiya me'yor sifatida, grafikli figura panellari). Aniq `id` ro'yxati: `docs/handoff/AG-0-review.md`.
- 2026-12-10 — ✅ CL-1a master'da: "Preparat (H&E)" — kesim yuzasi yon panelda virtual preparat sifatida (`src/engine/slide.ts`: kesimga
  perpendikulyar ortografik kamera faqat caps qatlamini off-screen chizadi; `slideShader.ts`: µm o'lchamli 13 xil H&E tekstura — kollagen
  tolalari, zich yadrolar, pigment, eritrotsitlar va h.k.; `src/ui/SlidePanel.tsx`: bosib tanlash, hover nomi, µm masshtab). H&E ranglari atlas
  129-rasmidan qayta o'lchandi (`palette.ts`). **CX/AG uchun:** `stain.he` dagi CL-0 standart ranglari "sinf rangi" deb o'qiladi; boshqa rang
  kerak bo'lsagina o'z hex'ingizni yozing. Sahnada qavatlar yopiq (watertight) bo'lsa, preparat to'g'ri chiqadi. Screenshot: `docs/qa/CL-1-*`.
- 2026-12-10 — ✅ CX-2 master'da (`460bb65`, merge --no-ff): `S0-bulbus` (meridional kesma, 23,7 mm, o'lchamlar etalonga mos) va `S1-cornea`
  (5 qavat 535 mkm, limb, suvsimon suyuqlik va glaukoma animatsiyalari). tsc + build + validator 0 xato. **CX-3 boshida majburiy:** limb/burchak
  sxemasi aralash masshtabda (rangdor parda, kiprikli tana, periferik shox parda 3–8 baravar kichik) va CX-1 dagi 4 ta kontent ishi: `docs/handoff/CX-2.md`.
  CX: CX-3 branchiga `git merge origin/master` qiling.
- 2026-12-14 — ✅ CX-3 master'da (`21bd974`, merge --no-ff): `S1-uvea` (iris 12 mm / ~400 mkm, 5 qavat; xorioideya 285 mkm, Brux 3 mkm;
  qorachiq animatsiyalari) va `S1-lens` (9,4 × 4,0 mm, yadro kamonlari, akkomodatsiya). Limb endi bitta 10 mkm birlikda. tsc + build + validator
  0 xato; To'xtayev qiymatlari matnda tasdiqlandi. Ko'rik: `docs/handoff/CX-3.md`. Yakuniy muddat seshanba 15-dek kechqurunga ko'chdi.
- 2026-12-14 — ✅ AG-1 master'da (`3191499`, merge --no-ff): `S2-retina` ⭐ — 10 qavat parafoveal proporsiyada (jami 325 mkm, bo'shliqsiz),
  7 hujayra turi + RPE + tomirlar, vertikal yo'l va konvergensiya animatsiyalari. tsc + build + validator 0 xato, konsol toza; H&E preparat atlas
  131-rasmga mos. Kichik ish AG-2 ga: animatsiya/sahna nomlarini qisqartirish. Ko'rik: `docs/handoff/AG-1.md`.
- 2026-12-14 — Qayta taqsimlash: S3-photoreceptor AG-2 dan **CX-5** ga o'tdi (AG: AG-0 2-ko'rik + fovea). AG-0 2-ko'rik (🔧, A–D):
  `docs/handoff/AG-0-review.md`.
- 2026-12-14 — ✅ CX-4 master'da (`c68c126`, merge --no-ff): `S1-adnexa` (qovoq sagittal bloki: tarzus 8 mm, Meybomiy 6,9 mm; ko'z yoshi bezi
  va drenaj) va `S0-development` (3 bosqichli slayder, sxematik). tsc + build + validator 0 xato, konsol toza. Ko'rik: `docs/handoff/CX-4.md`.
- 2026-12-14 — ✅ CL-1b master'da: Inspector'da "Haqiqiy kesimlar" (`src/ui/MicroGallery.tsx`: embed eskizlari H&E → boshqa bo'yoq → sxema
  tartibida, odam → hayvon; link kartalari, WSI belgisi, To'xtayev/atlas rasm havolalari; tuzilmada rasm bo'lmasa ota tuzilmaniki), to'liq ekran
  ko'ruvchi (`MicroViewer.tsx`: zoom, surish, ←/→, muallif va litsenziya), preparat panelida **Solishtirish** (virtual preparat | haqiqiy H&E kesim)
  va preparatni zoom/surish (`slide.ts`, 60× gacha — iris 400 mkm qavatlari endi ko'rinadi). AG-0 ma'lumoti bilan sinaldi (commitga kirmagan).
  Screenshot: `docs/qa/CL-1b-*`.
- 2026-12-14 — ✅ AG-0 master'da (`4309e3c`, merge --no-ff, 3-ko'rikdan keyin): `content/micrographs.json` 263 yozuv (91 embed — 78 haqiqiy
  mikrofoto/EM + 13 belgilangan chizma; 172 link, 17 WSI), `public/micro/`, `ATTRIBUTION.md`. Ikkala validator 0 xato, ND yo'q, kasallik modellari
  tozalangan, fovea'da 4 ta haqiqiy kesim. CL: galereyada faqat "Sxematik…" izohli rasmlar chizma deb belgilanadi, boshqa `other` — "Boshqa usul".
- 2026-12-14 — ✅ AG-2 master'da (`7c8088e`, merge --no-ff): `S2-fovea` (fovea 1,5 mm, foveolada faqat kolbachalar, FAZ, disk 1,76 × 1,92 mm,
  lamina 400 mkm, yorug'lik animatsiyasi; 122k uchburchak) va `S2-retina` nomlari qisqartirildi (telefonda panel muammosi yopildi). To'xtayev
  410–411 da 5/5 fakt. Kichik: preparatda disk ostida ~30 mkm oq chiziq. Ko'rik: `docs/handoff/AG-2.md`.
- 2026-12-14 — ✅ CX-5 master'da (`d79fa75`, merge --no-ff): `S3-photoreceptor` (tayoqcha + kolbacha + RPE, 3 animatsiya; 31k uchburchak).
  9 ta To'xtayev iqtibosi o'sha betlarda, xalqaro 3/3. Kichik: Real rejimida izoh pedikulani yopadi (`frame`). Ko'rik: `docs/handoff/CX-5.md`.
  Endi 9/9 sahna master'da.
- 2026-12-14 — ✅ CL-2 master'da: **Viktorina** (`src/ui/Quiz.tsx`, `src/content/quiz.ts`): "Shu sahna" / "Hamma mavzular", 10 savol;
  `mcq` va `he-slide` (`quiz.json`; H&E savolda rejim + kesim avtomatik), `order-layers` (↑/↓), `identify-3d` sahnadagi tuzilmalardan ish paytida
  yasaladi (`quiz.json` ga tegilmadi); savol ochiq turganda nomlar yashiriladi (hover, breadcrumb, Inspector); javobdan keyin izoh + manba chipi,
  oxirida ball va xatolar. **Manbalar farqi** (`DiffPanel.tsx`): 7 ta `diff[]`, kartadan sahnaga o'tish. **Demo** (`DemoTour.tsx`, ~58 s, 6 qadam:
  bulbus → cornea H&E → retina yo'li → fovea → fototransduksiya → viktorina; izohlar To'xtayev 386, 388, 401, 405, 407–408, 410–411 da tekshirildi).
  Breadcrumb uzun yo'lda "… › oxirgi ikkitasi" ga qisqaradi (ochiq muammo yopildi). Telefonda viktorina pastki varaq, asboblar sahna menyusida.
  Screenshot: `docs/qa/CL-2-*`.
- 2026-12-14 — ✅ CL-3 master'da (`0db284d`) va **sayt jonli: https://quarksci.github.io/organum-visus/** (Pages `build_type=workflow` gh api
  bilan yoqildi; build + deploy ✅). Jonli saytda tekshirildi: fovea H&E preparati, mikrofotolar `/organum-visus/micro/` dan (6/6 yuklandi),
  viktorina, konsol toza. **Audit** (`docs/qa/AUDIT.md`): validatorlar 0 xato; urug' 20261215 bilan To'xtayevdan 20/20 (iqtibos o'z betida) va
  Ross'dan 10/10 ✅, 54 Ross havolasida bet raqami yo'q — ❌ topilmadi. **QA** (`docs/qa/REPORT.md`, `CL-3-*.jpg`): 9/9 sahna, konsol 0 xato,
  eng og'iri S2-fovea H&E ~293k uchburchak; `order-layers` brauzerda ✅. Tuzatishlar: S2-fovea disk ostidagi oq chiziq (lamina −25 dan, kanal
  to'liq kenglikda), S3-photoreceptor `frame` (izoh pedikulani yopmaydi), fovea mikrofoto izohiga artefakt ko'chishi, pmc13504205 (CC BY)
  tepasidagi qora polosa qirqildi. README to'liq (imkoniyatlar, ishga tushirish, litsenziyalar, taqdimot rejasi).
- 2026-12-14 — ✅ AG-3 (vizual QA) CL tomonidan yopildi: telefon 390 × 844, iPad 820 × 1180 va 1180 × 820 (sensorli emulyatsiya), 9 sahna × Real/Sxema
  + 5 UI holati. Konsol 0, panellar ustma-ust 0, gorizontal skroll yo'q. **Engine tuzatildi:** tik ekranda 5 ta sahna yonidan kesilardi →
  `Engine.framePose()` desktop gorizontal qamrovini saqlaydi (desktop va sahna `frame` lari o'zgarmadi). Sensorli ekranda header/preparat/viktorina
  tugmalari 36 px; "Manbalar farqi" matni "(Ross 8e)". Sahnaga xos muammo yo'q → **CX va AG uchun ochiq vazifa yo'q.** Hamma vazifalar ✅.
- 2026-12-15 — ✅ AG-3 master'da (`29f245e`, merge --no-ff): AG o'zi Sxema (9/9), FPS (Apple M4 Metal, 9/9 sahna 60 fps), picking (229/229) va
  o'zbekcha matn auditini qo'shdi. `REPORT.md` konflikti ikkala bo'limni saqlab hal qilindi. Kamchilik: telefon kadrlarida kesilish "toza" deb
  belgilangan (CL `3b7d1df` da tuzatgan) — ko'rik: `docs/handoff/AG-3.md`. **Pack:** yangi chatlar uchun promptlar `docs/PROMPTS.md` da (CL; ixtiyoriy
  CX-6 va AG-4 — faqat hisobot). Majburiy vazifalar 100%.
- 2026-12-15 — ✅ S1-uvea standart kesim o'qi: X va Z solishtirildi (`docs/qa/CL-4-uvea-*.jpg`). X irisni radial kesadi, lekin faqat ~14× zoomda
  ko'rinadi va kiprikli tana + xorioideya bloklari preparatdan yo'qoladi → foydalanuvchi qarori: **Z qoladi**, kontrakt va kod o'zgarmadi
  (`docs/qa/REPORT.md` 1-kuzatuv yopildi). CX-6 va AG-4 hali push qilinmagan. Ochiq: haqiqiy iPhone/iPad'da tekshirish (foydalanuvchi).
- 2026-12-15 — ✅ CX-6 master'da (`529773d`, merge --no-ff): README va demo auditi, 65 qator (55 ✅, 10 ❌). CL hamma ❌ ni qayta tekshirdi —
  faktik xato yo'q, ifoda aniqligi; To'xtayevdan 6/6 iqtibos o'z betida. Tuzatildi (CL): README — 8 sahna masshtabli + taraqqiyot sxematik va bosqich
  nomlari ilovadagidek, 91 rasm = 78 mikrofoto/EM + 13 chizma, Solishtirish "haqiqiy mikrofoto (H&E birinchi)", taqdimotda qiyosiy da'vo o'rniga
  o'z ta'rifi, "imtihon faktida To'xtayev beti, qo'shimchada Ross bobi", litsenziya faqat joylangan rasmlar uchun; `DemoTour.tsx` izohi. AG-4 kutilmoqda.
- 2026-12-15 — ✅ AG-4 master'da (`f2de826`, merge --no-ff): jonli saytda 4 o'lcham, haqiqiy GPU — 0 konsol xatosi, S2-fovea H&E + kesim 60 fps,
  galereya 6/6, viktorina va demo ✅. Yagona ❌ (S2-fovea chap cheti keng ekranda kesiladi) tasdiqlandi; sabab sahna `frame` i (1280×760 da ham
  kesilardi) → CL tuzatdi: kamera 1,35× orqaga, nishon x 160→150 (`docs/qa/CL-4-fovea-frame.jpg`, 4 o'lcham + H&E + ⟳). **Hamma vazifalar ✅
  (ixtiyoriylar ham).** Ochiq: haqiqiy iPhone/iPad'da tekshirish (foydalanuvchi).
- 2026-12-21 — ✅ AG-5 master'da (merge --no-ff): RoomEnvironment PMREM + ACES (faqat Real), `MeshPhysicalMaterial` (clearcoat 0),
  yengil SSAO (`ao.ts`), `organic.ts` (organicSlab, curvedPatch, wavy, scatter2D, instanceCells, 6 hujayra geometriyasi), "Hujayralar" tugmasi,
  qavat qavslari, `CellViewer` + `src/cells/index.ts`, `_example` v2. CL: qamrov ✅, tsc + build + validator ✅ (95/112, 17 pending — CX-7),
  M4 GPU'da konsol 0, `_example` 147k uchburchak, S1-cornea H&E va S0-bulbus Sxema master bilan bir xil. Tuzatish (AG, AG-6 boshida): hujayra
  ko'ruvchida model oynaga sig'dirilmagan (~20%) va yon tomondan ko'rinadi; `_example` da hujayralar butun hajmda — 10.1.2 "oyna" yo'q.
  CX-7 A (`4addbcc`) CL tomonidan lokal tekshirildi (112/112, To'xtayev 5/5, xalqaro 2/3 — `ciliary-basal` noaniq), push kutilmoqda.
- 2026-12-21 — ✅ CX-7 A master'da (merge --no-ff, `4addbcc`): 17 id kontenti (wall, uvea, cornea), 10 yangi savol, dimensions.md. Codex muhitida
  github.com DNS yo'q → branch push qilinmadi, CL lokal klondan (`organum-visus-cx/CX-7-work`) oldi. Qamrov ✅ (registry'da faqat `pending` va `tox`),
  tsc + build ✅, validator 112/112, 0 pending, 105 savol; To'xtayev 5/5 (387, 396, 398-betlar), xalqaro 3/3 — `ciliary-basal` 3-fakti CL tuzatdi
  ("Brux membranasiga (bazal kompleks) davom etadi"). B qism (14 hujayra modeli) Codex'da lokal davom etadi, CL lokal papkadan oladi.
- 2026-12-21 — ✅ CX-7 B master'da (merge --no-ff, lokal `5231825`, push yo'q — Codex'da DNS): 14 hujayra modeli `src/cells/*.ts`, kontakt varaq
  `docs/qa/CX-7-cells.jpg`. CL: qamrov ✅, tsc + build ✅, validator 112/112, AG-6 bilan birga konfliktsiz. Kichik (CX-8/CX-10 da): `lens-fibers` olti
  burchakli kesim ko'rinmaydi, `cornea-epi-wing` qanotlari ellips, 6 modelda `size` bo'sh.
- 2026-12-21 — 🔧 AG-6 qaytarildi (`origin/ag/AG-6`, `a34f5cc`): AG-5 tuzatishlari, 7 hujayra modeli, organik qavatlar, 1–10 qavslar, H&E ✅; M4 GPU'da
  10/10 sahna, konsol 0, S2-retina 154k. ❌ hujayralar hali muntazam katak (`for … += 22`, Poisson yo'q), zich binafsha yadro qatorlari yo'q;
  qavslarda raqam ikki marta ("1 1. Pigmentli qavat"). Ro'yxat: `docs/handoff/AG-6-review.md`. Foydalanuvchi qarori: yangi **"Rangli"** ko'rinish
  rejimi (atlas illyustratsiyasi ranglari) qo'shiladi — CL kontrakt, AG palitra/material.
- 2026-12-22 — ✅ "Rangli" rejimi kontrakti (CL): `ViewMode` + `'atlas'`, header'da 4-tugma, Inspector yorlig'i; ranglar AG-8 gacha Real bilan bir xil.
  M4 GPU'da 9/9 sahna, konsol 0. To'rtinchi tugma telefonda header'ni toshirardi → ≤ 430 px da tugmalar ixchamlashtirildi (360–1110 px, uz/en ✅).
  Yangi vazifa: **AG-8** (palitra, material, hujayra ko'ruvchi).
- 2026-12-22 — ✅ AG-6 master'da (`7fd6dbe`, merge --no-ff): S2-retina Poisson-disk, zich ONL (9) / INL (5) / GCL (2) qatorlari, 7 hujayra modeli, qavslar,
  telefon. CL: 5/5 band ✅, tsc + build + validator ✅, 10 sahna × 4 rejim konsol 0, 61 fps, S2-retina 137k. CL tuzatdi: S3 da 5–6-qavs chegaralari
  (akson perikarionga kirib qolgan edi); qavs raqami endi To'xtayev raqami (S2-fovea: 9, 8, 6, 4, 1; xorioideya/sklera — bosh harf).
  Ochiq (AG-8 boshida): AO nuqtali to'ri (AG-5 dan beri master'da, CL o'tkazib yuborgan), H&E kesimida yadrolar ichi bo'sh.
- 2026-12-22 — 🔧 CX-8 qaytarildi (lokal `c85a0cb`, push yo'q): trabekula plastinkasi Shlemm kanali ichida, animatsiyada masshtab 0,215 (chizg'ich
  noto'g'ri), hujayralar oynasi preparatda oq to'rtburchak, epiteliy siyrak, screenshotlarni CL oladi. Ro'yxat: `docs/handoff/CX-8-review.md`.
  ✅ Engine (CL): preparatda yashirin guruh bosilmaydi va kadrga kirmaydi, kesimdan keyin yoqilgan hujayralar qopqog'i ko'rinadi. 10 sahna × Z/X ×
  hujayra yoqilgan/o'chirilgan = 40 holatda bosilgan nom rasm bilan solishtirildi, konsol 0, 60 fps. Oldin S2-retina'da ham yashirin
  hujayralar bosilardi. Kichik, eskidan: S0-bulbus, S1-lens, S3 da bir-biriga kirgan 3 juft shaklda 1–4 nuqta farq (CX-10 da shakllar ajratilsin).
- 2026-12-22 — ✅ AG-8 master'da (`152aa46`, merge --no-ff): "Rangli" palitrasi, AO nuqtali to'rsiz, S2-retina yadrolari kesimda yopiq. CL: 10 sahna × 4
  rejim konsol 0, ranglar tiklanadi, ~60 fps, AO DPR 1/2 da master bilan solishtirildi. CL tuzatdi: qirrali yadrolar → 64 uchburchakli shar;
  byudjet uchun engine kesimda faqat tekislikdagi nusxalarni chizadi (S2-retina H&E + kesim 286k); kesim slayderi `userData.altView` guruhni
  hisoblamaydi. 🔧 CX-8 2-ko'rik (lokal `c51c901`): asosiy 4 band ✅, 3 ta kichik band qoldi. CX-10 AG ga o'tkazildi (AG bo'sh, fayllari alohida).
- 2026-12-22 — ✅ CX-8 master'da (`cl/CX-8-yakun`, merge --no-ff): shox parda va limb qayta qurildi. Codex limiti tugagach yakunini CL qildi
  (`docs/handoff/CX-8-review.md`, 3-ko'rik): preparat nomlari 8/8, 60 fps, 10 sahnada regressiya yo'q. CX-9 ikkiga bo'lindi: `S1-wall` CL, `S1-uvea` Codex.
- 2026-12-22 — ✅ CX-9a master'da (`cl/CX-9a`, merge --no-ff): `S1-wall` — episkleradan fotoretseptorgacha 9 qavat, oziqlanish animatsiyasi,
  `userData.stain`. Nomlar 8/8, 60 fps, kesimda 298 782 uchburchak (chegara 300k — zaxira deyarli yo'q). Qayta taqsimlash: CX-9b, CX-10b — CX, CX-10a — AG.
- 2026-12-22 — ✅ Engine tuzatishi master'da (`cl/engine-uvea`, merge --no-ff): kiprikli tana qavatlariga to'qima sinfi, 14 tadan ko'p qavatda faqat
  raqamli yorliq, siyrak to'qima yadrolari orasi. 🔧 CX-9b (`ba84253`): kapillyar va rangdor parda tomirlari z=0 kesimga tushmaydi, hujayralar faqat
  kesim o'rtasida, mushak tutamlari kichik joyda. 🔧 CX-10a (`8e14e40`): nomlar va tezlik ✅; qovoq qavatlari orasida yoriq (bevel), Meybomiy
  atsinuslari yo'lga ulanmagan, siniq tomirlar. Ochiq (CL): preparatda `cells` naqshi kichik masshtabda yaxlit binafsha — AG-7 oldidan.
- 2026-12-22 — ✅ CX-9b master'da (`75e5064`, merge --no-ff, 3-ko'rik): `S1-uvea` — rangdor pardadan ora serrata gacha yaxlit 25° sektor, qorachiq
  animatsiyalari. Nomlar 8/8, 60 fps, kesimda 293 692 uchburchak (chegara 300k). Kichik qoldiq: markaziy kesimda kapillyarlar bitta chiziqda.
  Ochiq (CL): AO kesim yuzasini hisobga olmaydi, ichki soya kesimga tushadi. CX-10b (Codex, yangi chat) boshlanishi mumkin.
- 2026-12-23 — ✅ CX-10a master'da (`81c26a1` + CL tuzatishi `b1f52d4`, merge --no-ff, 2-ko'rik): `S0-bulbus` va `S1-adnexa` realizmi. Teskari
  o'ralgan uchburchaklar tuzatildi (qovoq chetidagi tirqish, ko'rinmagan Meybomiy yo'llari). 60 fps, kesimda ko'pi bilan 250 272 uchburchak.
  ✅ Engine (`7e3a7e2`): AO kesim yuzasini hisobga oladi, qopqoqlar scissor bilan cheklandi: 2x ekranda `S1-uvea` 25 → 60 fps.
  Qoldi: CX-10a-2 (AG) — to'r parda tomirlari diskdan bir dasta bo'lib pastga ketadi, arkadalar yo'li noto'g'ri.
- 2026-12-23 — ✅ CX-10a-2 master'da (`b97146d`, merge --no-ff): to'r parda tomirlari diskdan darrov tarqaladi, temporal arkadalar sariq dog'ni
  aylanib o'tadi (markazidan 1,5 mm). 60 fps, kesimda ko'pi bilan 251 172 uchburchak. Kichik qoldiq: yuqorida mayda shoxlar kesishadi.
- 2026-12-23 — ✅ Preparat naqshi master'da (`dd03844`, `cl/slide-naqsh`, merge --no-ff): `cells` va `dense` naqshlarida yadro bilan birga oralig'i
  ham kattalashadi, juda kichik masshtabda o'rtacha rang. Epiteliy va yadroli qavatlar endi yaxlit binafsha emas; nomlar 12/12 mos.
  Yuqoridagi ochiq (CL) `cells` bandi yopildi. AG-7 uchun: Meybomiy atsinuslari preparatda hali binafsharoq (aslida och, ko'piksimon).
- 2026-12-23 — ✅ CX-10b master'da (`2c4da12` + CL tuzatishi `c950acd`, merge --no-ff, 2-ko'rik): gavhar qayta qurildi — kapsula, old epiteliy
  (90 hujayra), yadro kamoni (102 yadro, atlas 127-rasm), olti burchakli tolalar, Sinn tolalari, akkomodatsiya. CL tolalar bo'lagini Z = 0 kesimdan
  chetga surdi. Nomlar 8/8, 60 fps, kesimda ko'pi bilan 276 894 uchburchak. Barcha qurish vazifalari tugadi, faqat AG-7 qoldi.
- 2026-12-23 — ✅ AG-7 hisoboti master'da (`970818c`, merge --no-ff; faqat hisobot va 15 rasm). CL qayta sinadi: gavhar animatsiyadan keyin
  qaytmaydi va 768 px da sahna nomi "…"siz kesiladi — tasdiqlandi; `S0-bulbus` telefonda kesilishi — aslida engine: oyna o'lchami o'zgarsa kamera
  qayta moslashmaydi (yangi ochilganda sig'adi). CL qo'shimcha topdi: animatsiya qo'lda to'xtatilsa ajratish rangi qoladi; preparat oynasi qavat
  nomlarini yopadi. Beshtasini CL `cl/ag7-fix` da tuzatadi. Tekshirilmagan: haqiqiy iPhone/iPad.
- 2026-12-23 — ✅ AG-7 tuzatishlari master'da (`cl/ag7-fix`, merge --no-ff): (1) `S1-lens` to'xtaganda/tugaganda 1,2 s da tinch shaklga qaytadi; (2) engine: oyna o'lchami
  o'zgarsa sahna qayta kadrlanadi, foydalanuvchi burgan ko'rinish saqlanadi; (3) animatsiya to'xtaganda ajratish rangi tozalanadi; (4) sahna nomi "…"
  bilan qisqaradi, 900 px gacha Viktorina/Manbalar farqi/Demo menyuda; (5) qavat nomlari preparat oynasining o'ng chetiga suriladi.
  `identify-3d` savollari (kodda tuziladi) 6 sahnada sinaldi: 24/24 to'g'ri. Kuzatuv: Real'da oq va yupqa tuzilmalarda (gavhar kapsulasi,
  rangdor parda epiteliysi) ajratish rangi xira — savolda qaysi tuzilma yoritilgani qiyin ko'rinadi (quyida tuzatildi).
- 2026-12-23 — ✅ Ajratish rangi master'da (`cl/ajratish`, merge --no-ff): yorug'lik qo'shish (emissive) o'rniga yoritilgan rang ko'kka bo'yaladi (`materials.ts` `setHighlight`),
  oq to'qimada ham ko'rinadi. H&E'da tus o'zgarmaydi, faqat ochartiriladi; Sxema/Rangli'da o'zi ko'k tuzilmalar ham ochartiriladi. O'lchov (10 sahna,
  4 rejim, ~145 tuzilma): Real'da xira ajratilganlar 109 → 15, o'rtacha farq 11 → 69; hech bir tuzilma sezilarli yomonlashmadi. Qolgan xiralar juda
  yupqa, kichik yoki shaffof (masalan, `ciliary-basal`, `camera-posterior`).
- 2026-12-23 — Oyna ostidagi nomlar (`cl/oyna-nomlar`): jonli saytda oynalar xiralashmas edi — `backdrop-filter` yonida `-webkit-` varianti ham
  yozilgani uchun build faqat `-webkit-` ni qoldirgan (Chrome uni tanimaydi). Endi faqat prefikssiz yoziladi, prefiksni build qo'shadi. Qavat nomlari
  ochiq oynadan chetda turadi, oyna orqasidagi qavatlarga nom chiqmaydi. Build versiyada tekshirildi (4 o'lcham). Ochiq (telefon): ma'lumot
  oynasi ochilganda model uning orqasida qoladi; `S1-uvea`da pastki tugmalar paneli oynaning quyi qismini yopadi.
- 2026-12-23 — ✅ v3 1-bosqich (`cl/bosqich1`, merge --no-ff; `cl/oyna-nomlar` ham birlashtirildi, foydalanuvchi "ha" dedi): `S0-development` qayta yozildi —
  3 ta almashadigan rasm o'rniga bitta uzluksiz shakl (22-kun → 7-hafta; To'xtayev s.384–386, 11.2–11.3-rasmlar): pufakcha botib qadah bo'ladi, plakod
  gavhar pufakchasiga aylanib ajraladi, tolalar bo'shliqni to'ldiradi; ▶ va bosqich tugmalari. Oraliq kunlar taxminiy (rasm yoshlari orasida interpolatsiya).
  Eski sahifa: sayt yangilangach fayl topilmasa sahifa bir marta o'zi yuklanadi (`src/lib/staleTab.ts`), yordam bermasa tushunarli xabar.
  "imtihon"/"qo'shimcha" belgilari va matnlari olib tashlandi (kontraktdagi `tier` qoldi), "Namuna" faqat dev'da.
  Tekshirildi: tsc, build, validator 112/112, build versiyada eski sahifa taqlidi (1 marta yuklanadi, aylanib qolmaydi), 60 fps, konsol 0.
- 2026-12-24 — ✅ AG-9 master'da (`61513a2` + CL `f33993b`, `4ed214d`, merge --no-ff, foydalanuvchi "ha" dedi): chap panel, yuqori va pastki panel,
  qidiruv, yorug' rejim. CL tuzatdi: telefonda ikki marta bosish (12/12), chap panel modelni yopishi, telefonda qavat raqamlari, kontrast; "Atlas" →
  "3D model", 41 ta takror eslatma va 149 ta qolip izoh. Tekshirildi: 10 sahna × 4 rejim × 2 mavzu konsol 0, ≤ 298k uchburchak, 60 fps, validator 112/112.
  Ochiq: 768 px da preparat + ma'lumot oynasi birga ochilsa bitta nom 4 px yopiladi; yorug' rejimda gavhar och; haqiqiy iPhone/iPad (foydalanuvchi).
- 2026-12-24 — ✅ Chap panel nomlari master'da (`cl/panel-kodlar` `b1f5172`, merge --no-ff, foydalanuvchi "ha" dedi): "S2-retina" kabi ichki kodlar olindi,
  uzun sahna nomi kesilmaydi, ikkinchi qatorga o'tadi. Tekshirildi: 4 o'lcham, konsol 0, tsc, build, validator 112/112.
- 2026-12-24 — ✅ Pastki panel va oq fon master'da (`cl/pastki-panel` `083c698`, merge --no-ff, foydalanuvchi "ha" dedi): asosiy qator hamma sahnada bir xil,
  sozlama (kesim, ajratish, animatsiyalar) ustidagi kichik qatorda, telefonda doim 2 qator. **Standart fon endi oq**; tanlangan fon saqlanadi. Oq fonda Real'da
  gavhar to'qroq (`REAL_LIGHT`, `palette.ts`), qora fon o'zgarmadi. Tekshirildi: 10 sahna × 4 o'lcham × 2 fon ustma-ust 0, konsol 0, 60 fps.
- 2026-12-24 — ✅ CX-11a master'da (`cl/cx11a` `c1d18c6` Codex ishi + `fc11eee` CL tuzatishlari, merge --no-ff, foydalanuvchi "ha" dedi): tayoqcha va kolbachaning
  ichki tuzilishi, 6 yangi hujayra modeli, `rod` va `cone` yangilandi. CL tuzatdi: kesimda qobiq yo'qolmaydi (**shaffoflik 0.5 dan past bo'lsa kesim yuzasi
  chizilmaydi**, `caps.ts`), 88 disk, yadro bo'yog'i, yonma-yon modellarda nomlar. Tekshirildi: 4 rejim × 2 fon × kesim, 8 model, 3 animatsiya, 4 o'lcham,
  konsol 0, 60 fps, ≤ 187k uchburchak, tsc, build, validator 112/112.
- 2026-12-24 — ✅ CX-11b master'da (`cl/cx11b` `2c48a90` Codex ishi + `e4072dc` CL tuzatishlari, merge --no-ff, foydalanuvchi "ha" dedi): 12 yangi hujayra modeli
  (limb, rangdor parda, kiprikli tana, qovoq, ko'z yoshi bezi). CL: `S1-adnexa` sahnasi avvalgidek qoldi, bez kesimida yadrolar qo'shildi (odatiy kesim z ≈ 0.67,
  0 emas); hujayra oynasida ko'p nusxali qism chizig'i o'z joyida. Tekshirildi: 39 model, 4 rejim × 2 fon × kesim, 4 o'lcham, konsol 0, 56–61 fps, tsc, build,
  validator 112/112.
- 2026-12-24 — ✅ Yakuniy tuzatishlar va qayta tekshiruv master'da (`cl/yakun` `713ced4`, merge --no-ff, foydalanuvchi "ha" dedi). **Odatiy kesim** `S0-bulbus`, `S2-fovea`,
  `S0-development` da ochiq yuzaning o'zidan o'tadi (`userData.cutBox`): gavhar, shox parda va ko'ruv nervi endi yo'qolmaydi. Telefonda hujayra yorliqlari modelni yopmaydi,
  bezlar H&E'da och, taraqqiyot ranglari farqlanadi. Tekshirildi: 160 sahna holati, 39 model × 3 til, 4 o'lcham, konsol 0, 60–61 fps, 8 fakt. Hisobot:
  `docs/qa/CL-yakun.md`. Qoldi: haqiqiy iPhone/iPad (foydalanuvchi).
- 2026-12-24 — ✅ Registry: `S0-development` nomidan "(ixtiyoriy, vaqt qolsa)" olib tashlandi (foydalanuvchi rozi bo'ldi). Id'lar o'zgarmadi.

---

## 9. Bir martalik sozlash (foydalanuvchi)

```bash
cd ~/Documents/Loyihalar/organum-visus && bash setup.sh
```
Skript: git init → birinchi commit → GitHub repo (`gh` bo'lsa) → ikkita worktree (`-ag`, `-cx`) va boshlang'ich
branchlar (`ag/AG-0`, `cx/CX-1`).

---

## 10. v2 — professional ko'rinish va hujayra darajasi (2026-12-21 dan)

**Nega.** v1 kafedra mudiriga ko'rsatildi va ma'qullandi. Mudirning talabi: (1) shakllar reallikka yaqin bo'lsin — hozir hamma narsa
tekis plita, chegaralar sodda; (2) **hujayra darajasi**: har bir qavatda hujayralar ko'rinsin (shakli, yadrosi, joylashuvi; ichki
organellalar faqat asosiylari), bitta hujayrani bosganda u kattalashib, qismlari nomlari bilan chiqsin (atlas "inset" uslubi);
(3) **barcha qavatlar**: sklera (episklera, xususiy modda, qo'ng'ir plastinka), xorioideya (4), kiprikli tana (mushak 3 yo'nalish,
tomirli qavat, bazal plastinka, pigmentli/pigmentsiz epiteliy), kiprikli o'simtalar, shox parda (5 qavat va hujayralari).
"Tomirli parda" sahnasi hozir tushunarsiz, shox parda xunuk — ikkalasi **qaytadan** quriladi.

**Yuklama:** CX ~50% · AG ~35% · CL ~15% (CL: kontrakt, tekshiruv, birlashtirish). Muddat: foydalanuvchi belgilaydi.

### 10.1 Sifat mezoni (hamma v2 vazifalar uchun — tekshiruvda shu ro'yxat bilan baholanadi)
1. **Tekis plita yo'q.** Har bir qavat chegarasi past chastotali to'lqin bilan siljigan sirt (amplituda qavat qalinligining 3–10%),
   qavat qalinligi joydan joyga ±10% o'zgaradi, blok qirralari yumaloq (bevel). Umumiy yordamchi: `src/engine/organic.ts` (AG-5).
2. **Hujayralar haqiqiy o'lchamda va zichlikda** (`docs/research/dimensions.md` + To'xtayev; yo'q bo'lsa handoff'da manbasi bilan).
   InstancedMesh (tur bo'yicha bitta + yadrolar alohida), har nusxada ±15% o'lcham, burilish, Poisson-disk joylashuv — "katak"
   qatorlar emas. Ko'p hujayrali qavatlarda hujayralar **kesim yuzasi yaqinidagi "oyna"da** (masalan 300 × 300 mkm), qolgan
   qism to'qima sirti (byudjet uchun). Ikkinchi, odatda yashirin ko'rinish (boshqa o'lchamda) — root'ning bevosita bolasi,
   `userData.altView = true`: kesim slayderi uni hisobga olmaydi. Kesim boshqa tuzilma bo'yog'ini olsin desang (tomir ichidagi qon): `userData.stain = <sid>`, nomi `sid` bo'yicha qoladi. Hujayra meshlari: `userData.cellLayer = true` va `userData.sid = <hujayra turi id>`.
3. **Ranglar:** Real rejim — tirik to'qimaga yaqin yumshoq ranglar; H&E — atlas etaloni (`palette.ts`); Sxema — o'zgarmaydi.
   Material faqat `ctx.material(sid)` (yoki AG-5 dagi `organic` variantlari), `clearcoat: 0`.
4. **Qavat qavslari:** `SceneModule.layers` (kontrakt) — atlasdagidek raqamlangan qavslar, kesim yuzasi yonida.
5. **Hujayra modeli** har bir asosiy hujayra turi uchun: `src/cells/<sid>.ts` (`CellModel`, kontrakt), qismlari nomlari bilan.
6. **Unumdorlik:** sahna ≤ 300k uchburchak (instancing bilan), Apple M4'da ≥ 50 fps, telefonda kadrga sig'adi.
7. **Aniqlik avvalgidek:** yangi faktlar To'xtayev iqtibosi bilan; Ross/Junqueira — faqat bob. Shakl va o'lcham manbasi handoff'da.
8. **Tekshirilmagan = tayyor emas:** har vazifada 4–6 screenshot (Real, H&E + kesim, Hujayralar yoqilgan, hujayra ko'ruvchi),
   `docs/qa/<id>-*.jpg` (JPEG ≤ 300 KB).

### 10.2 Vazifalar

#### CL-5 — v2 kontrakt va registry ✅ (2026-12-21)
`src/contract.ts`: `SceneId` + `'S1-wall'`; `SceneCtx.cells()` / `onCells()` (engine va store'da ulangan: `userData.cellLayer`
obyektlari "Hujayralar" holatiga qarab ko'rinadi, `__ov.getState().setCells(true|false)`); `SceneModule.layers`; `CellPart`,
`CellCtx`, `CellModel`. `content/registry.json`: 112 id (17 yangi, `pending: "CX-7"`), yangi sahna **`S1-wall`** (ko'z devori:
sklera + xorioideya + RPE); xorioideya id'lari (5) `S1-uvea` dan `S1-wall` ga ko'chdi, kontenti `content/eye/wall.json` da.
Validator: id soni qat'iy emas, `pending` id'lar qamrov va viktorina talabidan ozod.

#### AG-5 — Vizual poydevor (engine realizmi, organik qavatlar, hujayra ko'ruvchi)   · Bog'liq: CL-5 · **birinchi, ~1 kun**
- **Yorug'lik va materiallar** (`src/engine/Engine.ts` faqat render/yorug'lik qismi, `src/engine/materials.ts` yoki shunga o'xshash):
  `RoomEnvironment` PMREM, ACES tone mapping + sRGB, yumshoq kalit yorug'lik + rim, SSAO yoki N8AO (yengil, sozlanadigan),
  Real rejimda to'qima materiali: `MeshPhysicalMaterial` (roughness 0.5–0.75, sheen, ozgina subsurface ko'rinishi — transmission
  emas), protsedural normal shovqin. H&E va Sxema rejimlari va kesim qopqog'i (caps) buzilmasin.
- **`src/engine/organic.ts`** (CX shundan foydalanadi): `organicSlab({ w, d, top(x,z), bottom(x,z), bevel, seg })` — ikki sirt
  orasidagi yopiq (watertight) qavat; `wavy(amp, freq, seed)` sirt funksiyalari; `curvedPatch(R, …)` (sfera bo'lagidagi qavat);
  `scatter2D` (Poisson-disk), `instanceCells(geo, points, jitter)`; hujayra geometriya bo'laklari (yassi, kubsimon, ustunsimon,
  ko'pburchakli prizma, duksimon, o'simtali yulduz) — hammasi yadro bilan.
- **"Hujayralar" tugmasi** (header yoki pastki panel, 3 tilda) va **hujayra ko'ruvchi** `src/ui/CellViewer.tsx` + `src/cells/index.ts`
  (`import.meta.glob('./*.ts')`, `CellModel` ni sid bo'yicha topadi): tanlangan sid uchun model bo'lsa, Inspector'da
  "Hujayrani ko'rish" → alohida kichik 3D oyna (o'z sahnasi, aylantirish, qismlarga yorliq chiziqlari, qism ustiga kelganda nomi).
- **Qavat qavslari** (`SceneModule.layers` → raqamlangan qavslar + nomlar ro'yxati, bosilsa o'sha qavat tanlanadi).
- **`src/scenes/_example`** ni v2 namunasiga aylantir: organik 3 qavat + hujayralar oynasi + `layers` + bitta `src/cells/_example.ts`.
- **Tayyor mezoni:** 9 sahna eski ko'rinishda ishlaydi (regressiya yo'q, konsol 0), namunaviy sahna va hujayra ko'ruvchi ishlaydi,
  FPS o'lchandi, screenshotlar. **Tegadigan fayllar:** `src/engine/**`, `src/ui/**`, `src/store/useOV.ts`, `src/cells/index.ts`,
  `src/cells/_example.ts`, `src/scenes/_example/**`, `docs/qa/AG-5*`, `docs/handoff/AG-5.md`. Kontraktga tegilmaydi.

#### CX-7 — v2 kontenti va hujayra modellari   · Bog'liq: CL-5 (A qism darhol), AG-5 (B qism)
- **A (darhol):** 17 ta `pending` id uchun kontent (`content/eye/*.json`: sklera qavatlari va xorioideya → `wall.json`, kiprikli
  tana → `uvea.json`, shox parda → `cornea.json`) — To'xtayev 387, 395–399, 389 va boshqa betlardan iqtibos; To'xtayevda yo'q
  bo'lsa `tier: 'extra'` (Ross 8e, Ch 24). Registry'da **faqat** `pending` belgisini olib tashlash va `tox` betlarini to'g'rilash
  ruxsat etiladi. `quiz.json`: sklera (3), kiprikli tana qavatlari, kiprikli mushak (3 yo'nalish) uchun `order-layers` va `mcq`,
  har yangi L1–L2 id uchun kamida 1 savol. `docs/research/dimensions.md`: yangi qavat va hujayralar o'lchamlari (manbali).
- **B (AG-5 dan keyin, `git merge origin/master`):** hujayra modellari `src/cells/<sid>.ts` (`CellModel`): `cornea-epi-basal`
  (ustunsimon), `cornea-epi-wing` (qanotsimon), `cornea-epi-squam` (yassi, mikrovorsinkalar), `keratocyte` (yassi o'simtali),
  `cornea-endo` (olti burchakli yassi), `scleral-fibroblast`, `melanocyte-choroid` (o'simtali, melanosomalar),
  `ciliary-pig-epi`, `ciliary-npe`, `m-ciliaris` (silliq mushak hujayrasi, duksimon), `choriocap-endo` (fenestrali),
  `rpe-cell` (olti burchakli, apikal vorsinkalar, melanin), `lens-epi`, `lens-fibers` (olti burchakli kesimli lenta).
- **Tegadigan fayllar:** `content/**` (registry'da yuqoridagi cheklov bilan), `docs/research/dimensions.md`, `src/cells/*.ts`
  (`index.ts` va `_example.ts` dan tashqari), `docs/qa/CX-7*`, `docs/handoff/CX-7.md`.

#### CX-8 — Shox parda va limb (qayta qurish)   · Bog'liq: AG-5, CX-7
`src/scenes/S1-cornea/**`. Egri blok (sfera bo'lagi, R ≈ 7,8 mm), markaziy qalinlik 535 mkm, periferiyaga qalinlashadi.
Epiteliy 5–7 qavat (~50 mkm): bazal ustunsimon → 2–3 qanotsimon → 2–3 yassi (mikrovorsinkalar); Boumen (8–12 mkm, hujayrasiz
tolali); stroma — ko'rinadigan ~30 lamella, qo'shni lamellalarda tolalar yo'nalishi ortogonal, ular orasida yassi keratositlar;
Desement (8–10 mkm, gomogen); endoteliy — olti burchakli mozaika (~20 mkm, 5 mkm qalin). Limb: epiteliy qalinlashadi, ildiz
hujayralar bazal qavatda, Boumen tugaydi; trabekula to'ri (teshikli plastinkalar), Shlemm kanali (endoteliy bilan qoplangan
bo'shliq). Animatsiyalar saqlanadi. `layers` 1–5. Screenshotlar + FPS.

#### CX-9 — Tomirli parda: old qism (`S1-uvea`) va ko'z devori (`S1-wall`)   · Bog'liq: AG-5, CX-7 · **eng katta vazifa**
- `S1-uvea` (`src/scenes/S1-uvea/**`, qaytadan): butun halqa va "uchib yurgan" bloklar o'rniga **bitta yaxlit meridional bo'lak**
  (20–30° sektor) — rangdor parda → ildizi → kiprikli tana (kesimda uchburchak) → yassi qism → ora serrata; tashqarida sklera va
  limb, ichkarida ~70 kiprikli o'simta (taroqsimon bo'rtmalar, markazida fenestrali kapillyarlar, ikki qavat epiteliy), ulardan
  gavharga Sinn bog'lami tolalari (yarim shaffof), gavhar chetida. Rangdor parda 5 qavati va mushaklari; kiprikli mushak 3 yo'nalishi
  (meridional tashqarida, radial o'rtada, sirkulyar ichkarida — kesimda tolalar yo'nalishi ko'rinadi). Qorachiq animatsiyalari
  saqlanadi. `zoomTo`: xorioideya → `S1-wall`.
- `S1-wall` (`src/scenes/S1-wall/**`, yangi): ko'z devori bloki (~1,5 × 1,5 mm yuza): sklera (episklera — siyrak, tomirli;
  xususiy modda — chalkash kollagen tutamlari va fibroblastlar; qo'ng'ir plastinka — melanotsitlar), xorioideya (tomirlar usti
  plastinka — yupqa lamellalar va melanotsitlar; tomirli plastinka — katta va o'rta tomirlar, melanotsitlar; xoriokapillyar —
  bir qavat keng kapillyarlar; Brux 2–4 mkm), RPE (olti burchakli hujayralar, melanin), tepada fotoretseptor tashqi segmentlari
  (yarim shaffof) → `zoomTo` `S2-retina`. `layers` hammasi uchun. Atlas 129-rasm H&E preparatiga mos bo'lsin.
- `S0-bulbus` dagi `sclera` / `tunica-vasculosa` dan `zoomTo` → `S1-wall` (CX-10 bilan kelishib).

#### CX-10 — Ko'z olmasi, gavhar, qovoq: realizm   · Bog'liq: AG-5
**Bo'lindi (2026-12-22):** CX-10a — `S0-bulbus` + `S1-adnexa` (AG), CX-10b — `S1-lens` + `src/cells/lens-*.ts` (CX, CX-9b dan keyin).
`src/scenes/S0-bulbus/**`, `S1-lens/**`, `S1-adnexa/**`. Ko'z olmasi: silliq profil, sklera teksturasi, episkleral tomirlar,
ko'ruv nervi qobiqlari bilan, mushak paylarining kalta bo'laklari. Gavhar: kapsula, kubsimon epiteliy, ekvatorda yadro kamoni
(cho'zilayotgan hujayralar), tolalar olti burchakli kesimda qatorlashgan. Qovoq: haqiqiy profil, Meybomiy bezi atsinuslari,
kipriklar follikulalari bilan. Hujayralar oynasi har birida. `S0-development` o'zgarmaydi (sxematik).

#### AG-6 — To'r parda, fovea, fotoretseptor: hujayra darajasi   · Bog'liq: AG-5, CX-7 A
`src/scenes/S2-retina/**`, `S2-fovea/**`, `S3-photoreceptor/**`, `src/cells/` dagi to'r parda hujayralari (`rod`, `cone`,
`bipolar`, `horizontal`, `amacrine`, `ganglion`, `muller`). Uslub etaloni — foydalanuvchi bergan atlas illyustratsiyasi:
1–10 raqamli qavslar, zich binafsha yadro qatorlari (ONL, INL, GCL), organik hujayra shakllari; tayoqchani bosish → hujayra
ko'ruvchi (tashqi segment disklari, bog'lovchi kiprik, ichki segment mitoxondriyalari, yadro, tola, sinaptik tana). Fovea va
fotoretseptor sahnalari yangi materiallar bilan sayqallanadi.

#### AG-8 — "Rangli" rejimi: atlas illyustratsiyasi ranglari   · Bog'liq: AG-6 ✅
**Birinchi commit — tuzatishlar** (`docs/handoff/AG-6-review.md`, 2-ko'rik): (a) AO nuqtali to'ri: Real/Rangli'da sirtlarda katak-nuqta naqsh,
DPR 1 da aniq (`ao.ts`; AO o'chsa yo'qoladi) → blur yoki to'g'ri depth/bias, hamma sahnada silliq; (b) S2-retina kesimida `noCap` yadrolar ichi
bo'sh qobiq bo'lib ko'rinadi → kesilgan yadro yopiq ko'rinsin (byudjet ≤ 300k).

Kontrakt tayyor (CL): `ViewMode` = `'real' | 'atlas' | 'he' | 'schema'`, tugma "Rangli" (en "Atlas"). Hozir `'atlas'` Real ranglarini
ko'rsatadi (`palette.ts` → `TODO(AG-8)`), yorug'lik va AO Real bilan bir xil.
- `src/engine/palette.ts`: `ATLAS` — `StainClass` bo'yicha to'yingan, yumshoq ranglar (yadro binafsha, kollagen pushti, mushak qizg'ish,
  pigment qo'ng'ir, nerv lilac, membrana oqish-ko'k, qon qizil, suyuqlik och ko'k) + kerakli `sid` lar uchun `ATLAS_OVERRIDE`. Yonma-yon
  qavatlar bir-biridan aniq ajralsin (shox parda 5, to'r parda 10, ko'z devori qavatlari). H&E, Real va Sxema ranglari o'zgarmaydi.
- `src/engine/materials.ts`, `Engine.ts` (faqat `applyMode`): ACES ranglarni oqartirmasin (exposure / sheen / envMap `'atlas'` uchun alohida).
- `src/ui/CellViewer.tsx`: hozir doim `'real'` — `'atlas'` tanlangan bo'lsa shu rejim ranglarida ochilsin.
- **Tayyor mezoni:** hamma sahna × Rangli konsol 0, 4 rejim almashganda eski ranglar tiklanadi, FPS ≥ 50; Real va Rangli yonma-yon
  screenshotlar (`docs/qa/AG-8-*.jpg`: shox parda, to'r parda, uvea, hujayra ko'ruvchi, 390×844).
- **Tegadigan fayllar:** `src/engine/palette.ts`, `src/engine/materials.ts`, `src/engine/Engine.ts`, `src/engine/ao.ts`, `src/ui/CellViewer.tsx`,
  `src/scenes/S2-retina/index.ts` (faqat (b) uchun),
  `docs/qa/AG-8*`, `docs/handoff/AG-8.md`. Kontrakt, Header va boshqa sahnalarga tegilmaydi.

#### AG-7 — v2 yakuniy QA   · Bog'liq: hammasi
Jonli saytda 10 sahna × (Real, H&E + kesim, Hujayralar, hujayra ko'ruvchi) × 4 o'lcham; FPS; konsol; 10.1 mezonlari bo'yicha
jadval. Faqat hisobot.
Ma'lum kichik qoldiqlar (jadvalga kiritilsin): Meybomiy atsinuslari H&E preparatda binafsharoq; `S0-bulbus` da tomir shoxlari yuqorida kesishadi;
`S1-lens` da kamon yadrolari Real'da xira va guruhlari orasida bo'shliq bor; Sinn tolalari 1,45–2,7 mm (manbada 1–1,5 mm), sxematik.

#### AG-9 — Panellar tartibi va yorug' rejim   · Bog'liq: yo'q (CX-11 bilan parallel)
Etalon: https://quarksci.github.io/neuro-atlas, kodi `/Users/apple/Documents/Loyihalar/neuro-atlas` (**faqat o'qish**: `src/ui/Header.tsx`,
`src/store/useAtlas.ts`, `src/index.css`, `src/scene/BrainScene.ts`dagi `light` fon va yorug'lik).
**So'z qoidasi (hamma vazifalar uchun):** NeuroAtlas'dan tartib va uslub olinadi, so'zlar emas. Har yozuv shu saytning vazifasidan kelib chiqadi.
Bu sayt "atlas" deb atalmaydi ("3D model"); "atlas" faqat kitob manbasi uchun ("📙 Atlas s.61"). Ekranga ichki eslatma, vazifa kodi (CX-1 va h.k.)
yoki bir qolipdagi takror gap chiqmaydi.
- **Chap panel**, yig'iladi: logo, sahnalar ro'yxati, joriy sahna qavatlari (`info.layers`; bosilsa tanlanadi). Telefonda ustiga ochiladi.
- **Yuqori o'rtada** bitta kalta panel: [chap panel | 3D model | O'rganish | qidiruv]. "O'rganish" ichida Viktorina va Manbalar farqi. Qidiruv:
  registry nomlari (uz/la/en), tanlansa sahnasi ochilib tuzilma ajratiladi. Sahna yo'li (breadcrumb) saqlanadi.
- **O'ngda** ko'rinishni tiklash va "⋯" menyu: Ko'rinish (Qora/Oq), Til (uz/la/en), Demo.
- **Pastda** bitta panel: [Real|Rangli|H&E|Sxema] [Kesish] [Ajratish] [Hujayralar] [animatsiyalar]. `S0-development` slideri uning ustida turadi.
- **Yorug' rejim**: `theme: 'dark' | 'light'` store'da, `ov:theme` da saqlanadi, standart — qora. Panellar, qavat nomlari, preparat, hujayra ko'ruvchi,
  viktorina va 3D fon/yorug'lik (4 rejimda). Oq to'qima (sklera, shox parda, gavhar) och fonda ham aniq ko'rinsin.
- **Telefon (390×844)**: ma'lumot oynasi ochilganda model yuqoridagi bo'sh joyga suriladi; pastki panel oynani yopmaydi (hozir `S1-uvea`da yopadi).
- **Tayyor mezoni:** 10 sahna × 2 mavzu × 4 rejim konsol 0; 1440, 1280, 768, 390 px da hech narsa ustma-ust tushmaydi; matn kontrasti ≥ 4,5:1; ≥ 50 fps;
  qora rejimda 3D ko'rinish o'zgarmaydi; viktorina, demo, kesim, hujayra ko'ruvchi ishlaydi. Screenshotlar `docs/qa/AG-9-*.jpg`.
- **Tegadigan fayllar:** `src/ui/**`, `src/App.tsx`, `src/index.css`, `src/store/useOV.ts`, `src/engine/Engine.ts` (faqat fon, yorug'lik, kadrlash),
  `src/scenes/S0-development/control.css`, `docs/qa/AG-9*`, `docs/handoff/AG-9.md`. Kontrakt, registry, boshqa sahnalar va `src/cells/**` ga tegilmaydi.

#### CX-11a — Tayoqcha va kolbacha ichi (`S3-photoreceptor`)   · Bog'liq: yo'q (AG-9 bilan parallel)
Tashqi segment: tayoqchada membranadan ajralgan disklar, kolbachada membrana bilan tutash burmalar; bog'lovchi kiprikcha (9 juft mikronaycha, bazal tanacha);
ichki segment: ellipsoidda zich mitoxondriyalar (kristalari bilan), mioidda EPT va Golji; perikarion: yadro, xromatin; sinaps: tayoqcha sferulasi va
kolbacha oyoqchasi, sinaptik lenta va pufakchalar. `rod.ts` va `cone.ts` hujayra modellari ham shunga mos.
Yo'q modellar: `rod-outer-segment`, `cone-outer-segment`, `connecting-cilium`, `inner-segment`, `photoreceptor-perikaryon`, `photoreceptor-synapse`.
Sahnadagi mayda tuzilmalar `userData.cellLayer`. Animatsiyalar saqlanadi. **Tayyor mezoni:** 10.1, kesimda organellalar ochiq ko'rinadi, ≤ 300k, ≥ 50 fps.
**Tegadigan fayllar:** `src/scenes/S3-photoreceptor/**`, `src/cells/rod.ts`, `cone.ts` va yuqoridagi 6 yangi fayl, `docs/qa/CX-11a*`, `docs/handoff/CX-11a.md`.

#### CX-11b — Modeli yo'q qolgan hujayralar   · Bog'liq: CX-11a
`src/cells/<sid>.ts`: `limbal-stem`, `melanocyte-iris`, `m-ciliaris-merid`, `m-ciliaris-radial`, `m-ciliaris-circ` (umumiy shakl yordamchidan, farqi — yo'nalishi),
`process-capillary` (fenestrali), `m-sphincter-pupillae`, `m-dilatator-pupillae` (mioepitelial), `iris-pig-epi`; keyin qovoq: `meibomian`, `conjunctiva`
(qadahsimon hujayra bilan), `glandula-lacrimalis`. `S1-adnexa` da shu hujayralar oynasi (`userData.cellLayer`). Yangi id kerak bo'lsa — handoff'da so'ra.
**Tayyor mezoni:** 10.1; ko'ruvchida har model ochiladi, qism nomlari 3 tilda, konsol 0. **Tegadigan fayllar:** yangi `src/cells/*.ts`,
`src/scenes/S1-adnexa/**`, `docs/qa/CX-11b*`, `docs/handoff/CX-11b.md`.

### 10.3 Taxta (v2)

| Vazifa | Holat |
|---|---|
| CL-5 kontrakt + registry | ✅ (2026-12-21) |
| AG-5 vizual poydevor | ✅ (2026-12-21; 2 ta kichik tuzatish AG-6 boshida — handoff) |
| CX-7 kontent + hujayra modellari | ✅ (2026-12-21) |
| CX-8 shox parda | ✅ (2026-12-22; yakunini CL qildi, `cl/CX-8-yakun`) |
| CX-9a ko'z devori (`S1-wall`) | ✅ (2026-12-22; CL qildi, `cl/CX-9a`) |
| CX-9b tomirli parda (`S1-uvea`) | ✅ (2026-12-22) |
| CX-10a bulbus, qovoq | ✅ (2026-12-23) |
| CX-10a-2 to'r parda tomirlari yo'li (`S0-bulbus`) | ✅ (2026-12-23) |
| CX-10b gavhar (`S1-lens`) | ✅ (2026-12-23) |
| AG-6 to'r parda hujayralari | ✅ (2026-12-22) |
| AG-8 "Rangli" rejimi + AO va kesim tuzatishi | ✅ (2026-12-22) |
| AG-7 yakuniy QA | ✅ (2026-12-23), 5 ta tuzatish va ajratish rangi ham master'da; qoldi: haqiqiy iPhone/iPad'da ko'rish (foydalanuvchi) |
| CL v3 1-bosqich: taraqqiyot slideri, eski sahifa, belgilar | ✅ (2026-12-23) |
| AG-9 panellar va yorug' rejim | ✅ (2026-12-24; CL tuzatishlari va so'zlar bilan) |
| CX-11a tayoqcha va kolbacha ichi | ✅ (2026-12-24) |
| CX-11b qolgan hujayra modellari | ✅ (2026-12-24) |
| CL yakuniy tuzatishlar va qayta tekshiruv | ✅ (2026-12-24); qoldi: haqiqiy iPhone/iPad'da ko'rish (foydalanuvchi) |

Navbat: **AG-5 ∥ CX-7 A** → CX-7 B → **CX-8 ∥ CX-9 ∥ AG-6** (CX-8 va CX-9 ketma-ket, bitta Codex chatida emas — har biri yangi chat)
→ AG-8 (AG-6 dan keyin) → CX-10 → AG-7. **2026-12-22 dan:** CX-9b (CX) ∥ CX-10a (AG) → CX-10b (CX) → AG-7. Vaqt yetmasa qisqartirish: CX-10 (qovoq) → CX-10 (gavhar) → AG-6 (fovea). **Shox parda, tomirli parda,
ko'z devori va to'r parda hujayralari qisqartirilmaydi.**
