# CX-9b — Tomirli parda old qismi (agent: CX, branch: cx/CX-9b, 2026-12-22)

## Nima qilindi

- **(a), 5324ab1:** avvalgi butun iris halqasi o‘rniga 25° meridional sektor; olddan orqaga beshta qavat, tomirli stroma, 800 × 90 mkm sfinkter va 8 mkm dilatator. Sfinkter stromadagi ajratilgan hajm, dilatator pigment epiteliy oldidagi yupqa hajm. Iris ildizi siljimaydi. Yorug‘lik/qorong‘ilik animatsiyalari sektorni deformatsiyalaydi, stop/reset geometriyani va animatsiya boshlangan kamera pozitsiyasini tiklaydi.
- **(b), 84e244a:** shu ildizning umumiy yuzasidan uzluksiz meridional kiprikli tana. Skleraga yaqin meridional, o‘rta radial, ichki sirkulyar mushak zonalari, kesimdagi uzun/qiya/ko‘ndalang tutam profillari. Beshta taroqsimon o‘simta (~72 ta butun halqaga ekvivalent), ichida qonli kapillyarlar, bazal plastinka, tashqi pigmentli va ichki pigmentsiz epiteliy.
- **(c+d):** pars plana → arrasimon ora serrata → xorioideyaning boshlanishi; atrofida limb va sklera, gavhar ekvatori cheti, kapsula va Sinn tolalari. Xorioideya/sklera detali S1-wall sahnasida; xorioideya uchun zoomTo S1-wall, zonula uchun S1-lens.
- Bitta koordinata tizimi: 1 birlik = 10 mkm, optik o‘q x=-600; ciliary arc s=0 iris ildizida, s=600 ora serrata. Qo‘shni sirtlar bir xil parametr va umumiy diskret to‘rda. Hujayra joylari sirtning haqiqiy triangulyatsiyasidan olinadi, asosiy stromal hajm o‘z joyida qoladi. Hujayralar va yadrolar yopiq instanslar: stromada Poisson namunalar, epiteliyda zich joylashgan kubsimon hujayralar va ±15% qadam jitteri. Markaziy Z kesimining ±0.1 oralig‘ida detail oynasi mavjud.
- **Yakuniy tuzatishlar:** qo‘shni qavatlarning triangulyatsiya diagonallari aynan mos; epiteliy hujayralari haqiqiy triangulyatsiya ichiga BVH bilan moslashtirilgan. Uch mushak yo‘nalishi uchun yopiq tutam profillari va ularning ichida hujayra/yadro; iris va kiprikli o‘simta tomirlari markaziy Z kesimini kesib o‘tadi. Qorachiq harakatida hujayra o‘qlari va qavslar ham deformatsiyalanadi, to‘xtaganda tiklanadi.
- Hamma pickable meshda registry sid, material ctx.material; qon stain=retinal-vessels, sid tomirniki. Bezak va juda ingichka zonula noCap. Qavat qavslari, animatsiya, ajratish va dinamik X/Y/Z kesim chegaralari uchun scene kontraktidan foydalanildi. Engine, kontrakt, registry va kontentga tegilmadi.

## 2-ko‘rik — alohida tuzatishlar (bazaviy commit: bf8d82c)

1. **Mushak:** uch yo‘nalishning tutamlari butun sektor bo‘ylab old yuzagacha uzaytirildi; markaziy detal oynasida stromal fon, ikki chetida mos mushak materiali. Old yuzadagi profillar koplanar z-fighting bo‘lmasligi uchun 0.15 mkm chiqarildi. Z=0.3 kesimda uchala tur ham tekshirildi.
2. **Kapillyarlar:** markaziy feeder bilan aniq umumiy nuqtalarga ega 8 ta turli diametrli ko‘ndalang shox; vodiyda epiteliydan o‘tmasdan stromal bazaga tushadi. 21 kesimda (-0.1…+0.1, qadam 0.01) kamida 8 alohida yopiq qon hajmi kesiladi. Fenestralar nanoskopik, tarmoqlanish sxematik.
3. **Hujayralar:** 13 ta meridional detal qatori; to‘rtta epiteliy turida har birida 30 ta yonma-yon tana/yadro, stromada 20 ta o‘simtali melanotsit, mushak tutamlarida 36 ta tana/yadro. Boshqa Z chuqurliklarda uzluksiz to‘qima hajmi mavjud, mikroskopik hujayralar butun sektor bo‘yicha emas: qatorlar orasidagi ixtiyoriy pozitsiyada 30 yadro kafolatlanmaydi. Epiteliyda BVH bilan o‘z qatlamiga sig‘dirish saqlangan.
4. **Tutamlar:** radial va sirkulyar profillarda urug‘langan ±25% masshtab/shakl variatsiyasi va siljish; sakkiz burchakli yumaloqlashtirilgan profil. Iris relyefi va sfinkter asosiy hajmi o‘zgarmadi. Byudjet uchun orqa kontekst to‘ri siyraklashtirildi, miotsitlar oktaedr tana va yadro bilan soddalashtirildi.

