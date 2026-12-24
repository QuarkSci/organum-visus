# CX-11b — Qolgan hujayra modellari (agent: CX, branch: cx/CX-11b, 2026-12-24)

## Nima qilindi

- 12 CellViewer modeli, barcha qismlari uz/la/en. `limbal-stem` — bazal tana, katta yadro/xromatin, bazal birikish; `melanocyte-iris` — tarmoqlangan o‘simtali stroma melanotsiti, melanosomalar.
- Kiprikli uch miotsit (`m-ciliaris-merid`, `m-ciliaris-radial`, `m-ciliaris-circ`) bir yordamchidan, yo‘nalishlari Y, qiya XY, Z. `m-sphincter-pupillae` shu duksimon, ko‘ndalang targ‘ilsiz shaklning tangensial X varianti; markaziy cho‘zinchoq yadro, myofilamentlar va zich tanachalar.
- `process-capillary` — haqiqiy ichidan o‘tuvchi fenestralar, diafragmalar, egri endotelial devor, yadro, uzluksiz bazal plastinka va lumen ichidagi ikki botiqli eritrotsitlar. Devorning burchak sektori ochiq ko‘rinish uchun kesib olingan, uning geometriyasi esa yopiq.
- `m-dilatator-pupillae` — pigmentli epitelial tana va radial bazal qisqaruvchi o‘simta; `iris-pig-epi` — pigmentli epitelial tana, yadro, melanosomalar va yon tutashuvlar.
- `meibomian` — chekkadagi bazal sebotsitlar, yirik yetilayotgan lipidli sebotsitlar va chiqaruv nayi; `conjunctiva` — bazal/yuza epiteliy va alohida qadahsimon hujayra (bazal yadro, apikal mutsin); `glandula-lacrimalis` — tor lumen atrofida piramidasimon seroz hujayralar, bazal yadrolar, apikal sekret donachalari, savatsimon mioepitelial hujayra.
- S1-adnexa: ko‘p joyga tarqalgan sxematik yadro nuqtalari o‘rniga 0.3 mm atrofidagi lokal mikroskopik oynalar. Z=0 va oldingi sagittal kesim yaqinida teri, kon’yunktiva (qadahsimon), mushak va tarzal fibroblast, Meybomiy sebotsitlari (lipidlar), ko‘z yoshi seroz/mioepitelial hujayralari (donacha va lumen) instanslar bilan. 19 detal meshi `userData.cellLayer = true`; mavjud `sid` va bo‘yoq fabrikasi ishlatildi.
- CX-11a ko‘rik saboqlari: barcha shaffof qobiqlar ≥0.5, CellViewer asosiy sferalari 28×18, yadro/xromatin egasi `sid` bo‘yog‘ida; hujayra yoki hujayra turi nomi qiyosiy detallar yorlig‘ida. Eozinofil sitoplazma uchun mavjud `palpebra` bo‘yog‘i, sekret uchun mavjud palitra; yangi sid/kontrakt yo‘q. Ko‘z yoshi stromasi 0.42 → 0.5, yirik ko‘z yoshi qopchasi sferalari 28×18.

## O‘zgargan fayllar

- Yangi: `src/cells/limbal-stem.ts`, `melanocyte-iris.ts`, `m-ciliaris-merid.ts`, `m-ciliaris-radial.ts`, `m-ciliaris-circ.ts`, `process-capillary.ts`, `m-sphincter-pupillae.ts`, `m-dilatator-pupillae.ts`, `iris-pig-epi.ts`, `meibomian.ts`, `conjunctiva.ts`, `glandula-lacrimalis.ts`.
- `src/scenes/S1-adnexa/cellGeometry.ts` (umumiy CellModel yordamchisi), `cells.ts` (lokal oynalar), `lacrimal.ts` (qobiq va katta sferalar).
- `docs/qa/CX-11b-geometry.mjs`, `docs/qa/CX-11b-browser.mjs`, ushbu handoff. Mavjud boshqa hujayra modellari, kontrakt, registry, AI.md, UI, engine, store va CX-7-work/ o‘zgarmadi.

