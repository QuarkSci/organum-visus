# Organum Visus 3D — Ko'ruv a'zosi gistologiyasi

Ko'z gistologiyasi bo'yicha interaktiv 3D atlas. Bitta uzluksiz zoom bilan **a'zo → qavat → hujayra → organella**
darajalariga tushiladi. Istalgan joyni kesib, kesimni **gematoksilin–eozin (H&E) preparati** ko'rinishida ko'rish mumkin.
Yonida shu tuzilmaning haqiqiy mikrofotosi turadi. Har bir fakt manbasi va beti bilan ko'rsatiladi.

Toshkent davlat tibbiyot universiteti · Gistologiya, 14-mavzu "Ko'ruv a'zosi".

**Sayt:** https://quarksci.github.io/organum-visus/

| Ko'z olmasi | To'r parda — virtual H&E preparat |
|---|---|
| ![Ko'z olmasi](docs/qa/CL-3-S0-bulbus-real.jpg) | ![To'r parda H&E](docs/qa/CL-3-S2-retina-he.jpg) |
| **Sariq dog' va ko'r dog'** | **Tayoqcha va kolbacha** |
| ![Fovea](docs/qa/CL-3-S2-fovea-real.jpg) | ![Fotoretseptorlar](docs/qa/CL-3-S3-photoreceptor-real.jpg) |

## Imkoniyatlar

- **9 ta 3D sahna** (hammasi kodda, prosedural; 8 tasida o'lchamlar haqiqiy masshtabda va ekranda masshtab chizg'ichi, taraqqiyot sahnasi sxematik):

  | Sahna | Nima ko'rsatiladi |
  |---|---|
  | Ko'z olmasi | meridional kesma: 3 parda, kameralar, gavhar, shishasimon tana, ko'ruv nervi |
  | Shox parda va limb | 5 qavat (535 mkm), limb, trabekula, Shlemm kanali; suvsimon suyuqlik va glaukoma animatsiyasi |
  | Tomirli parda | rangdor parda, kiprikli tana, xorioideya + Brux membranasi; qorachiq reaksiyasi |
  | Gavhar | kapsula, epiteliy, yadro kamonlari, tolalar, Sinn bog'lami; akkomodatsiya |
  | To'r parda ⭐ | 10 qavat, 7 xil hujayra, RPE va tomirlar; vertikal yo'l va konvergensiya |
  | Sariq dog' va ko'r dog' | fovea, foveola, FAZ, ko'ruv nervi diski, g'alvirsimon plastinka |
  | Tayoqcha va kolbacha | tashqi segment disklari, RPE; fototransduksiya, disk yangilanishi |
  | Qovoq va ko'z yoshi apparati | tarzus, Meybomiy bezlari, ko'z yoshi bezi va drenaj |
  | Ko'z taraqqiyoti | ko'z pufakchasi → ko'z qadahi → gavhar pufakchasi (3 bosqich, sxematik) |

- **Uch rejim:** Real · H&E · Sxema. **Kesish** (X/Y/Z, yopiq qopqoq bilan) va **ajratish** (explode).
- **Virtual preparat (H&E):** kesim yon panelda gistologik preparatdek chiziladi. 13 xil to'qima teksturasi bor,
  ranglar Yushkantseva atlasidan o'lchangan, zoom 60× gacha. **Solishtirish** rejimida virtual preparat tanlangan tuzilmaning haqiqiy mikrofotosi bilan yonma-yon turadi (H&E birinchi).
- **Haqiqiy kesimlar galereyasi:** 91 ta ochiq litsenziyali rasm (78 ta mikrofoto va elektron mikrofoto, 13 ta chizma), 172 ta tashqi havola
  (17 tasi virtual preparat, WSI). To'liq ekranda zoom qilinadi, muallif va litsenziya ko'rsatiladi.