**2-ko‘rik QA:** Prettier (lokal kesh), tsc, build va validator muvaffaqiyatli (112/112, 0 pending, 105 savol). Geometriya sinovi: 26 picking nuqtasi, 13 Z pozitsiyada minimal sonlar, 21 Z kapillyar kesimi, old mushak materiallari, 468 mushak yadrosi/tanasi tutam ichida, 37 440 epiteliy tana uch nuqtasi o‘z qavati ichida. Kesimsiz 127 484 uchburchak, 984 animatsiya-kesim kombinatsiyasida maksimum 293 692; konservativ culling-siz yuqori chegara 379 572. Real ekran/fps hali tekshirilmagan, CL tekshiradi (Vite listen EPERM). Qavatlar, tomirning oval ko‘rinishi va hujayra qatorlarining o‘zaro tegish sifati brauzerda tasdiqlanishi kerak.

## O‘zgargan fayllar

- src/scenes/S1-uvea/index.ts — sahna komponovkasi, qavslar, kamera, animatsiya va kesim.
- src/scenes/S1-uvea/iris.ts — iris qavatlari, tomirlar, hujayralar, deformatsiya.
- src/scenes/S1-uvea/sections.ts — kiprikli tana, kontekst, kapsula va zonula.
- src/scenes/S1-uvea/sector.ts — umumiy yopiq sektor geometriyasi, instancing, S1-wall Builder importi.
- docs/qa/CX-9b-geometry.mjs — lokal, brauzersiz sinovlar.
- docs/handoff/CX-9b.md — ushbu hisobot.

## Tekshiruv

- `node docs/qa/CX-9b-geometry.mjs`: yopiq hajmlar (weld qilingan qirralar, har qirra ikki qarama-qarshi yo‘nalishda), musbat signed volume, registry id va material id; iris ildizining ciliary oldingi yuzasi bilan mosligi; 5 crest, ora serrata chuqurligi; 26 ta z=0 preparat nuqtasida engine'ning haqiqiy Caps.sectionAt picking sinovi; barcha sakkiz hujayra turining Z slayderi -0.1, -0.05, 0, +0.05, +0.1 holatlarida tana va yadrolari kesilishi; iris/kiprikli tomirlarning devor va qon profillari Z=0 da; 81 mushak yadrosi va tanasi tutam ichida, 23 520 epiteliy tana uch nuqtasi o‘z qavati ichida; ikkala animatsiyada geometriya/kamera/qavs reset; X/Y/Z slayderi 41 pozitsiyada, har ikki flip, hujayralar on/off.
- Birinchi ko‘rikda kesimsiz 115 128 uchburchak (barcha hujayralar bilan); culling hisoblanmagan konservativ stencil yuqori chegarasi 342 504. Engine Caps.sync bilan tekshirilgan 984 kombinatsiyada ko‘rinadigan maksimum 287 636 (300k limit ichida). Bu apparatda o‘lchangan FPS yoki mutlaq barcha holatlar kafolati emas.
- `npx tsc -p tsconfig.app.json --noEmit`, `npm run build`, `rm -rf dist`, `OV_SOURCES=../../organum-visus-sources node scripts/validate-content.mjs`: yakuniy sinov va har oldingi commitda bajarildi. Vite katta asosiy chunk haqida mavjud ogohlantirishni beradi. 112/112 id, 0 pending, 105 savol.
- **Vizual tekshiruvni CL qiladi.** Ushbu muhitda Vite 3032 portini 0.0.0.0 va 127.0.0.1 hostlarida ochish listen EPERM bilan rad etildi. Screenshot, FPS, browser konsoli, to‘rt rejim, real preparatning rang/oq bo‘shliq sifati, telefondagi kadr va interaktiv ajratish ko‘rinishi tekshirilmagan. Statik picking sinovi haqiqiy ekrandagi bosish sinovi o‘rnini bosmaydi.
- AI.md 10.1: (1) uzluksiz egri qavatlar, (2) Poisson stromal oynalar va qavatga moslashtirilgan epiteliy, (3) umumiy palitra, (4) layers, (5) mavjud CX-7 CellViewer modellari uchun sid, (6) triangle byudjeti, (7) manbalar — kod orqali ta'minlandi; (8) screenshot/FPS va ko‘rinish CL qo‘lida.

