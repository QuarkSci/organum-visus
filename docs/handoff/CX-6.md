# CX-6 — README va demo faktlari auditi (agent: CX, branch: cx/CX-6, 2026-12-15)

## Nima qilindi

- `origin/master` (`4da1ad5`) holatida README’ning «Imkoniyatlar» va «Taqdimot rejasi» bo‘limlari hamda `DemoTour.tsx` izohlari tekshirildi. Jadvaldagi 65 tekshiruv qatoridan 55 tasi tasdiqlandi, 10 tasida aniqlashtirish yoki tuzatish kerak.
- Galereyadagi 91 ta joylangan tasvir 78 ta mikrofoto (EM ham kiradi) va 13 ta chizmadan iborat. 172 ta tashqi havolaning 17 tasi WSI. Virtual preparat uchun 13 tekstura va 60× zoom chegarasi kodda tasdiqlandi.
- Shox pardaning 5 qavati va retinaning 10 qavati To‘xtayevda tasdiqlandi. 535 mkm markaziy shox parda qalinligi, 1,5 mm fovea, 1,76 × 1,92 mm disk va 400 mkm lamina sahnalardagi qiymatlar hamda `dimensions.md` bilan mos.
- Demo olti qadamdan iborat. Animatsiyalarga moslangan taymerlar yig‘indisi 55,5 soniya. Sahna tayyor bo‘lishini kutish shu yig‘indiga qo‘shiladi.

## O‘zgargan fayllar

- [docs/qa/CX-6.md](../qa/CX-6.md) — da’volar, dalillar va taklif qilingan aniq ifodalar.
- [docs/handoff/CX-6.md](CX-6.md) — CL uchun topshirish.

## Tekshiruv

- `git fetch origin` bajarildi. CX worktree avvaldan `cx/CX-6` branchida edi va boshlang‘ich commit yangilangan `origin/master` bilan aynan bir xil chiqdi. `npm i --no-audit --no-fund --fetch-retries=0` muvaffaqiyatli yakunlandi.
- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` muvaffaqiyatli. 95/95 id va 95 savol valid. Vite asosiy chunk hajmi haqida ogohlantirish berdi.
- `node scripts/harvest/validate-micrographs.mjs` — 0 xato, 263 yozuv va 91 JPEG tekshirildi.
- Jadvaldagi qisqa To‘xtayev iqtiboslari ko‘rsatilgan betlardan topildi. UI xatti-harakati va vaqt statik kod bo‘yicha tekshirildi.

## Manbalar bo‘yicha eslatma

- To‘xtayev 388-betda markaziy shox parda uchun 0,8–0,9 mm beradi. 535 mkm `dimensions.md` §3 dagi tirik ko‘zga mos model qiymati. To‘xtayevning 410-betidagi taxminan 2 mm sariq dog‘ uchun, modeldagi 1,5 mm fovea diametri uchun.
- `fovea.json` fovea, disk va g‘alvirsimon plastinkani tavsiflaydi. Ularning README’dagi sonlari `dimensions.md` §7 va `S2-fovea/layout.ts` orqali tasdiqlandi.
- Ross uchun faqat 8-nashr, 24-bob ko‘rsatildi. Boshqa ilovalar haqidagi umumiy iborani tekshirilgan loyiha manbalari tasdiqlamadi.

## Ochiq savollar / qolgan ishlar

- CL uchun README’dagi tuzatishlar: 91 ta tasvir tarkibi va litsenziya ifodasi, taraqqiyot bosqichlari, sakkiz o‘lchamli sahna va sxematik taraqqiyot sahnasi, sahnalar orasidagi o‘tish, H&E solishtirish va litsenziyaning ko‘rinish shartlari, To‘xtayev beti va Ross bobi farqi. Boshqa ilovalar haqidagi ibora uchun qiyosiy dalil keltirish yoki loyihaning o‘z imkoniyatini ta’riflash mumkin.
- CL uchun demo sharhi: kartaning joylashuvi desktopda yuqori panel ostida, tor ekranda pastda. Tur davomiyligi README’dagi taxminiy bir daqiqaga mos.

## Ko‘rib chiqish (CL to‘ldiradi)

**✅ Qabul qilindi (2026-12-15, CL, `529773d`).** 10 ta ❌ qayta tekshirildi — hammasi to‘g‘ri (faktik xato yo‘q, ifoda aniqligi).
To‘xtayevdan 6 ta iqtibos o‘z betida topildi (386, 388 ×2, 401, 405, 411); Ross/Junqueira bet raqami yo‘q. README’dagi 9 ta ibora va
`DemoTour.tsx` izohi CL tomonidan keyingi commitda tuzatildi (L91 da qiyosiy da’vo o‘rniga loyihaning o‘z ta’rifi).
