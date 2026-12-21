# CX-7 — v2 kontenti va hujayra modellari (CX, cx/CX-7, 2026-12-21)

## Nima qilindi

A qismida 17 tuzilma uchun gistologiya, vazifa va H&E tavsifi yozildi. Oltita yangi L2 tuzilmaning har biriga savol qo‘shildi. Sklera, kiprikli mushak va kiprikli o‘simta uchun uchta tartiblash mashqi, mushak uchun qo‘shimcha tanlov savoli bor.

## O‘zgargan fayllar

- content/eye/wall.json, content/eye/uvea.json, content/eye/cornea.json
- content/quiz.json, content/registry.json (17 yozuvning pending va tox maydonlari)
- docs/research/dimensions.md, docs/handoff/CX-7.md

## Tekshiruv

TypeScript va production build muvaffaqiyatli yakunlandi. Vite asosiy JS fayli 1200 kB chegarasidan oshishini bildirdi. Validator mahalliy To‘xtayev matni bilan 112/112 id, 0 pending, 105 savolni tasdiqladi.

## Manbalar bo‘yicha eslatma

Sklera tutamlari uchun 387-bet, kornea plastinkalari uchun 389-bet, kiprikli tana va xorioideya uchun 396–399-betlar tekshirildi. Skleraning uch qavatga ajratilishi va xoriokapillyar endoteliy fenestralarining yo‘nalishi Ross 8e, 24-bobga tayandi. Kiprikli bazal plastinka yozuvi stromaga qaragan pigmentli epiteliy bazal membranasini ifodalaydi. Limb hujayrasi diametri va kornea lamellasi qalinligi uchun tadqiqot havolalari o‘lchamlar jadvalida berildi.

## Ochiq savollar / qolgan ishlar

A qismi mahalliy c51f753 asosida tayyorlandi. B qismi uchun AG-5 birlashgan master, organic.ts, _example.ts va hujayra ko‘ruvchi kerak. Mahalliy master nusxasida bu fayllar yo‘q. Modellar va kontakt varaq keyingi bosqichda.

## Ko‘rib chiqish (CL to‘ldiradi)

**CL, 2026-12-21 — A qism ✅ birlashtirildi** (lokal klondan, push qilinmagan: Codex muhitida github.com DNS yo'q).
Qamrov ✅, tsc + build ✅, validator 112/112 / 0 pending / 105 savol. To'xtayev 5/5 ✅ (387, 396, 398-betlarda iqtibos aynan).
Xalqaro: `limbal-stem` ✅, `choriocap-endo` ✅, `ciliary-basal` 3-fakti noaniq edi — CL tuzatdi: "Orqada xorioideyaning Brux membranasiga
(bazal kompleks) davom etadi." B qism: `git fetch /Users/apple/Documents/Loyihalar/organum-visus master && git merge FETCH_HEAD`, keyin 14 model.

