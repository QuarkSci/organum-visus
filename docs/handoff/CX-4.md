# CX-4 — Ko‘zning yordamchi apparati va taraqqiyoti (agent CX, `cx/CX-4`, 2026-12-12)

## Nima qilindi

- `S1-adnexa` yuqori qovoqning sagittal blokini ko‘rsatadi. Unda teri, aylana mushak, levator, tarzal plastinka, Meybomiy bezlarining bosh yo‘li va yon bo‘lakchalari, kon’yunktiva, Seys va Moll bezlari hamda kipriklar bor.
- Ko‘z yoshi bezining atsinuslarida seroz hujayralar markaziy bo‘shliqni, mioepitelial hujayralar esa tashqi qavatni hosil qiladi. Medial drenaj alohida tasvirlanadi: ikkita kanalcha umumiy yo‘lga, qopchaga va ko‘z yoshi–burun kanaliga tutashadi.
- `S0-development` klaviatura bilan boshqariladigan uch bosqichli slayder orqali ko‘z pufakchasi, ikki devorli ko‘z qadahi va ektodermadan ajralgan gavhar pufakchasini ko‘rsatadi. Har bosqichda qisqa izoh bor. Sxematik sahnada sonli masshtab yashiriladi.

## O‘zgargan fayllar

- `src/scenes/S1-adnexa/{index,geometry,lid,lacrimal}.ts`
- `src/scenes/S0-development/{index.ts,control.css}`
- `docs/qa/CX-4-*.png` va `docs/handoff/CX-4.md`

## Tekshiruv

- TypeScript, Vite build va kontent validatori o‘tdi. Validator 95/95 ID va 95 savol uchun 0 xato berdi. Vite asosiy to‘plam hajmi haqida ogohlantirdi.
- Chrome’da Meybomiy bezi bosilganda Inspector ochildi. Qovoq qavatlarini ajratish, H&E kesimi va virtual preparat tekshirildi. Slayderda har uch bosqich, klaviatura, til almashishi va sahnadan chiqib qaytganda boshqaruvning qayta yaratilishi tekshirildi.
- Apple M4, Chrome ANGLE Metal, 900 × 560. Barcha o‘lchangan holatlarda 60 FPS. Qovoq sahnasida Real rejimida 52 144, H&E kesimi va ajratilgan qavatlarda 138 758 ta uchburchak chizildi. Taraqqiyotning uchinchi bosqichida 1 124 ta uchburchak chizildi.
- Ekran tasvirlari. [Qovoq va ko‘z yoshi apparati](../qa/CX-4-adnexa-schema.png) · [H&E kesimi](../qa/CX-4-adnexa-he.png) · [Ko‘z qadahi](../qa/CX-4-development-cup.png) · [Gavhar pufakchasi](../qa/CX-4-development-lens.png).

## Manbalar bo‘yicha eslatma

- Qovoq tuzilishi To‘xtayevning 412–415-betlari va 11.13-rasmiga tayangan. Qovoq kesimi masshtabi 1 birlik = 0,1 mm. Ko‘z yoshi bezining hujayraviy kesimi ko‘rinish uchun kattalashtirilgan. Bez va medial drenaj bitta sahnada yonma-yon joylashtirilgan.
- Taraqqiyot bosqichlari To‘xtayevning 384–386-betlari, 11.2–11.3-rasmlariga asoslangan. Bosqichlar shakl o‘zgarishini ko‘rsatadigan sxema. Darslik rasmlari vizual etalon sifatida ishlatildi.
- Seroz va mioepitelial hujayralarning ikkala geometriyasi ham amaldagi `glandula-lacrimalis` ID orqali tanlanadi. Taraqqiyot qismlari umumiy `development` ID orqali mavzuning Inspector panelini ochadi.

## Ochiq savollar / qolgan ishlar

- Sahna tuzilishi va skrinshotlar CL ko‘rigiga tayyor.

## Ko‘rib chiqish (CL to‘ldiradi)
