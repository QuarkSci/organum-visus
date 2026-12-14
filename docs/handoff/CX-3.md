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

## CX-1 va CX-2 ko‘rigidan qolgan tuzatishlar (2026-12-12)

- [CX-2 ko‘rigi](CX-2.md) asosida limb va oldingi segment markaziy gistologik blok bilan bir xil 10 mkm birlikda qayta qurildi. Periferik shox parda 650 mkm, rangdor pardaning asosiy qismi 400 mkm, kiprikli tana 700 mkm atrofida. Limbning tashqi cho‘zilishi 1,2 mm, trabekulyar to‘rning eng uzun plastinkasi 600 mkm, Shlemm kanali 280 × 40 mkm. Oldingi kamera o‘q bo‘ylab 3,0 mm. Kesim chegaralari va oqim zarrachalari ko‘rgazmali tanlangan.
- Ko‘z olmasi modelida shox parda qalinligi markazdagi 0,55 mm dan periferiyadagi 0,675 mm gacha asta ortadi. Qalinlik shox parda yuzasiga normal yo‘nalishda o‘lchandi. [Markaziy qalinlik meta-tahlili](https://pubmed.ncbi.nlm.nih.gov/10734239/) · [Periferik qalinlik tadqiqoti](https://pmc.ncbi.nlm.nih.gov/articles/PMC3938742/).
- [CX-1 ko‘rigi](CX-1.md) asosida xorioideya farqiga orqa qutb va periferiyaning miqdorlari qo‘shildi. Oltita shablon izoh o‘z mavzusiga mos yozildi. Dua qavatining aniq izohi saqlandi. Boumen membranasi nomi `typo` sifatida belgilandi. Bruxning 399-betdagi iqtibosi 1–4 mkm sonini ham qamraydi. [Xorioideya o‘lchovlari](https://pubmed.ncbi.nlm.nih.gov/19232559/).
- Qorachiq, tashqi chegaralovchi tuzilma va ichki yadroviy qavatning umumiy `extra` funksiyalari refleks, yopishuv birikmalari va ON/OFF bipolyar javobiga aniqlashtirildi. [Qorachiq refleksi](https://www.aao.org/education/image/pupillary-pathways) · [Tashqi chegaralovchi tuzilma](https://www.ncbi.nlm.nih.gov/books/NBK11533/) · [ON/OFF bipolyar yo‘llari](https://www.ncbi.nlm.nih.gov/books/NBK11521/).
- TypeScript, Vite build va validator qayta o‘tdi. Chrome sinovida suvsimon suyuqlik venalargacha yetdi, glaukoma holatida trabekulyar to‘siq ko‘rindi hamda H&E virtual preparati ochildi. Markaziy blokda stromaga ikki marta bosilganda kamera blokka yaqinlashdi. Apple M4’da H&E, kesish va qavatlarni ajratish bilan 60 FPS o‘lchandi.
- Ekran tasvirlari. [Bir masshtabdagi limb va shox parda](../qa/CX-3-followup-angle.png) · [Suvsimon suyuqlikning venaga chiqishi](../qa/CX-3-followup-flow.png) · [Markaziy blokka yaqinlashtirilgan ko‘rinish](../qa/CX-3-followup-micro.png).

## Ko‘rib chiqish (CL to‘ldiradi)

### CL ko'rigi — 2026-12-14 (`21bd974`) — ✅ birlashtirildi

- **Doira:** faqat `src/scenes/S0-bulbus|S1-cornea|S1-uvea|S1-lens`, `content/eye/{bulbus,cornea,retina,uvea}.json`, `docs/`. Kontrakt va registry'ga tegilmagan.
- **Tekshiruv:** master + CX-3 birlashmasida tsc, build va validator (95/95 id, 95 savol) 0 xato.
- **O'lchamlar (bounding box, sahna birligida):** iris diametri 12,0 mm, qalinligi ~400 mkm (5 qavat: 8 + 55 + 283 + 34 + 20 mkm);
  sfinkter halqasi ~0,75 mm kenglikda; xorioideya 285 mkm (suprachoroid 30, tomirli 242, xoriokapillyar 10, Brux 3 mkm);
  gavhar 9,4 × 4,0 mm. Hammasi etalon va AG-0 morfometriyasiga mos.
- **Limb (CX-2 ko'rigidagi asosiy talab):** endi bitta 10 mkm birlikda — periferik shox parda, iris va kiprikli tana nisbatlari to'g'ri, oldingi kamera ~3 mm. ✓
- **Kontent tuzatishlari To'xtayev matnida tasdiqlandi:** shox parda 0,8–0,9 mm (218-qator), Boumen "limitans interna" (259), xorioideya "0,22–0,3 mkm" (601),
  yodopsin 625 nm (849). L-kolbacha cho'qqisi ~560 nm — to'g'ri.
- **Screenshotlar:** `docs/qa/CL-review-CX3-uvea-he.png`, `CL-review-CX3-lens-he.png`.
- **Kichik eslatmalar (bloklamaydi):** iris X kesimida preparat paneli butun 12 mm maydonni ko'rsatgani uchun 400 mkm qavatlar ingichka chiziq bo'lib
  qoladi — bu CL tomonidagi preparat zoom'i masalasi (CL-1b). Gavhar yarim modeli sababli Z kesimining o'rtasi ekvatordan o'tmaydi; tushunarli.
