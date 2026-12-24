# CX-11a — Tayoqcha va kolbacha ichi (agent: CX, branch: cx/CX-11a, 2026-12-24)

## Nima qilindi

- S3 sahnasi va CellViewer modellari bitta mkm birlikdagi geometriya yordamchisidan foydalanadi. Tayoqcha tashqi segmenti 26 × 1.9 mkm, kolbachaniki 18 × 3.4 → ~1.2 mkm. Tayoqchada qobiqdan radial bo‘shliq bilan ajralgan disklar; kolbachada yon cheti uzluksiz, ekssentrik burmali bitta sirt.
- Bog‘lovchi kiprikcha: 1.2 × 0.3 mkm, atrofi 9 juft ichi bo‘sh naychadan, bazal tanachasi 9 tripletdan iborat; markaziy juft yo‘q.
- Ichki segment: ellipsoid va mioid alohida qobiq, tayoqchada 15, kolbachada 27 ta cho‘zilgan mitoxondriya, ichida egri yassi kristalar; mioidda donador EPT (ribosomalar alohida instanslar) va egri Golji tsisternalari. To‘xtayev sxemasiga muvofiq kolbachada lipid tomchisi saqlandi.
- Perikarionda yarim shaffof yadro qobig‘i, zichroq tayoqcha va siyrakroq kolbacha xromatini, yadrocha. Sinapsda invaginatsiyali 3 mkm sferula va 8 mkm keng pedikula, mos ravishda 1 va 5 lenta, pufakchalar va presinaptik zichliklar.
- Mayda organellalar `userData.cellLayer` bilan; har bir mesh registrdagi egasi `sid` va model qismi `part` bilan. Barcha materiallar `ctx.material` orqali; organellalar kontrasti uchun mavjud palitra idlari ishlatiladi, picking egasi o‘zgarmaydi.
- Uch animatsiya (fototransduksiya, disk yangilanishi, melanosomalar migratsiyasi) saqlandi. Segment uzunliklari va terminal koordinatasidagi o‘zgarishga bog‘liq animatsiya nuqtalari moslashtirildi. Qavslar va kadr yangilandi. Disk va melanosoma harakati zarur paytda hujayra detali o‘chirilganida ham ko‘rinadi.
- Oltita so‘ralgan CellViewer modeli va yangilangan rod/cone; uz/la/en qismlar. Ichki segment, perikarion va sinaps ko‘ruvchilarida ikkala tur yonma-yon; kiprikcha va tashqi segmentlar alohida kattalashtiriladi.

## O‘zgargan fayllar

- `src/scenes/S3-photoreceptor/index.ts`, `motion.ts`, `ultrastructure.ts`.
- `src/cells/rod.ts`, `cone.ts`, `rod-outer-segment.ts`, `cone-outer-segment.ts`, `connecting-cilium.ts`, `inner-segment.ts`, `photoreceptor-perikaryon.ts`, `photoreceptor-synapse.ts`.
- `docs/qa/CX-11a-geometry.mjs`, `docs/qa/CX-11a-browser.mjs`, ushbu handoff.
- Kontrakt, registry, AI.md, src/ui, engine, store, CX-7-work/ o‘zgarmadi.

## Tekshiruv