## Manbalar va o‘lchamlar bo‘yicha eslatma

- To‘xtayev 395-bet, iris besh qavati; 396-bet, kiprikli tananing uchburchak kesimi va iris pigment epiteliysi; 397-bet, uch mushak yo‘nalishi va Sinn bog‘lanishi; 398-bet, ikki qavatli epiteliy va o‘simta kapillyarlari; 399-bet, xorioideya tuzilishi. Mavjud content/eye/uvea.json va wall.json dagi tegishli id manbalarida aniq page/quote saqlangan; yangi kontent fakti yozilmadi. Himoyalangan matn va rasmlar ko‘chirilmadi.
- docs/research/dimensions.md §2, §4, §5 asosida: globus taxminan 24 mm; iris diametri 12 mm, stromal qalinligi ~400 mkm, boshlang‘ich pupilla diametri 3.6 mm, torayish 2.1 mm / kengayish 6.7 mm; sfinkter 800 × 90 mkm, dilatator 8 mkm, pigment epiteliy 20 mkm; kiprikli tana uzunligi 6 mm, eng qalin joyi ~700 mkm (Oliveira DOI 10.1016/j.ajo.2005.01.047 va o‘lchamlar jadvali); o‘simtalar 2 mm × 0.8 mm, epiteliy 24 mkm; periferik xorioideya 130 mkm (To‘xtayev 398-betdagi birlik xatosi dimensions.md va SOURCES.md da tushuntirilgan).
- Gavhar 9.4 mm diametr, 4 mm o‘q qalinligining faqat chetki 25° bo‘lagi; ekvatorial kapsula ~7 mkm (Dubbelman PMID 15571742; Barraquer PMID 16639015). CX-10b ushbu koordinata va birliklarga moslashtirishi mumkin. Sinn tolalari o‘simtadan kapsulaga uzluksiz. Sklera qalinligi 0.45–0.55 mm atrofida; limb meridional uzunligi 1.2 mm.
- **Sxematik**: individual iris stromasi qatlamlarining aniq qalinligi manbada ko‘rsatilmagan, kodda umumiy 400 mkm ichidagi ulushlar belgilandi; mushak zonalarining aniq nisbati, sklera egriligining markazi, pars plana/ora serrata tishlari shakli, gavharning axial o‘rni, tolalar soni/diametri, kapillyar diametri/yo‘li, mikron darajasidagi hujayra o‘lchamlari va zichligi manbada yetarlicha berilmagani uchun ta'limiy sxema. Kapillyarlar qon bilan to‘ldirilgan, fenestralar nanoskopik darajada alohida chizilmagan. Hujayra oynasi to‘qimaning hamma hajmi emas; epiteliyda sirtga sig‘dirish uchun ayrim hujayralar kichraytiriladi va mushak tutamlari kesimda sxematik profillar bilan beriladi; irisdaki melanotsit va miotsit tanalari optimallashtirilgan past-poligonli shakllar.
- Xorioideya qatlamlarining batafsil ko‘rinishi S1-wall ga ajratilgan (takror blok yo‘q). Hujayra ko‘ruvchi modellari CX-7 dan qayta ishlatiladi, irisga yangi CellModel qo‘shish ruxsat doirasidan tashqari. Ajratishda barcha mikroskopik ichki elementlar uchun alohida qatlamga bog‘lash cheklangan — CL visual tekshiruvda baholaydi.

## Ochiq savollar / qolgan ishlar

- CL port 3032 yoki o‘z repo nusxasida Real, Rangli, Sxema, H&E + Z/X, hujayralar, mobil 390×844, CellViewer va ajratish; ≥50 fps; atlas 128-rasm bilan solishtirish. Screenshotlar docs/qa/CX-9b-*.jpg (≤300 KB).
- Hujayra shakli/zichligi va aniq morfometriya bo‘yicha klinik/atlas ekspert tekshiruvi kerak; manbada bo‘lmagan raqamlar aniq anatomik fakt deb talqin qilinmasin.

## Ko‘rib chiqish (CL to‘ldiradi)

- 1-ko'rik (`ba84253`) 🔧, 2-ko'rik 🔧, **3-ko'rik (`75e5064`) ✅ — CL, 2026-12-22.** Chrome + Metal: 4 rejim, Z/X kesim, animatsiya, ajratish, 390×844;
  preparat nomlari 8/8 holatda, 60 fps, kesimda 293 692 uchburchak, konsol 0. Screenshotlar `docs/qa/CX-9b-*.jpg`.
- Kichik qoldiq: z=0 da o'simta kapillyarlari bitta chiziqqa tizilgan; mushak tutamlari yaqindan qirrali; irisda CellViewer modeli yo'q.