## Tekshiruv

- `node docs/qa/CX-11b-geometry.mjs` o‘tdi: 12/12 model qurildi, barcha e’lon qilingan qismlar mavjud, uch tildagi nomlar, registr sid, yadro va xromatin bo‘yog‘i, opacity ≥0.5, markaz va 100 birlik masshtab. Har geometriya weld qilingan qirra juftlari va musbat signed volume bilan tekshirildi. Eski merged naylarda bir joyga to‘g‘ri kelgan qirralar mustaqil indeks komponentlariga ajratilib ham yopiq ekanligi tekshirildi.
- Fenestradan radial ray o‘tadi, uning yonidagi devorda to‘xtaydi; uchta miotsit yo‘nalishi bbox bilan tekshirildi. Modellar uchburchaklari: limbal 6 552, melanotsit 14 672, uch kiprikli miotsit va sfinkter 12 028 tadan, kapillyar 9 548, dilatator 7 136, iris pigment 14 776, Meybomiy 37 008, kon’yunktiva 30 016, ko‘z yoshi 20 608.
- S1-adnexa: kesimsiz **137 824** uchburchak (hujayralar yoqilgan); haqiqiy `Caps.sync()` yordamida X/Y/Z × 81 pozitsiya × 2 flip × cellLayer on/off maksimum **232 308**. Sfera/AABB interval hisobi bilan barcha kesim pozitsiyalari uchun konservativ chegara **286 430** (ikki stencil nusxasi + qopqoqlar bilan) ≤ 300 000.
- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` — muvaffaqiyatli (112/112 id, 0 pending, 105 savol). Vite katta asosiy chunk va Node Three CJS deprecation ogohlantirishi mavjud.
- **Vizual QA bloklandi**: Vite 127.0.0.1:3032 listen EPERM. Ishonchli FPS/konsol, har modelning ekrandagi ochilishi yoki 1px minimal detal o‘lchami, mobil kadr, 4–6 JPEG tasdiqlanmadi. Screenshotlar yasalmadi.
- CL uchun: `npm run dev -- --port 3032 --strictPort`, `node docs/qa/CX-11b-browser.mjs`: 4 rejim × ikki fon × kesim on/off, 3 soniyalik rAF FPS va WebGL render uchburchaklari, 12 model × ikki fon, konsol xatolari va 6 ta ≤300 KB JPEG. Skript sintaksisi tekshirildi, brauzerda bajarilmadi.

## Manbalar bo‘yicha eslatma

- `docs/research/dimensions.md` §3 va CX-7 qo‘shimcha jadvali: ≤12 mkm limb ildiz hujayrasi, DOI 10.1186/s12967-024-05603-y; To‘xtayev 391-bet limb sohasi. §4: iris, kiprikli tana, dilatatorning qisqaruvchi qavati 4–8 mkm (bu butun hujayra uzunligi emas).
- To‘xtayev 395–396: iris stromal pigmentli hujayralari, pigment epiteliysi va qorachiq mushaklari; 397: silliq miotsitlarning uch yo‘nalishi; 398: o‘simtalardagi fenestrali kapillyar; Yushkantseva 60-bet 128-rasm (to‘qima konteksti).
- To‘xtayev 412–414 va 11.13-rasm: qovoq qavatlari, ko‘ndalang-targ‘il mushak, tarsal biriktiruvchi to‘qima, golokrin Meybomiy bezlari, muguzlanmaydigan kon’yunktiva; 415: ko‘z yoshi seroz atsinar hujayralari, granula, bazal plastinka, mioepitelial qavat. `dimensions.md` §9 (qovoq, tarsus va bezlar).
- Ross 8e Ch 24 Eye / Junqueira 16e Ch 23 (faqat bob): mioepitelial dilatator, bazal ildiz hujayrasi, melanotsit o‘simtalari va pigment, fenestralar, qadahsimon hujayra, sekretor hujayralar. Himoyalangan manba matni yoki rasm ko‘chirilmadi; yangi Fact yo‘q.
- Aniq individual o‘lchami jadvalda yo‘q modellarga sun’iy mikrometr caption berilmadi. Oynadagi 0.1–0.4 sahna birligidagi hujayra diametrlari (10–40 mkm) morfologik taxminiy vakillik, aniq morfometriya yoki zichlik o‘lchovi emas. Normalizatsiyalangan model fenestralari, filamentlar, granula soni va yadro xromatini pedagogik ravishda yiriklashtirilgan. Kichik detalni 1px dan katta ko‘rish uchun sahnadagi lokal oynaga zoom kerak; CellViewer modeli alohida kattalashtirilgan. CL kadrda tekshiradi.
- Qovoqning mavjud umumiy anatomiyasi saqlandi; avvalgi yiriklashtirilgan seroz atsinus va yangi real masshtabga yaqin mikrooyna shu bir sahnada mavzuni turli darajada ko‘rsatadi.

## Ochiq savollar / qolgan ishlar

- CL vizual sifat, 12 modelning UI orqali ochilishi, Z=0 kesimida mayda yadrolarning kontrasti, fenestralar va epiteliyning o‘qilishi, qora/oq fon, 50+ FPS, konsol 0 va mobil 390 px kadrni tekshirsin. 4–6 real JPEG qo‘shilishi kerak; vazifa hozir faqat kod va geometriya bo‘yicha tekshirilgan.
- Agar qovoqning mikroskopik oyna navigatsiyasi uchun alohida zoom tugmasi kerak bo‘lsa, CL UI/engine darajasida hal qiladi (CX-11b ruxsat doirasidan tashqari).

- Git staging ham bloklandi: asosiy repodagi worktree `index.lock` yaratishda Operation not permitted. Commit/push bajarilmadi; fayllar `cx/CX-11b` worktree’ida (baza 2e78f9f). CL faqat yuqorida nomlangan fayllarni stage/commit/push qiladi; CX-7-work/ qo‘shilmaydi.

## Ko‘rib chiqish (CL to‘ldiradi)

2026-12-24, CL (`cl/cx11b`). Qamrov toza. 12 model qabul qilindi (To'xtayev 395–398, 412–415-betlarga mos).
- **`S1-adnexa` sahnasidagi o'zgarish olinmadi**, sahna `master` holatida: 0,3 mm oynalar odatiy ko'rinishda ko'rinmaydi, teri, kon'yunktiva va Meybomiy
  bezidagi yadrolar yo'qolgan edi, bez stromasining 0.5 shaffofligi kesimda atsinuslarni oqartirardi, ikki xil masshtabdagi atsinus yonma-yon turardi.
- CL qo'shdi: ko'z yoshi bezida kesilgan har bir seroz hujayraning yadrosi kesim tekisligida (z ≈ 0.67, 0 emas).
- `CellViewer.tsx`: ko'p nusxali qismda chiziq model markazini emas, qismning o'zini ko'rsatadi (39 modelning hammasi ko'rildi).
- Qism nomlari qisqartirildi (kesilib qolardi), dilatatordagi "4–8 mkm (pars contractilis)" olindi: bu qavat qalinligi, hujayra o'lchami emas.
- Geometriya testi sahna `master` holatiga moslandi.

Tekshirildi: 12 model ma'lumot oynasidan ochiladi, 4 rejim × 2 fon × kesim, 1440/1280/768/390, konsol 0, fps alohida (1440×900@2x) 10 sahnada 56–61 (eng pasti `S1-uvea` 56),
sahnada ko'pi bilan 243 790 uchburchak, tsc, build, validator 112/112.
