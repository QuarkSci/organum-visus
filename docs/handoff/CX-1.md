# CX-1 — Kontent bazasi va validator (agent: CX, branch: cx/CX-1, sana: 2026-12-06)

## Nima qilindi

- `content/eye/` ichida registrydagi barcha 95 `sid` uchun bitta `StructureContent` yozuvi yaratildi.
- Har bir To‘xtayev manbali faktga 382–416 oralig‘idagi bet va shu betdan 4–12 so‘zli aynan iqtibos qo‘yildi.
- H&E ko‘rinishlari atlasning 59–62-bet, 125–132-rasmlariga havolalar bilan berildi.
- `docs/SOURCES.md` dagi yetti ma’lum farq tegishli yozuvlarning `diff[]` maydoniga kiritildi.
- 95 savolli viktorina qo‘shildi; shundan 12 tasi `he-slide`.
- Bog‘liqliksiz validator JSON sxemasi, 95/95 qamrov, manbalar formati, iqtibosning sahifada borligi hamda ixtiyoriy `micrographs.json` litsenziya/fayl qoidalarini tekshiradi.

## O‘zgargan fayllar (hammasi vazifaning “Tegadigan fayllar” ro‘yxatida)

- `content/eye/{adnexa,bulbus,cornea,development,fovea,lens,photoreceptor,retina,uvea}.json`
- `content/quiz.json`
- `scripts/validate-content.mjs`
- `docs/handoff/CX-1.md`

## Tekshiruv

```text
for f in content/eye/*.json; do node scripts/validate-content.mjs; done
node scripts/validate-content.mjs
✅ Kontent valid: 95/95 id, 95 savol
```

Loyihada hali `package.json` va `tsconfig.app.json` yo‘q, shuning uchun `tsc` va build tekshiruvlari skelet kelgach CL tomonidan bajariladi.

## Manbalar bo‘yicha eslatma (ikkilangan faktlar)

- Dua qavati To‘xtayevda alohida berilmagan; u faqat xalqaro manba bilan `extra`/`emphasis` sifatida qayd etildi.
- Xorioideya qalinligi birligi, Boumen nomi, shox parda qalinligi, qizil kolbacha cho‘qqisi, RPE tabiati va iris oldingi yuzasi bo‘yicha darsliklar farqi `diff[]`da neytral ifodalandi.
- Qo‘shimcha faktlar faqat RPE tight junctionlari, stromal proteoglikanlar va gavhar kristallinlari bilan cheklandi; noaniq xalqaro fakt kiritilmadi.

## Ochiq savollar / qolgan ishlar

- CL import yuklagichining JSON modul yo‘llari bilan `content/eye/` nomlari mosligini integratsiyada tekshirsin.
- AG-0 `content/micrographs.json` qo‘shganda validator uning `embed` fayllari va ND bo‘lmagan litsenziyasini avtomatik tekshiradi.

## Ko‘rib chiqish (CL to‘ldiradi)

