# CX-10b — Gavhar realizmi (agent: CX, branch: cx/CX-10b, 2026-12-23)

## Nima qilindi

- CX-9b (75e5064) bilan bir xil 25° meridional sektor, optik o‘q va ekvator koordinatalari. 9.4 mm diametr va 4.0 mm aksial qalinlik. Sahna registrdagi 0.1 mm birlikni saqlaydi; CX-9b yordamchilari 10 mkm birliklarda chaqirilib, keyin o‘giriladi.
- Old qutbda qalinroq (14 mkm), ekvatorda 7 mkm, orqa qutbda 3.5 mkm kapsula; faqat old tomonda 12 mkm kubsimon monoqavat, ekvatorda cho‘zilgan yadroli o‘sish zonasi. Po‘stloq beshta umumiy chegarali egri o‘sish qobig‘i, markaz yadrosiz zich tolali hajm. Degeneratsiyalangan uchburchaklar olib tashlandi.
- Epiteliy va o‘sish zonasi uchun to‘qima ichidagi tana/yadro instanslari. Z=0 kesimida 30 ta epiteliy tanasi/yadrosi va 28 ta cho‘zilgan hujayra tanasi/yadrosi. Ekvator po‘stlog‘ida 750 ta 9:2 mkm olti burchakli tola profili (Y kesim); Z kesimda ularning uzunlamasiga bo‘lagi. `lens-fibers` CellViewer kesim qismi endi yopiq olti burchakli prizma.
- CX-9b dagi `wallPoint`, `bodyDepth`, `processDepth` va crest burchaklari qayta ishlatildi: kiprikli tana, mushak (ustma-ust emas), o‘simta, bazal plastinka va ikki epiteliy. Sinn tolalari actual triangulated sirtlarga ikki uchidan birikadi.
- Akkomodatsiyaning ikkala animatsiyasi saqlandi, yaqinda gavhar qalinlashadi, ekvator torayadi, kiprikli tana ichkariga siljiydi, Sinn tolalari bo‘shashadi. Tolalarning uchlari va qavat qavslari animatsiyaga ergashadi. X/Y/Z kesim slayderi harakatdagi hajm chegaralariga mos. Material faqat ctx.material, registr sid va cellLayer ishlatilgan.

## O‘zgargan fayllar

- `src/scenes/S1-lens/model.ts`: hajmlar, hujayralar, qatlamlar, Sinn tolalari va akkomodatsiya.
- `src/scenes/S1-lens/index.ts`: kadr, qavslar, animatsiya va dinamik kesim.
- `src/cells/lens-fibers.ts`: yopiq olti burchakli kesim.
- `docs/qa/CX-10b-geometry.mjs`: lokal geometriya, picking, instans va animatsiya sinovi.
- `docs/handoff/CX-10b.md`: ushbu hisobot.

## Tekshiruv

- `node docs/qa/CX-10b-geometry.mjs`: 23 sahna meshi va ikkala CellViewer modeli yopiq, weld qilingan har bir qirra ikki qarama-qarshi yo‘nalishda, signed volume musbat; besh gavhar tuzilmasi va kiprikli mushak/stroma haqiqiy engine Caps.sectionAt bilan tanlandi.
- 18 720 epiteliy va 28 224 o‘sish zonasi tana/yadro uch nuqtalari tegishli hajm ichida; Z=0 da mos ravishda 30/30 va 28/28 tana/yadro; Y=-22.5 sahna birligida 750 ta olti burchakli tola profili. 60 ta Sinn tolasi uchlari dam holatda va yaqin/uzoq animatsiyaning 6 ta namunasida birikish yuzalaridan ajralmadi.
- Kesimsiz 108 966 uchburchak, X/Y/Z × 41 pozitsiya × ikkala flip × hujayra on/off × 2 animatsiya × 3 bosqich sinovlarida maksimum 278 670 (300 mingdan past). Bu apparatdagi FPS o‘lchovi emas.
- Prettier, `npx tsc -p tsconfig.app.json --noEmit`, `npm run build`, `rm -rf dist`, `OV_SOURCES=../../organum-visus-sources node scripts/validate-content.mjs` — muvaffaqiyatli. Validator: 112/112 id, 0 pending, 105 savol. Vite asosiy chunk hajmi haqida ogohlantirdi.
- **Vizual tekshiruvni CL qiladi:** dev server 127.0.0.1:3032 da listen EPERM; brauzer screenshotlari, 4 rejim rangi, mobil kadr, picking ekranda, CellViewer va ≥50 fps tasdiqlanmagan.

