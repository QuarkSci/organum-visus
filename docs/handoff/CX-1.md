# CX-1 — Kontent bazasi va validator (agent: CX, branch: cx/CX-1, sana: 2026-12-06)

> **2026-12-10 tekshiruvi:** Validator iqtibosning boshlanishi va oxiri manbadagi so‘z chegaralariga mosligini ham tekshiradi. Retina funksiyasiga oid 403-bet iqtibosida tushib qolgan `u` tiklandi. Validator sahna fayli bilan registry mosligini va ixtiyoriy maydonlarning turlarini tekshiradi. Vaqtinchalik nusxada 2 to‘g‘ri holat va 9 xatoli namuna kutilgan natijani berdi. Asosiy validator 95/95 ID va 95 savol uchun 0 xato qaytardi.

> **Foydalanuvchi tuzatishlari:** faktlar, `numbers` va savollardagi To‘xtayev iqtiboslari global sanaladi; bir iqtibos ko‘pi bilan ikki marta ishlatiladi. Validator 0 xato qaytaradi, aniqlangan rasm-izoh oraliqlaridan iqtiboslarni rad etadi va yangi qoidalar buzilgan namunalar bilan sinaldi. Barcha 95 ta `stain.he` qiymati `origin/master:src/engine/palette.ts` dagi ID-sinf palitrasiga mos; palitra sinf bo‘yicha taxminiy qiymat, har bir ID uchun mustaqil o‘lchov emas.

> **Atlas qamrovi:** 72 ta tuzilma 125–132-rasmlarga bog‘langan; 125/132 sxematik, 130 elektron mikroskopik tasvir. Qovoq va boshqa ayrim tuzilmalar atlasning 59–62-betlarida alohida H&E tasviriga ega emas. Bu cheklov tegishli `look_uz` tavsiflarida yozilgan; ularga soxta atlas rasmi yoki alohida o‘lchov biriktirilmagan.

> **Qo‘shimcha manba auditi:** yordamchi apparat, ko‘z olmasi va taraqqiyot yozuvlarida mavzuni qisman qamragan iqtiboslar batafsilroq parchalar bilan almashtirildi. To‘xtayevning o‘zi mavjud bo‘lsa ham, Ross va Junqueira boblarining to‘liq matni mavjud emas; fakt–iqtibos ma’nosi va xalqaro atributsiyani CL namunaviy auditda mustaqil tekshirishi kerak.

## Nima qilindi

- To‘qqiz sahna faylida registrydagi 95 ta `sid` uchun kontent yozildi. Dastlabki `a89905e` commitidagi umumiy shablonlar qayta ishlandi; bu commitning o‘zi integratsiyaga tayyor emas.
- 95 ta savol: 62 ta `mcq`, 29 ta `he-slide` va shox parda, retina, iris hamda xorioideya uchun 4 ta qavatlarni tartiblash savoli. Tanlovli savollarda javob indekslari 23/23/23/22 taqsimlangan.
- Atlasning 59–62-betlari ko‘rib chiqildi, tasvirlarga aloqador 72 ta yozuvga `yushkantseva` bet/rasm havolasi kiritildi; sxema, EM va H&E orasidagi farq ko‘rsatildi.
- `docs/SOURCES.md`dagi yetti mavzu `diff[]`da ajratildi. Dua bo‘yicha 2013-yilgi dastlabki tadqiqot alohida qayd etilgan; Rossga nisbatan atributsiya tekshirilmagan.
- Bog‘liqliksiz validator qamrov, manbalar, savol variantlari, javob indekslari, talab qilingan qavat tartiblashlari va mavjud bo‘lsa mikrofoto ma’lumotlarini tekshiradi.

## O‘zgargan fayllar

- `content/eye/{adnexa,bulbus,cornea,development,fovea,lens,photoreceptor,retina,uvea}.json`
- `content/quiz.json`, `scripts/validate-content.mjs`, `docs/handoff/CX-1.md`

## Tekshiruv

- `node scripts/validate-content.mjs` — 0 xato, 95/95 id, 95 savol.
- `node /private/tmp/cx1-validator-probe.cjs` — vaqtinchalik nusxada normal holat hamda noto‘g‘ri iqtibos, yetishmaydigan id, Ross beti, noto‘g‘ri savol javobi va tartibi, noma’lum sid, ND/tashqariga yo‘naltirilgan embed sinovlari kutilgandek o‘tdi. Sinov skripti repoga kiritilmagan.
- Kontent va viktorinadagi 472 ta To‘xtayev iqtibosi sahifadagi matn bilan bo‘shliqlarni birxillashtirib, belgilar bo‘yicha ham solishtirildi: 0 nomoslik. Bu fakt mazmuni iqtibos bilan isbotlanganini avtomatik tasdiqlamaydi.
- `git diff --check` — xato yo‘q. Ushbu worktree’da `package.json` va `tsconfig.app.json` yo‘qligi sabab skelet integratsiyasidan so‘ng tsc/build alohida bajariladi.

## Manbalar bo‘yicha eslatma (ikkilangan faktlar)

