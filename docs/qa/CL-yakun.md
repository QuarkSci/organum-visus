# Yakuniy tuzatishlar va qayta tekshiruv (CL, 2026-12-24, `cl/yakun`)

## Tuzatildi
- **Kesish:** `S0-bulbus`, `S2-fovea`, `S0-development` modellari oldindan yarim ochiq, odatiy kesim esa orqadagi yarmining o'rtasidan o'tardi: gavhar, shox parda,
  ko'ruv nervi, foveola va 22 kunlik ko'z pufakchasi yo'qolardi. Endi ochiq yuzaning o'zidan o'tadi (`userData.cutBox`, `Engine.cutBounds`).
- **Telefon, hujayra oynasi:** keng modellarda yorliqlar ustida va ostida, model yopilmaydi. Uzun nomlar kesilmay, ikkinchi qatorga o'tadi (hamma o'lchamda).
- **Telefon, `S3-photoreceptor`:** sozlama qatori ochilganda model yuqoriga suriladi, sinaps ko'rinadi. Balandligi sig'maydigan modellar biroz uzoqdan olinadi.
- **768 px:** preparat va ma'lumot oynasi orasiga sig'magan nom qisqaradi, panel ostiga kirmaydi.
- **H&E:** ko'z yoshi, Meybomiy va Seys bezlari och sitoplazmali. Rang haqiqiy H&E rasmdan (PMC13238145, 8- va 15-rasm) o'lchanib, biroz iliqlashtirildi.
- **`S0-development`:** besh to'qimaning rangi 4 rejimda farqlanadi (`dev-*`, `palette.ts`); bu ranglar shartli.
- **Oq fon, Real:** fotoreseptor qismlari va Myuller hujayrasi to'qroq. Qora fonda o'zgarmadi.

## Tekshiruv
| Nima | Natija |
|---|---|
| 10 sahna × 4 rejim × 2 fon × kesim (160 ta holat) | konsol 0 |
| Panel va nomlar ustma-ustligi: 10 sahna × 9 holat × 4 o'lcham (1440, 1280, 768, 390) | 0 |
| 768 px: preparat + ma'lumot oynasi, uz va en (54 ta holat) | 0 |
| 39 hujayra modeli × 3 til, 390 va 1280 px (234 ta holat) | kesilgan yoki ustma-ust nom 0 |
| Viktorina, qidiruv, demo, til, mavzu, chap panel, pastki panel | o'tdi |
| fps (alohida, 1440×900@2x, oq fon, kesim bilan) | 60–61 |
| Uchburchaklar, eng ko'pi | 297 872 (`S1-wall`, oldingidek), chegara 300 000 |
| tsc, build, validator, CX-11a/b geometriya testlari | o'tdi, 112/112 |

Faktlar: To'xtayev 394, 398, 403, 406, 414-betlar matn bilan solishtirildi, 5/5 mos. Xalqaro 3 ta fakt (rangdor pardaning oldingi yuzasi uzluksiz epiteliysiz,
ichki chegaralovchi membrana va Myuller hujayralari, lamina cribrosa) ochiq manbalar bilan mos: eyewiki.org, PMC3259577, PMC4940978, PMC5295768.
Ross kitobining o'zi qo'limizda yo'q, shuning uchun bob iqtibosi kitobdan tekshirilmagan.

Qolgani: haqiqiy iPhone/iPad'da sinash (foydalanuvchi).