## Manbalar bo‘yicha eslatma

- `docs/research/dimensions.md` §4–5, To‘xtayev 392–394-bet (gavhar, epiteliy, tolalar, akkomodatsiya), 396–398-bet (kiprikli tana); Yushkantseva 60-bet 127–128-rasmlar. Diametr/qalinlik: Dubbelman PMID 15571742; kapsula: Barraquer PMID 16639015 va Krag PMID 14575723; kiprikli tana: Oliveira DOI 10.1016/j.ajo.2005.01.047. Kontent/registry o‘zgarmadi; muhofazalangan matn/rasm ko‘chirilmadi.
- To‘liq 360° gavhar emas, CX-9b bilan mos 25° sektor: to‘liq aksial kontur va radiusni ko‘rsatadi. Old/orqa qutblar analitik shakli (egrilik radiusi aniq klinik fit emas), yadro hajm ulushi, o‘sish zonasi qalinligi, beshta makro qobiq, bo‘yalgan membrana cheti (ko‘rinish uchun bo‘rttirilgan) va akkomodatsiya deformatsiyasi sxematik. Akkomodatsiya radial/aksial masshtablash bilan, to‘liq biomekanik simulyatsiya emas.
- Tola detali 360 mkm qisqa bo‘laklardan iborat (7–10 mm to‘liq uzunlikdagi hujayralar emas). Epiteliy va kamon hujayralari detail oynalarida, qolgan hajm umumiy to‘qima. Hujayralar barcha Z kesimlarda emas; bo‘sh oraliqlarda to‘qima asosiy hajmi bor. Y kesimda olti burchakli profillar, Z kesimda uzunlamasiga.
- Sinn uzunligi CX-9b geometriyasiga moslashtirilgan: 1.45–2.70 mm sxematik oralig‘i §5 dagi 1–1.5 mm tipik oraliqdan yuqori; bu CX-9b joylashuvining natijasi. Aniq anatomik moslashtirish ikkala sahnani birga o‘zgartirishni talab qiladi, S1-uvea ruxsat doirasidan tashqarida.

## Ochiq savollar / qolgan ishlar

- CL Real, Rangli, H&E Z va Y kesimlar, Sxema, CellViewer, 390×844, screenshotlar (4–6), FPS va konsol tekshiruvlarini bajaradi; haqiqiy atlas proporsiyalari bilan solishtiradi. Zonula uzunlik tafovutini va qavslarning o‘qilish sifatini alohida baholasin.

## Ko‘rib chiqish (CL to‘ldiradi)

- 1-ko'rik (`84511c4`): nomlar, tezlik, geometriya ✅; 🔧 yadro kamoni, olti burchakli tolalar kontrasti, epiteliy uzunligi.
- 2-ko'rik (`2c4da12`, 2026-12-23): uchala band ✅. CL tuzatdi (`c950acd`): tolalar bo'lagi Z = 0 kesimda kamonni kesib o'tardi, 0,4 mm ga surildi.
  Nomlar 8/8, DPR 2 da 60 fps, kesimda ko'pi bilan 276 894 uchburchak, konsol 0. Rasmlar: `docs/qa/CX-10b-*.jpg`. **master'ga birlashtirildi.**
