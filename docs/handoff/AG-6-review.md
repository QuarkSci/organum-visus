# AG-6 — CL ko'rigi (2026-12-21): 🔧 tuzatish kerak

Branch: `ag/AG-6` (`a34f5cc`). Tekshiruv: Apple M4 GPU, 1280×760 va tor panel, master + CX-7 B bilan birga.

## ✅ Qabul qilindi
- AG-5 tuzatishlari (`5e452b6`): CellViewer kadrga sig'diradi, yorliqlar hujayra ustidan o'tmaydi; `_example` hujayralari kesim oynasida.
- 7 hujayra modeli (rod, cone, bipolar, horizontal, amacrine, ganglion, muller) — ochiladi, qismlar to'g'ri.
- S2-retina: 10 qavat `organicSlab`, 1–10 qavslar, H&E + kesim + virtual preparat; 10/10 sahna ochiladi, konsol 0, 154k uchburchak.

## ❌ Tuzating (shu branchda, keyin push)
1. **Hujayralar muntazam katakda** (`src/scenes/S2-retina/index.ts:161–512`: `for (x …; x += 22)` sikllari). AI.md 10.1.2: `scatter2D`
   (Poisson-disk) + `instanceCells` jitter (±15% o'lcham, burilish). Qatorlar ko'rinmasin.
2. **Atlas uslubi yo'q:** ONL, INL va GCL — zich, bir-biriga tegib turgan yadro qatorlari (ONL 8–10 yadro qalinligida, INL 4–6, GCL 1–2),
   H&E da to'q binafsha (atlas 129-rasm, foydalanuvchi bergan illyustratsiya). Hozir siyrak sharchalar va tayoqlar.
   Hujayra zichligi kesim yuzasi yonidagi "oyna"da (10.1.2), qolgan hajm qavat sirti — byudjet ≤ 300k.
3. **Qavslarda raqam ikki marta** ("1 1. Pigmentli qavat"): registry nomidagi `^\d+\.\s*` ni `LayerBrackets` da olib tashlang.
4. **Tor ekran / telefon:** qavs yorliqlari o'ng chetdan kesilmasin (kerak bo'lsa faqat raqam + hover'da nom), 1 va 10 header/dock ostida qolmasin.
5. Screenshotlar: `docs/qa/AG-6-fix-*.jpg` (Real, H&E + kesim, Hujayralar, 390×844), FPS va uchburchak soni handoff'da.
