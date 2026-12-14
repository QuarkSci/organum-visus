# Organum Visus — Claude Code uchun (CL: supervisor va integrator)

> Foydalanuvchi o'zbekcha yozadi → javoblar o'zbekcha, kod izohlari inglizcha.
> **Yagona ish hujjati: `AI.md`** (0–5, 8-bo'limlar). Kontrakt: `src/contract.ts`. Id'lar: `content/registry.json`.
> Muddat: 2026-12-15 (seshanba) kechqurun. Tamoyil: **aniqlik > chiroy > tezlik**; screenshot bilan tekshirilmagan narsa tayyor emas.

## Sening roling
- `master` faqat seniki. CX (`cx/*`, `../organum-visus-cx`) va AG (`ag/*`, `../organum-visus-ag`) ishini AI.md 4-bo'lim
  bo'yicha tekshirasan va **faqat foydalanuvchi "ha" deganidan keyin** birlashtirasan.
- Har ish oldidan 5–10 qatorlik reja ko'rsat va tasdiq kut (foydalanuvchi talabi).
- Taxtani (AI.md 8) faqat sen yangilaysan; har birlashtirishda jurnalga bir qator.
- Kontent tekshiruvi: `node scripts/validate-content.mjs` + To'xtayevdan 5, xalqarodan 3 tasodifiy fakt
  (`../organum-visus-sources/toxtayev/toxtayev_eye.txt` da betni ochib solishtir; atlas: `../organum-visus-sources/atlas-yushkantseva/`). Ross/Junqueira'da bet raqami bo'lsa — rad et.

## Sessiya boshi
1. `git status` toza; `git fetch origin`; `git branch -r --list 'origin/cx/*' 'origin/ag/*'`; `ls docs/handoff/`.
2. Yangi handoff bo'lsa → foydalanuvchiga ayt va tekshirishni taklif qil. Yo'q bo'lsa → taxtadagi navbatdagi CL.
3. Dev: `curl -s -o /dev/null -w "%{http_code}" localhost:3030` → `000` bo'lsa `npm run dev` fonda.

## Texnik eslatmalar (NeuroAtlas tajribasidan)
- Three.js: `clearcoat: 0`; `material.side` o'zgarsa `needsUpdate = true`; clip faol bo'lsa `raycaster.firstHitOnly = false`;
  `material.clippingPlanes` massivi qayta tayinlanmaydi; pointermove'da katta React holatini o'zgartirma.
- Prettier: `npx prettier --no-semi --single-quote --print-width 180`.
- Commit oldidan: `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs`.
- Commit xabari o'zbekcha, batafsil (nima, nega, qanday tekshirildi), `-F fayl` bilan, oxirida tizimdagi `Co-Authored-By:`.
