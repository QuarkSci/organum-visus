# Organum Visus — agentlar uchun (Codex = CX, Antigravity = AG)

**Avval `AI.md` ni o'qing** (1–4-bo'limlar + o'z bo'limingiz: CX → 6, AG → 7; taxta → 8).
Kontrakt: `src/contract.ts`. Tuzilma id'lari: `content/registry.json`. Manbalar va ma'lum farqlar: `docs/SOURCES.md`.

Eng muhimlari:
- Siz — bajaruvchisiz. **`master`ga hech qachon yozmang.** O'z worktree'ingizda ishlang: Codex →
  `../organum-visus-cx` (branch `cx/<id>`, port 3032); Antigravity → `../organum-visus-ag` (branch `ag/<id>`, port 3031).
- Faqat vazifangizning **"Tegadigan fayllar"** ro'yxatini o'zgartiring. `src/contract.ts`, `content/registry.json`,
  `AI.md` ga tegmang: kerak bo'lsa handoff'da so'rang.
- **Himoyalangan manbalar repodan tashqarida:** `../organum-visus-sources/` (To'xtayev matni va rasmlari, Yushkantseva
  atlasi). Ularni o'qing, lekin repoga, `public/` ga yoki saytga **ko'chirmang**.
- Har bir To'xtayev fakti: `page` + aynan `quote` (`../organum-visus-sources/toxtayev/toxtayev_eye.txt` dan). Ross/Junqueira: faqat `chapter`,
  **bet raqamini to'qimang**. Ishonchingiz komil bo'lmagan faktni yozmang.
- 3D: har bosiladigan mesh `userData.sid`; material faqat `ctx.material(sid)`; ko'p hujayra = InstancedMesh; ≥ 50 fps.
- Tugagach: `docs/handoff/<id>.md` (shablon AI.md 4) → commit (o'zbekcha xabar) → `git push -u origin <branch>` →
  foydalanuvchiga 5 qatorlik xulosa. Noaniqlik bo'lsa to'xtang va handoff'da savol yozing.
- Commit oldidan: `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs`
  (skelet hali yo'q bo'lsa faqat validator).
- Javoblar o'zbekcha, kod izohlari inglizcha.