- `node docs/qa/CX-11a-geometry.mjs`: registr sid'lari, musbat instans determinantlari, chekli vertexlar, yopiq va musbat hajmli geometriyalar (weld qilingan qirralar qarama-qarshi juftlangan), disk va qobiq radial ajralishi, 18/18 kiprikcha naychasi, 27/27 bazal naycha, 1/5 sinaptik lenta, uch animatsiya va disk reset, sakkiz modelning barcha qismlari, uch tildagi nomlari, markaz va 100 birlik normalizatsiyasi tekshirildi.
- Geometriya: animatsiya yordamchilari bilan **103 352** uchburchak; barcha kesim stencil nusxalari va qopqoqlari bir vaqtda hisoblangan konservativ chegara **295 632** ≤ 300 000. Haqiqiy `Caps.sync()` bilan X/Y/Z × 41 pozitsiya × 2 flip × hujayra on/off × 3 animatsiya × 3 bosqich bo‘yicha maksimum **217 022**. Bu GPU FPS o‘lchovi emas.
- CellViewer: rod 83 520, cone 128 124, rod OS 11 504, cone OS 15 300, kiprikcha 3 068, inner 115 896, perikarion 26 304, sinaps 36 504 uchburchak.
- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` muvaffaqiyatli; 112/112 id, 0 pending, 105 savol. Vite asosiy chunk kattaligi, geometriya testi Three CJS deprecation haqida ogohlantiradi.
- **Vizual QA bloklandi**: Vite port 3032 da ham 0.0.0.0, ham 127.0.0.1 manzilida listen EPERM. Shu sababli FPS, grafik konsol, Real/Rangli/H&E/Sxema qora va oq fonda, organellalarning ekrandagi kesimi, mobil kadr, 4–6 JPEG tasdiqlanmagan; screenshotlar yasalmadi.
- CL uchun `npm run dev -- --port 3032 --strictPort` va `node docs/qa/CX-11a-browser.mjs`: 4 rejim × 2 fon × kesim on/off, alohida 3 soniyalik rAF FPS va asosiy WebGL render uchburchaklari, konsol, 6 ta ≤300 KB JPEG. Skript sintaktik tekshirildi, brauzerda ishga tushirilmagan.

## Manbalar bo‘yicha eslatma

- `docs/research/dimensions.md` §8: Spaide & Curcio (PMID 21844839), Young (PMID 19866760), Hendrickson & Zhang (PMID 28074469). Tayoqcha/kolbacha tashqi va ichki segmentlari, bog‘lovchi kiprikcha, yadrolar, terminal o‘lchamlari shu jadvalga asoslandi.
- To‘xtayev XI bob, 403–405-betlar, 404-bet 11.9-rasm: disk/burma farqi, segmentlarning bog‘lanishi, mitoxondriya, EPT, lipid, yadro va terminal shakli. 405–406, 409, 412-betlar animatsiya asoslari avvalgi kontentdan saqlandi. Yushkantseva atlas 61-bet 130-rasm: EM fotoretseptor profillarining vizual etaloni; 129-rasm H&E rang etaloni. Himoyalangan matn yoki rasmlar repoga ko‘chirilmadi; yangi Fact yozilmadi, mavjud manbali kontent o‘zgarmadi.
- 9+0 kiprikcha, bazal tanacha tripletlari, sinaptik lenta, mito kristalari va mioid organellalari umumiy ultrastruktura (Ross 8e, Ch 24 Eye; Junqueira 16e, Ch 23 The Eye and Ear); bobdan tashqari bet keltirilmadi. Ichki organella o‘lchamlari, ER va Golji qatlam soni, xromatin granulalari, lenta/pufakcha sonlari aniq morfometrik o‘lchov emas: ko‘rinadigan, sxematik vakillik.
- Disklar to‘liq 800–1000 dona emas, sahnada ko‘rinishi va byudjet uchun 176 disk, kolbachada 106 burma; qadam va lamella qalinligi bo‘rttirilgan. Tipik periferik konus shakli tanlandi, foveal uzun ingichka konus emas. H&E rangida ultrastruktura pedagogik ravishda ochilgan; real optik preparatda ushbu kichik organellalar ajratilmaydi.
- Geometriyadagi ikki hujayra va bitta RPE qiyosiy izolatsiya, tabiiy to‘r parda zichligidagi massiv emas. Yarim shaffof qobiqlar va mavjud palitradagi ranglar organellalarni o‘qish uchun ishlatildi.

## Ochiq savollar / qolgan ishlar

- CL brauzerda 4 rejim × 2 fon, FPS ≥50, konsol 0, kesimdagi organellalar, CellViewer nomlari, mobil kadr va animatsiya vizual tekshiruvi; JPEGlarni haqiqiy brauzerdan qo‘shish. Hozir bu qabul mezonlari ochiq, vazifa to‘liq vizual tasdiqlangan emas.
- Yangi organella sid/bo‘yoq klassi kerak bo‘lsa, CL registry/palitra bo‘yicha qaror qiladi. Hozir mavjud sid'dan foydalanildi.

- Git staging bloklandi: worktree Git katalogi asosiy repoda joylashgan, `index.lock` yaratishda Operation not permitted. Commit va push bajarilmadi. Ish fayllari `cx/CX-11a` worktree'ida saqlangan (bazasi 7a2636e; ish davomida origin/master 2 commit oldinga siljidi, AG parallel ishiga tegilmagan); ruxsat berilgan fayllarnigina nomma-nom stage/commit/push qilish kerak.

## Ko‘rib chiqish (CL to‘ldiradi)

2026-12-24, CL. Qamrov toza, manbaga mos (To'xtayev 403–405, 11.9-rasm; atlas 130-rasm; dimensions.md §8). CL tuzatdi (`cl/cx11a`):
- Kesimda hujayra qobiqlari yo'qolardi: shaffoflik 0.25–0.39 edi, dvigatel 0.5 dan pastga kesim yuzasi chizmaydi → hammasi 0.5.
- 176 disk / 106 burma ekranda muar berardi → 88 / 53. Shunda disk yangilanishi siljishi (4 qadam ≈ 1.15 mkm) yangi disklar bilan mos.
- Yadro Real'da bej va ko'pburchak edi → perikarion bo'yog'i, silliq sfera.
- Yonma-yon modellarda qaysi biri tayoqcha, qaysi biri kolbacha ekani yozildi; kadr sahna nomiga tegmaydi.

Tekshirildi: 4 rejim × 2 fon × kesim, 8 hujayra modeli × 2 fon, 3 animatsiya, 1440/1280/768/390, konsol 0, 60 fps (alohida, 1440×900@2x),
ko'pi bilan 186 638 uchburchak, tsc, build, validator 112/112. Rasmlar: `docs/qa/CX-11a-*.jpg`.
