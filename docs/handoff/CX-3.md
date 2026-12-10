# CX-3 — Tomirli parda va gavhar (agent CX, `cx/CX-3`, 2026-12-10)

## Nima qilindi

- `S1-uvea`da rangdor pardaning besh qavati, melanotsitlar, qorachiq chetidagi halqasimon sfinkter va orqa pigmentli epiteliy oldidagi radial dilatator modellashtirildi. Yorug‘likda torayish va qorong‘ida kengayish animatsiyalari qavatlar bilan birga qorachiq diametrini o‘zgartiradi.
- Kiprikli tana kesimida meridional, radial va sirkulyar mushak tutamlari, kiprikli o‘simtalar hamda ikki epitelial qavat ko‘rsatilgan. Xorioideyada tomirlar usti, tomirli, xoriokapillyar plastinkalar va Brux membranasi ajratiladi. Galler va Zattler tomirlarining turli kalibrdagi bo‘shliqlari kesimda ko‘rinadi.
- `S1-lens`da kapsula, faqat oldingi yuzadagi epiteliy, ekvatordagi yadro kamonlari, gavhar tolalari va yadrosi ko‘rsatilgan. Yonida olti burchakli tolalar ko‘ndalang kesimi kattalashtirilgan. Yaqin va uzoq animatsiyalar kiprikli halqa, Sinn bog‘lami va gavhar shaklini birga o‘zgartiradi.

## O‘zgargan fayllar

- `src/scenes/S1-uvea/{index,iris,sections}.ts`
- `src/scenes/S1-lens/{index,model}.ts`
- `docs/qa/CX-3-*.png` va `docs/handoff/CX-3.md`

## Tekshiruv

- TypeScript, ishlab chiqarish buildi va validator o‘tdi. Validator 95/95 ID va 95 savol uchun 0 xato berdi. Vite asosiy to‘plam hajmi 1 200 kB dan ortganini bildirdi.
- Chrome’da ko‘z olmasidan rangdor parda va gavharni bosib, Inspector orqali har ikki sahnaga o‘tildi. Qorachiq diametri boshlanishida 3,6 mm, yorug‘likda 2,1 mm va qorong‘ida 6,7 mm bo‘ldi. Akkomodatsiya sinovi ekvator diametri, o‘q qalinligi va gavhar markazining siljishini tekshirdi. Uzoq holatda dastlabki geometriya tiklandi.
- Apple M4, Chrome ANGLE Metal, 900 × 560. Real rejimida uvea 28 088, gavhar 55 740 uchburchak chizdi. H&E kesimida eng katta natijalar 58 886 va 117 400 uchburchak bo‘ldi. Qorachiq refleksi, akkomodatsiya va faol virtual preparat bilan ham 60 FPS o‘lchandi.
- Skrinshotlar. [Qorachiqning kengayishi](../qa/CX-3-uvea-pupil.png) · [Uvea H&E kesimi](../qa/CX-3-uvea-he.png) · [Yaqinga akkomodatsiya](../qa/CX-3-lens-near.png) · [Gavhar H&E kesimi](../qa/CX-3-lens-he.png).

## Manbalar bo‘yicha eslatma

- Iris va Brux qatlamlari To‘xtayevning 395–399-betlardagi tasnifi asosida qurildi. Iris oldingi yuzasi bo‘yicha xalqaro talqin Inspector’dagi manba farqida berilgan. Vizual etalon Yushkantseva va Bykovning 60–61-betlaridagi 127–129-rasmlar.
- Modelda iris diametri 12 mm, xorioideya bloki 285 mkm va Brux membranasi jami 3 mkm. Gavharning uzoq holatdagi ekvatorial diametri 9,4 mm, o‘q qalinligi 4,0 mm, Sinn bog‘lamining radial oralig‘i 1,3 mm. Proporsiyalar AG-0 morfometriya jadvali (commit `2efd3c6`) va darslikka tayangan. [Gavhar akkomodatsiyasi morfometriyasi](https://pubmed.ncbi.nlm.nih.gov/15571742/) · [Xorioideya qalinligi](https://pubmed.ncbi.nlm.nih.gov/19232559/).
- Iris qavatlarini ko‘rsatish uchun sektor ochilgan, Bruxning uch qatlami chetida pog‘ona bilan ochilgan. Gavhar tolalarining alohida kesimi taxminan 20 karra kattalashtirilgan. Akkomodatsiya animatsiyasi yaqin va uzoq holatlarni ko‘rsatadigan o‘quv modeli.

## Ochiq savollar / qolgan ishlar

- CL ko‘rigida irisning besh qavati va Bruxning uch qavati darslikdagi tasnifga mosligi hamda H&E va Sxema rejimlarida farqlanishi tekshiriladi.

## Ko‘rib chiqish (CL to‘ldiradi)