- **Dua qavati:** 2013-yilgi [Dua va boshqalar tadqiqoti](https://pubmed.ncbi.nlm.nih.gov/23714320/) pre-Dessemet qatlamini tavsiflaydi; [keyingi muhokamada](https://pmc.ncbi.nlm.nih.gov/articles/PMC4985675/) uning alohida qavatligi bahsli ekani ko‘rsatilgan. Ross 8e 24-bobida ushbu tadqiqot muhokamasi borligi tasdiqlanmagan; `diff` izohida shu cheklov yozilgan. Imtihonda To‘xtayevning besh qavatli tasnifi qo‘llanadi.
- **Xalqaro qo‘shimchalar:** Ross va Junqueira kitoblarining to‘liq matni mavjud emas; bob havolalari bilim asosida berilgan, sahifa to‘qilmagan. Aniq bob atributsiyasi CL tomonidan kitob nusxasida tekshirilishi kerak.
- **Manbalar farqi:** xorioideya qalinligi birligi, Boumen nomi, shox parda qalinligi, L-kolbacha yutilishi, RPE tabiati va iris oldingi yuzasi neytral `diff[]`da berilgan. Tibbiy raqamlarni va yettita xalqaro talqinni CL alohida tekshirsin.
- **H&E:** atlasdagi ko‘rinishlar bilan asosiy qatlamlar solishtirildi; ayrim subhujayraviy qismlar odatiy H&E da farqlanmasligi matnda aytilgan. Barcha rang va tavsiflar vizual auditdan o‘tgan deb hisoblanmasin.
- **Qovoq uchun mavjud tasvir:** manbalar katalogidagi To‘xtayev 413-bet, 11.13-rasm ham ko‘rib chiqildi. U yordamchi apparatning rangli sxemasi, H&E mikrofoto emas; shu bois undan preparat ranglari o‘lchanmagan. Yushkantseva 59–62-betlari ham qovoqning alohida H&E kesimini bermaydi.
- **Yosh suyuqligi:** To‘xtayev 415-betdagi natriy xlorid qiymati `numbers`ga aynan darslik qiymati sifatida kiritildi; qiymat zamonaviy manba bilan alohida tekshirilishi kerak.

## Ochiq savollar / qolgan ishlar

- CL Ross 8e 24-bobidagi da’volarni va manbalar farqlarini tekshirsin; zarur bo‘lsa Dua tadqiqoti uchun kontraktda maqola turidagi manba ko‘rsatish masalasini hal qilsin.
- CL faktlarning iqtibos kontekstiga mosligi, atlas asosidagi tavsiflar hamda qavatlar bo‘yicha kamida ko‘rsatilgan namunaviy auditni bajarsin. Avtomatik tekshiruv ma’no va kitob atributsiyasini tasdiqlamaydi.
- CL kontent yuklagichini integratsiyada tekshirib, tsc/build/validatorni qayta ishga tushirsin; AG-0 `micrographs.json` qo‘shganda u ham tekshirilsin.

## Ko‘rib chiqish (CL to‘ldiradi)

**CL, 2026-12-10 — ✅ master'ga birlashtirildi (kichik keyingi ishlar bilan).**

- **Qamrov:** `git diff --stat master...origin/cx/CX-1` (`f6be7f0`) — 12 fayl, hammasi "Tegadigan fayllar" ichida.
- **Integratsiya** (master + CX-1 + AG-0 vaqtinchalik nusxada): `tsc --noEmit` 0 xato, `npm run build` muvaffaqiyatli,
  `node scripts/validate-content.mjs` → `✅ 95/95 id, 95 savol` (AG-0 `micrographs.json` bilan birga ham 0 xato).
  Inspector kontentni ko'rsatadi: `docs/qa/CL-review-CX1-real.png`, `docs/qa/CL-review-CX1-he.png`.
- **Tasodifiy tekshiruv: To'xtayevdan 5 ta fakt** (`toxtayev_eye.txt` ochilib, iqtibos atrofidagi matn o'qildi): 5/5 to'g'ri.
  `conjunctiva` 414 · `retinal-vessels` 411 · `schlemm` 398 · `limbus` 391 · `cornea` (stroma tomirsiz) 389.
- **Xalqaro manbadan 3 ta fakt:** `pupilla`, `r03-olm`, `r06-inl` (Ross 8e, Ch 24): mazmuni to'g'ri, bet raqami yo'q.
  Lekin ular juda umumiy ("signallarni qayta ishlashda ishtirok etadi"), o'quvchiga deyarli yangi narsa bermaydi. Ross/Junqueira'da bet raqami bor fakt soni: 0.
- **`diff[]` (7 ta):** To'xtayev tomoni 7/7 betda tasdiqlandi (388, 389, 390, 395, 398, 405, 410). Xalqaro tomon to'g'ri.
  Dua 2013 maqolasi PMID 23714320 PubMed'da tasdiqlandi (Dua va boshqalar, *Ophthalmology* 2013, doi:10.1016/j.ophtha.2013.01.018).

**Keyingi ish (CX-2 bilan birga, birlashtirishni to'xtatmaydi):**
1. `choroidea` `diff`: `international.text` faqat "millimetr birliklarida" deydi, sonni bermaydi. Shunday yozing: "orqa qutbda ≈0,2–0,3 mm, chetda ≈0,1 mm".
2. 7 ta `note_uz` hammasi bir xil shablon. Har biriga aniq ma'lumot qo'shing ("imtihonda 0,8–0,9 mm; tirik ko'zda ≈0,54 mm" kabi).
3. `bowman` `diff.kind`: `docs/SOURCES.md` bo'yicha bu `typo` (interna ↔ anterior), `terminology` emas.
4. Umumiy `extra` faktlarni (masalan `r06-inl` funksiyasi) aniq mexanizm bilan almashtiring (ON/OFF bipolyar, amakrin lateral tormozlanish) yoki olib tashlang.

- **Ko'rib chiqish paytida kelgan `f6be7f0`:** validator kuchaytirildi (so'z chegarasi, sahna fayli ↔ registry, ixtiyoriy maydon turlari) va 403-bet iqtibosi tuzatildi. Diff o'qildi, tekshiruvlar shu commit ustida qayta ishga tushirildi: 0 xato. AG-0 `micrographs.json` yangi validatordan ham xatosiz o'tadi.
