# CX-8 — CL ko'rigi

## 3-ko'rik va yakun (2026-12-22, `cl/CX-8-yakun`): tayyor
Codex 5 soatlik limitga tegdi. CL uning commit qilinmagan ishini alohida nusxaga olib tekshirdi va yakunladi (Codex papkasiga tegilmadi).
- Codex: 4 plastinka kanal devoridan oldin tugaydi; limb usti epiteliy ostidan olingan qopqoq bilan yopilgan (oq tirqish yo'q); zich bazal
  qavat; kesilgan yadrolar yadro bo'yog'ida.
- CL: `altView` belgisi (tekislikni qayta hisoblash faqat animatsiya paytida); yadro kesimlari preparatda qora chiqardi → yorug'liksiz
  gematoksilin; animatsiya kadri header, chizg'ich va izohga tegmaydi; Boumen chegarasidagi qil tirqishlar yopildi; limb ildiz hujayrasi
  hujayra bo'yog'ida; engine: sahna ochilayotganda animatsiya bosilsa kamera ortga qaytib ketmaydi.
- Natijalar jadvali: `docs/handoff/CX-8.md`.

## 2-ko'rik (2026-12-22, lokal `c51c901`): deyarli tayyor, 3 ta kichik band
Yangi master (AG-8 + engine) bilan qo'shilgan nusxada, Chrome + Metal. 1-ko'rikdagi 1–4-bandlar ✅: plastinkalar kanal ichida 0 nuqta;
umumiy ko'rinish masshtabi 1, kamera qaytadi; pos 0 va 0,65 da preparat to'la; epiteliy uzluksiz. Bosilgan nom 8/8 holatda mos, konsol 0.

Tuzating:
1. **Kesim oralig'i.** Engine yashirin umumiy ko'rinishni ham hisoblagani uchun Z 0,65 da preparat bo'sh edi. CL engine'ga belgi qo'shdi:
   `index.ts` da `overview.userData.altView = true` yozing (overview — root'ning bevosita bolasi). Shu qator bilan sinovda X, Y, Z slayderi
   chetdan chetgacha ishladi. `update()` dagi `removeFromParent` hiylasi endi kerak emas — olib tashlang.
2. **Oq tirqish** limb epiteliysi ostida, preparatning o'ng chetida hali bor: epiteliy osti va limb usti bitta sirtdan olinsin.
3. **Animatsiya kadri:** 1280×760 da shox parda cho'qqisi header ostida, 1–5 qavslar chizg'ich ustiga tushadi. Kamera biroz uzoqroq yoki pastroq.

Commit qilinmagan ishingiz (`nuclear-section.ts` va boshqalar) bu ko'rikka kirmagan — uni ham tugatib commit qiling.
Screenshot, 390×844 va FPS — CL da (390×844 da kadrga sig'adi).

## 1-ko'rik (2026-12-22, lokal `c85a0cb`, branch `cx/CX-8`): 🔧 tuzatish kerak
Tekshiruv: `cx/CX-8` (`2d31019` = `c85a0cb` + master) nusxasi, Chrome + Metal (Apple M4), 1280×760. Fayl va qator raqamlari shu commit bo'yicha.

### ✅ Qabul qilindi
- Egri blok, 5 qavat, Boumen limb oldida tugashi, 30 lamella, limb, Shlemm kanali bo'shlig'i va qoplamasi. Konsol 0.
- Qamrov: faqat `S1-cornea/**`, `cornea-epi-wing.ts`, `docs/`.

### CL tomonida tuzatildi (engine — sizdan ish talab qilmaydi)
Yashirilgan umumiy ko'rinish guruhi preparatda bosilardi ("camera-anterior", "iris") va preparat kadrini buzardi; "Hujayralar" kesimdan keyin
yoqilsa 6 ta qopqoq ko'rinmasdi. `caps.ts` va `slide.ts` tuzatildi: shu commitda 4/4 holatda bosilgan nom rasmga mos.
**Tuzatishni boshlashdan oldin yoki commitdan oldin master'ni qo'shib oling** (`git merge` — lokal asosiy papkadan).

### ❌ Tuzating
1. **Trabekula plastinkasi Shlemm kanali ichiga kirgan.** `limbus.ts`, `for (let k = 0; k < 4; k++)`: to'rtinchi plastinka (k = 3, x 41,5–53,2)
   bo'shliqni kesib o'tadi (`docs/qa/CL-review-CX-8-canal.jpg`). `plateCeiling` butun devorning eng past nuqtasidan olingan, egri sirtda yetarli emas.
   **Mezon:** hech bir plastinka nuqtasi bo'shliq ellipsi ichida emas (hamma z da), plastinkalar kanalning ichki devori oldida tugaydi.
2. **Animatsiyada masshtab noto'g'ri.** `index.ts`: `overviewScale = 0.215`, sahna esa "1 birlik = 10 mkm" — chizg'ichdagi "200 mkm" aslida ~930 mkm.
   **Mezon:** umumiy ko'rinish haqiqiy o'lchamda (masshtab 1), kamera uzoqlashadi, to'xtaganda qaytadi; chizg'ich to'g'ri.
   Diqqat: engine kesim oralig'ini yashirin guruhlar bilan birga hisoblaydi (`Engine.afterBuild` → `bounds`). Katta umumiy ko'rinish X-kesim
   slayderini cho'zib yubormasin — X, Y, Z da slayder chetdan chetgacha tekshirilsin; kerak bo'lsa handoff'da CL dan so'rang.
3. **Hujayralar oynasi kesimda bo'sh.** Z, pos 0,65 da preparatda epiteliy va stroma o'rnida oq to'rtburchak
   (`docs/qa/CL-review-CX-8-window.jpg`): to'ldirgichlar yashiriladi, hujayra tanalari esa `noCap: true` (`histology.ts`, `cellField`).
   0-kesim oynaga umuman tushmaydi (oyna z 9…19). **Mezon:** pos 0 da ham, 0,65 da ham "Hujayralar" yoqilganda preparat to'la to'qima
   ko'rsatadi, hujayra tanasi va yadrosi kesilgan holda ko'rinadi.
4. **Epiteliy hujayralari siyrak.** 360 × 100 mkm oynada 113 bazal hujayra — bittasiga ~320 mkm²; tanalar orasida bo'shliq bor.
   **Mezon:** bazal hujayralar bir-biriga tegib turadi (eni ~10–12 mkm, ustunsimon), qanotsimon va yassi qatorlar ham uzluksiz; ±15% jitter,
   katak ko'rinmaydi. Sahna ≤ 300k uchburchak.
5. **Screenshotlar yo'q.** Codex muhitida brauzer ochilmaydi, shuning uchun JPEG, 390×844 va FPS ni CL oladi. Sizdan: `CX-8-check.mjs` yangi
   holatga mos bo'lsin (sahna, oyna, pos qiymatlari), handoff'da "CL tekshiradi" deb yozilsin.

Kichik (shu tuzatishda): preparatda limb epiteliysi ostida, o'ng chetda ingichka oq tirqish bor — epiteliy va limb sirtlari tutashsin.

Tayyor bo'lgach: tsc + build + validator, lokal commit, hash'ni foydalanuvchiga bering (push kerak emas).