- **Inspector:** nomlar 3 tilda (o'zbekcha, lotincha, inglizcha), to'qima turi, faktlar ("imtihon" / "qo'shimcha"), raqamlar, klinika,
  manba chiplari (masalan, "📘 To'xtayev s.401").
- **Viktorina:** 4 xil savol — test, preparatdan topish, qavatlarni tartiblash, 3D sahnada topish. Javobdan keyin izoh va manba ko'rsatiladi.
- **Manbalar farqi:** To'xtayev bilan xalqaro darslik farq qiladigan 7 ta joy.
- **Demo:** ~1 daqiqalik avtomatik tur (ko'z olmasi → shox parda H&E → to'r parda → fovea → fototransduksiya → viktorina).

## Lokal ishga tushirish

Node.js 20+ kerak.

```bash
npm install
```

```bash
npm run dev
```

Brauzerda http://localhost:3030 ni oching. Production build va GitHub Pages yo'li bilan ko'rish:

```bash
VITE_BASE=/organum-visus/ npm run build && npm run preview:pages
```

Tekshiruvlar: `node scripts/validate-content.mjs` (kontent) va `node scripts/harvest/validate-micrographs.mjs` (mikrofotolar).
Sayt `master` ga push qilinganda `.github/workflows/pages.yml` orqali avtomatik joylanadi.

## Manbalar

1. **To'xtayev Q.R. "Gistologiya" (2019), XI bob, 382–416-betlar** — imtihon manbasi. 383 ta iqtibos so'zma-so'z va bet raqami bilan berilgan.
2. **Ross M.H., Pawlina W. *Histology: A Text and Atlas*, 8-nashr, 24-bob "Eye"** — qo'shimcha ("extra") faktlar uchun.
   Bu manbaga faqat bob bilan havola qilinadi, bet raqami ko'rsatilmaydi.
3. **Yushkantseva S.I., Bykov V.L. Gistologiya atlasi, 59–62-betlar, 125–132-rasmlar** — H&E ranglari va proporsiyalar uchun vizual etalon.
4. **Ilmiy maqolalar** (o'lchamlar: Loduca 2010, Spaide & Curcio 2011, Hendrickson 2012, Samara 2015, Jonas 1988/2003 va boshq.) —
   `docs/research/dimensions.md`.

Fakt auditi: `docs/qa/AUDIT.md`. To'xtayevdan 20 ta va Ross'dan 10 ta fakt tasodifiy tanlab tekshirilgan, 30/30 to'g'ri chiqqan.
Vizual QA hisoboti: `docs/qa/REPORT.md`.

## Litsenziyalar va mualliflik huquqi

- **Mikrofotolar** (`public/micro/`) — mualliflarning o'z litsenziyalari ostida: CC BY, CC BY-SA, CC0 yoki public domain.
  Har bir rasmning muallifi, manbasi va litsenziyasi [`ATTRIBUTION.md`](ATTRIBUTION.md) da va saytda rasm ostida ko'rsatilgan. ND (*NoDerivatives*)
  yoki litsenziyasi noaniq rasmlar saytga ko'chirilmagan, ular uchun faqat tashqi havola berilgan. Qirqilgan rasmlar belgilangan.
- **Darsliklar mualliflik huquqi bilan himoyalangan.** To'xtayev, Ross va atlasning matni ham, rasmlari ham bu repoda yo'q.
  Saytda faqat qisqa iqtiboslar (bir-ikki satr) va bet raqamlari bor — o'quv maqsadidagi havola sifatida.
- 3D modellar va kod shu loyiha uchun yozilgan; tashqi 3D model ishlatilmagan.
- Sayt o'quv qo'llanmasi. Tibbiy tashxis yoki davolash uchun mo'ljallanmagan.

## Taqdimot rejasi (2–3 daqiqa)

| Vaqt | Nima ko'rsatiladi | Nima aytiladi |
|---|---|---|
| 0:00–0:20 | Bosh sahifa, ko'z olmasi aylantiriladi | "Bu atlas ko'zni gistologik darajada ko'rsatadi: ikki marta bosib a'zodan qavatga, qavatdan fotoretseptor disklarigacha tushamiz." |
| 0:20–0:50 | Shox parda → **H&E** → kesish → virtual preparat → **Solishtirish** | "Istalgan joyni kesamiz — kesim H&E preparatga aylanadi. Yonida haqiqiy mikrofoto turadi, bosilsa muallif va litsenziyasi chiqadi." |
| 0:50–1:25 | To'r parda → qavatni bosish → Inspector → "Vertikal yo'l" animatsiyasi | "Har bir faktda manba: imtihon faktlarida To'xtayev beti, qo'shimchalarda Ross bobi. 10 qavat, 7 hujayra, signal yo'li." |
| 1:25–1:50 | Fovea va ko'r dog' → Tayoqcha va kolbacha → "Fototransduksiya" | "Haqiqiy o'lchamlar: fovea 1,5 mm, disk 1,76 × 1,92 mm, lamina 400 mkm." |
| 1:50–2:20 | **Viktorina** (qavatlarni tartiblash yoki 3D'da topish) → **Manbalar farqi** | "O'zini tekshirish uchun viktorina. Darsliklar farq qiladigan joylar alohida ko'rsatilgan." |
| 2:20–2:40 | `docs/qa/AUDIT.md` va ATTRIBUTION | "Faktlar mustaqil audit qilingan, saytga joylangan rasmlar ochiq litsenziyali, qolganlari manbaga havola." |

Vaqt kam bo'lsa, **Demo** tugmasi butun yo'lni ~1 daqiqada avtomatik ko'rsatadi.