- Qoldiq (AG-7 ro'yxatida): Real'da kamon yadrolari xira, guruhlari orasida bo'shliq; Sinn tolalari uzunligi sxematik.

## 2-ko‘rik — 84511c4 ustidagi tuzatishlar (CX)

- CL birinchi ko‘rik natijalari: nomlar 8/8, 60 fps, kesimda 278 670 uchburchak, konsol 0. Qabul qilingan tashqi shakl, kapsula, Sinn tolalari va animatsiya kodi o‘zgartirilmadi.
- Yushkantseva 127-rasm (atlas 60-bet, 3.1.2) va To‘xtayev 392–393-bet lokal ko‘rildi. O‘sish zonasi hajmi endi `lens-fibers` stain (pushti tolali fon), identifikatori `lens-bow`. Markaziy Z kesimda 102 ta oval yadro uchta siljitilgan egri qator bo‘ylab, 5 ta ichma-ich to‘qima qatlamida (30/24/21/15/12). Kamon ekvatordan ichkariga cho‘ziladi; yadrolar sekin kichrayadi, o‘lcham jitteri ±15%. Yadrosiz markazga kirmaydi. Kamon yadrolari `lens-bow` stain va picking ID'ni saqlaydi.
- Y kesimdagi 750 ta olti burchakli profilning 9:2 mkm nisbati saqlandi; membrana uchun mavjud to‘q `keratocyte` stain/material ishlatildi, ID `lens-fibers`. Palitra va engine o‘zgarmadi. Old epiteliy detalida 90 ta yonma-yon hujayra (Z=0), ajralib turuvchi tana/chegaralar; faqat anterior. Mikrodetaillar uchta Z qatorida — boshqa kesimlarda zich eksplisit hujayralar bo‘lmasligi mumkin.
- Faqat `src/scenes/S1-lens/model.ts`, `docs/qa/CX-10b-geometry.mjs` va ushbu handoff o‘zgardi.

### 2-ko‘rik QA

- `node docs/qa/CX-10b-geometry.mjs`: 31 sahna meshi va ikki CellViewer modeli yopiq, qirralar qarama-qarshi yo‘nalishda juftlangan, signed volume musbat, instans determinantlari musbat. Epiteliydagi 12 960 va kamondagi 18 054 vertex o‘z hajmlari ichida; 192 markaziy hujayra/yadro nuqtasining haqiqiy Caps.sectionAt picking sinovi o‘tdi. Kamon hajmi/yadrolari, membrana stain/material va hexagon nisbati tekshirildi. Markaz yadrosiz, Sinn bog‘lanishlari va X/Y/Z kesim animatsiya sinovlari o‘tdi.
- Kesimsiz 110 622 uchburchak. 41 pozitsiya × X/Y/Z × ikki flip × cellLayer on/off × ikki animatsiya × 3 bosqich: maksimum 298 270. Bundan tashqari barcha kesim pozitsiyalari uchun konservativ sfera interval hisobi (akkomodatsiyaning maksimal/minimal masshtablarini qamrab olgan) 298 974 ≤ 300 000.
- Prettier, `npx tsc -p tsconfig.app.json --noEmit`, `npm run build`, `rm -rf dist`, `OV_SOURCES=../../organum-visus-sources node scripts/validate-content.mjs` va geometriya sinovi — muvaffaqiyatli. Validator: 112/112 id, 0 pending, 105 savol. Vite katta asosiy chunk, Node esa deprecation/localStorage haqida ogohlantirdi.
- **CL qayta ko‘radi:** Real/H&E ekrandagi membrana kontrasti, preparatdagi kamon shakli hamda epiteliy chegaralari, FPS va konsol. Lokal dev-server HTTP 200 bilan ochildi, biroq Puppeteer orqali Chrome jarayonini ishga tushirish muvaffaqiyatsiz bo‘ldi (Code: null). Ushbu bosqichning brauzer tasviri/FPS o‘lchovi CX tomonidan tasdiqlanmagan. Avvalgi CL natijalari yangi commitning vizual tasdig‘i emas.
