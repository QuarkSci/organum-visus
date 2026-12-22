# CX-8 — Shox parda va limb

CX · `cx/CX-8` · 2026-12-22 · CL uchun. Vizual qabul tekshiruvi ochiq.

## Nima qilindi

Birinchi ko‘rinish periferik shox parda va unga tutash limb kesimini ochadi. Besh qavat bir-birining sirtini davom ettiradi. Boumen limbga yaqin tugaydi, epiteliy qalinlashadi. Stroma ichida 30 ta lamella, almashinuvchi ikki yo‘nalishdagi kollagen tutamlari va plastinkalar orasidagi o‘simtali keratositlar bor. Dessemet bir jinsli, endoteliy hujayralari olti qirrali.

Hujayralar yoqilganda old kesim yonidagi 360 × 100 mkm oynaning to‘qima to‘ldirgichlari yashiriladi. Bazal, ikki qanotli va ikki yuzaki qatorning har biri alohida Poisson tanlanmasidan foydalanadi. Tana va yadro bir xil urug‘ bilan joylashtiriladi. Yuzaki hujayralarda mikrovorsinkalar, limbning bazal qismida ildiz hujayralari bor. Qanotli hujayraning alohida modelida ham pastga egilib ingichkalashuvchi o‘simta ishlatilgan.

Trabekula plastinkalari teshilgan. Shlemm kanalining kesimi ochiq va ichki devorida yupqa endotelial qoplama bor. Oqim yoki ochiq burchakli glaukoma animatsiyasi boshlanganda butun old segment ko‘rsatiladi. Bu umumiy ko‘rinish gistologik kesimga nisbatan 0,215 masshtabda. To‘xtatilganda kesim va uning qavslari qaytadi.

## O‘zgargan fayllar

- `src/scenes/S1-cornea/{index,surfaces,histology,limbus,overview,wing}.ts`
- `src/cells/cornea-epi-wing.ts`
- `docs/qa/CX-8-check.mjs`, `docs/handoff/CX-8.md`

## Tekshiruv

| Tekshiruv | Natija |
|---|---|
| TypeScript, production build, kontent validatori | O‘tdi. 112/112 ID, 0 pending, 105 savol. Vite asosiy JS to‘plami uchun hajm ogohlantirishini berdi. |
| Three.js sahna geometriyasi | Instanslar bilan jami 168 420 uchburchak. Oddiy kesimda 85 868, hujayralar ochilganda 136 012 uchburchak ko‘rinadigan obyektlarga tegishli. Hisobga engine render paytida yaratadigan stencil nusxalari kirmaydi. |
| Hujayra oynasi | 113 bazal, 87 qanotli, 34 yuzaki hujayra, 50 endoteliy hujayrasi, 329 keratosit va 19 limbal ildiz hujayrasi. |
| Kanal kesimi | Uchta nur bilan tekshirildi. Markazdan o‘tgan nur bo‘shliqdan o‘tdi, ichki chetda endotelial qoplama, yuqoriroqda limb to‘qimasi aniqlandi. |
| Animatsiyalar | Oqim va glaukoma 480 tadan vaqt qadami bilan bajarildi. To‘xtatilganda avvalgi kesimning ko‘rinadigan geometriya soni tiklandi. |
| Palitra | Besh qavat, limb ildiz hujayrasi, lamella va kanal uchun to‘rt rejimning ranglari tekshirildi. Real va Rangli teng. |
| Brauzer, JPEG va FPS | Muhit 3032-portni ochishni va Chromium ishga tushishini chekladi. Ichki brauzer mahalliy HTML’ni ochishni blokladi. Besh JPEG, 390 × 844 kadr, WebGL konsoli va M4 FPS hali tasdiqlanmagan. |

Mahalliy Mac’da `CX-7-work` ichidan `node docs/qa/CX-8-check.mjs` ishga tushiriladi. Skript shu nusxani 3032-portda ochadi, beshta JPEG yozadi, har biri ≤ 300 000 baytligini, to‘rt rejimni, ko‘ruvchini va brauzer xatolarini tekshiradi. FPS hujayralar yoqilgan asosiy sahnada 180 kadr orqali o‘lchanadi.

## Manbalar bo‘yicha eslatma

- Radius uchun To‘xtayev, 388-bet, «egrilik radiusi 7,8 mm, nur sindirish ko‘rsatkichi 1,37». Markaz va chekka qalinligi uchun `docs/research/dimensions.md` 3-bo‘limidagi tirik ko‘z o‘lchamlari olindi (535 va 670 mkm). Birinchi ko‘rinish chekka namunasidir. Umumiy ko‘rinishda markazdan chekkagacha radius bo‘yicha qalinlashish butunligicha modellashtirilgan.
- To‘xtayev, 388-bet, «qo‘shni epitеliy hujayralari orasiga huddi qanot kabi kirib boradi». Bazal hujayra balandligi va epiteliy qalinligi o‘lchamlar jadvalidan. Qanot o‘simtalarining aniq konturi sxematik.
- To‘xtayev, 389-bet, «plastinkalar muguz parda yuzasiga parallеl holda». Ko‘rinadigan 30 plastinka stromal tuzilishdan tanlama. Har birining qalinligi 2 mkm. Boumen uchun 11 mkm, Dessemet uchun 9 mkm, endoteliy uchun 5 mkm tayanch o‘lcham olindi.
- To‘xtayev, 390-bet, «bir qavat poligonal shakldagi yassi». Endoteliy eni taxminan 20 mkm. Shlemm kanalining 280 × 40 mkm kesimi va ildiz hujayrasining ≤12 mkm tayanch diametri o‘lchamlar jadvalidan. Teshiklarning aniq konturi protsedural tasvirlangan.

## Ochiq savollar / qolgan ishlar

CL ko‘rigidan oldin beshta JPEG va apparatdagi FPS natijasini qo‘shish kerak.

## Ko‘rib chiqish (CL to‘ldiradi)
