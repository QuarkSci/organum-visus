# CX-9a — Ko‘z devori: sklera va xorioideya (`S1-wall`)

CL (Codex limiti tugagani uchun) · `cl/CX-9a` · 2026-12-22. Brauzerda tekshirilgan.

## Nima qilindi

Ko‘z devorining 1,3 × 0,9 mm bo‘lagi, 1 birlik = 10 mkm. To‘qqiz qavat umumiy to‘lqinli sirtlar bilan tutashadi, old o‘ng burchagi zinapoya qilib ochilgan:

1. Episklera: siyrak tolalar, mayda tomirlar.
2. Skleraning xususiy moddasi: bo‘ylama va ko‘ndalang kesilgan kollagen tutamlari, orasida yassi fibroblastlar.
3. Qo‘ng‘ir plastinka va 4. tomirlar usti plastinkasi: melanotsitlar.
5. Tomirli plastinka: tashqarida yirik (Galler), ichkarida o‘rta (Zattler) tomirlar, ularni bog‘lovchi shoxlar, oralarida melanotsitlar. Tomir devori va qoni alohida bo‘yaladi.
6. Xoriokapillyar plastinka: bitta yassi kapillyar to‘r, endoteliy yadrolari.
7. Brux membranasi (bazal kompleks).
8. Pigment epiteliysi: ko‘pburchakli hujayralar mozaikasi va yadrolar.
9. Tayoqcha va kolbachalarning tashqi qismlari. 8 va 9 dan `S2-retina` ga o‘tiladi.

Animatsiya: qon yirik tomirdan kapillyarlarga, oziq moddalar Brux membranasi orqali pigment epiteliysi va fotoretseptorlarga boradi.

## O‘zgargan fayllar

- `src/scenes/S1-wall/**` (yangi)
- `src/engine/{caps,Engine}.ts`: `userData.stain` — kesim boshqa tuzilma bo‘yog‘ini oladi, bosilgandagi nom `sid` bo‘yicha qoladi
- `src/engine/palette.ts`: yangi tuzilmalar sinfi va ranglari
- `src/ui/LayerBrackets.tsx`: ko‘p qavati raqamsiz sahnada qavslar 1, 2, 3… deb sanaladi
- `content/eye/wall.json`: faqat sklera va episkleraning H&E ranglari (atlas, 129-rasmga qarab)
- `src/scenes/S0-bulbus/index.ts`: sklera, xorioideya, tomirli parda → `S1-wall` (**AG `ag/CX-10` da shu faylda ishlayapti, birlashtirishda e’tibor**)

## Tekshiruv (Chrome + Metal, Apple M4)

| Tekshiruv | Natija |
|---|---|
| Bosilgan nom va rasm (Z va X, pos 0 va 0,65, hujayralar bilan va hujayralarsiz) | 8/8 holatda 100% mos |
| Uchburchak | kesimsiz 163k, kesim bilan ≤ 299k (byudjet 300k, zaxira kam) |
| FPS | 60 (Real, H&E + Z / X / Y kesim) |
| Konsol, 4 rejim, ajratish, animatsiya, 390 × 844 | 0 xato, telefonda kadrga sig‘adi |
| Qolgan 9 sahna (pos 0) | yangi nomuvofiqlik yo‘q; eskilari: S0-bulbus 3, S1-lens 1, S3-photoreceptor 4 nuqta |
| tsc, build, validator | o‘tdi |

## Manbalar va soddalashtirishlar

- To‘xtayev, 387-bet: sklera orqada 1,2–1,5 mm, ekvatorda ≤ 0,6 mm. Bu yerda episklera bilan 0,57 mm, ya’ni ekvatorga yaqin qiymat.
- To‘xtayev, 398–399-betlar: xorioideya 0,22–0,3 mm, Brux membranasi 1–4 mkm. Bu yerda xorioideya 0,24 mm, Brux 3 mkm.
- `docs/research/dimensions.md`: xoriokapillyar 7–10 mkm (bu yerda 10), pigment epiteliysi 14 mkm, hujayra eni 14–16 mkm.
- Ekvator sklerasi va orqa xorioideya qalinligi bitta bo‘lakda jamlangan **vakillik modeli**, aniq bir nuqta kesimi emas.
- Episklera qalinligi (50 mkm), tomirlar soni va joylashuvi sxematik.
- Tashqi qismlar faqat ikki ko‘rinadigan yuzada chizilgan, preparatda shu qavat bir tekis bo‘yaladi.
- Pigment epiteliysi hujayralari ikki oynada (kesim atrofi va ochiq burchak) alohida, qolgan joyda yaxlit qavat.
