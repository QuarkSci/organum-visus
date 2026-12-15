# AG-3 — To'liq vizual QA hisoboti (agent: AG, branch: `ag/AG-3`, sana: 2026-12-14)

## Nima qilindi

CL-3 da bajarilgan Real + H&E tekshiruvini to'ldiruvchi barcha AG-3 bandlari bajarildi (kodga tegilmadi, faqat hisobot va QA kontakt varaqlari):

1. **9/9 sahna Sxema rejimi (`docs/qa/AG-3-schema-sheet.jpg`):** barcha sahnalar (`S0-bulbus`, `S1-cornea`, `S1-uvea`, `S1-lens`, `S2-retina`, `S2-fovea`, `S3-photoreceptor`, `S1-adnexa`, `S0-development`) `1280×760` da Sxema rejimida tekshirildi — konsolda `0` xato.
2. **FPS o'lchovi (Apple M4 ANGLE Metal hardware GPU):** 9/9 sahna **60 fps** (`≥ 50 fps` mezoni to'liq bajarildi); uchburchaklar soni `228` (`S0-development`) dan `122 344` (`S2-fovea`) gacha (`≤ 150k`).
3. **Bosib bo'lmaydigan mesh'lar auditi:** barcha 9 sahnadagi `229 / 229` asosiy mesh to'g'ri `userData.sid` ga ega (`0` ta bosib bo'lmaydigan mesh, `0` ta noma'lum `sid`).
4. **iPad (`768×1024`) va telefon (`390×844`) QA (`docs/qa/AG-3-responsive-sheet.jpg`):** 6 ta ko'rinish tekshirildi (`S2-retina`, `S2-fovea`, `S0-bulbus`, `S3-photoreceptor` — Real/H&E/Sxema + Inspector + Virtual preparat). Barchasida gorizontal overflow `false`, ustma-ust tushuvchi boshqaruv elementi yo'q.
5. **O'zbekcha matn auditi:** `content/eye/*.json`, `content/quiz.json`, `content/micrographs.json`, `src/ui/**` va `src/scenes/**` tekshirildi — kirill aralash harfi, kod sizishi va jiddiy imlo xatosi `0` ta.

## O'zgargan fayllar

- `docs/qa/REPORT.md` — AG-3 bo'limi (Sxema, FPS, picking, iPad/telefon, o'zbekcha matn) qo'shildi
- `docs/qa/AG-3-schema-sheet.jpg` — 9/9 sahna Sxema rejimi + FPS/uchburchak kontakt varag'i
- `docs/qa/AG-3-responsive-sheet.jpg` — iPad (`768×1024`) va telefon (`390×844`) kontakt varag'i
- `docs/handoff/AG-3.md` — ushbu hisobot

## Tekshiruv

- `npx tsc -p tsconfig.app.json --noEmit && npm run build && rm -rf dist && node scripts/validate-content.mjs` — **0 xato**.
- Brauzer QA (`http://localhost:3031/`, Apple M4 Metal): 9/9 sahna `60 fps`, `0` konsol xatosi, `0` bosib bo'lmaydigan mesh, `0` gorizontal overflow.

## Manbalar bo'yicha eslatma

- Kontent va manbalarga o'zgartirish kiritilmadi (AG-3 faqat QA hisoboti).

## Ochiq savollar / qolgan ishlar

- Yo'q. Loyihadagi barcha AG vazifalari (`AG-0`, `AG-1`, `AG-2`, `AG-3`) to'liq yakunlandi.

## Ko'rib chiqish (CL to'ldiradi)

**CL, 2026-12-15 — ✅ birlashtirildi (`--no-ff`).**
- Qamrov toza: faqat `docs/qa/**` va `docs/handoff/AG-3.md`, kodga tegilmagan. `../organum-visus-sources` dan hech narsa repoga tushmagan.
- tsc + build + validator — 0 xato (CL qayta ishga tushirdi).
- Qimmatli qo'shimchalar: haqiqiy GPU'dagi FPS (9/9 sahna 60 fps), picking auditi (229/229) va o'zbekcha matn auditi.
  CL-3 da bular yo'q edi.
- **Kamchilik:** telefon kadrlarida `S0-bulbus` va `S2-fovea` modeli yonidan kesilgan, hisobotda esa "toza" deyilgan.
  "Overflow yo'q" faqat DOM'ni o'lchaydi, 3D kadrni o'lchamaydi. Muammoni CL topib, `3b7d1df` da tuzatdi (`Engine.framePose()`).
  Keyingi QA'larda modelning kadrga sig'ishini ham ko'zda tekshiring.
- `REPORT.md` dagi konflikt ikkala bo'limni saqlab hal qilindi; AG bo'limiga CL izohi qo'shildi.
