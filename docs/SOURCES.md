# Manbalar va ma'lum farqlar

> Himoyalangan manbalar (kitob matni, kitob va atlas rasmlari) `~/Documents/Loyihalar/organum-visus-sources/` da,
> **git'ga kirmaydi va saytga qo'yilmaydi**. Internetdagi kesimlar: `content/micrographs.json` (embed + link, AG-0).

## Kitoblar
| Kod | Kitob | Qism | Qanday iqtibos qilinadi |
|---|---|---|---|
| `toxtayev` | To'xtayev Q.R. *Gistologiya*, 2019 (lotin yozuvi) | XI bob, 382–416-betlar | `page` + `quote` (aynan 4–12 so'z). Matn: `../organum-visus-sources/toxtayev/toxtayev_eye.txt` |
| `yushkantseva` | Yushkantseva S.I., Bykov V.L. *Gistologiya atlasi* (o'zbekcha, kirill) | 59–62-betlar, 125–132-rasmlar | `page` + `fig`. Rasm va matn: `../organum-visus-sources/atlas-yushkantseva/` |
| `ross` | Ross M.H., Pawlina W. *Histology: A Text and Atlas*, 8e | Ch 24 "Eye" | `chapter: 'Ross 8e, Ch 24 Eye'` — **bet yozilmaydi** |
| `junqueira` | Mescher A.L. *Junqueira's Basic Histology*, 16e | Ch 23 "The Eye and Ear: Special Sense Organs" | `chapter: 'Junqueira 16e, Ch 23'` — **bet yozilmaydi** |

To'xtayev betlari bo'yicha xarita: 382 sezgi a'zolari umumiy · 383 rasm 11.1 · 384–386 taraqqiyot · 386–387 umumiy
tuzilish, sklera · 387–391 shox parda, limb, Shlemm · 392–394 gavhar, shishasimon tana · 394–398 rangdor parda, kiprikli
tana, suvsimon suyuqlik · 398–399 xorioideya, Brux · 400–403 to'r parda, 10 qavat · 403–406 fotoretseptorlar ·
406–408 bipolyar, gorizontal, amakrin, ganglionar, glia · 408–410 pigment epiteliy · 410–411 sariq dog', ko'r dog' ·
411–412 regeneratsiya, qon ta'minoti · 412–416 yordamchi apparat.

## Ma'lum farqlar (CX-1 `diff[]` ga kiritadi, CL tekshiradi)
Ohang neytral bo'ladi: "To'xtayevda: … · Xalqaro darsliklarda: … · Imtihonda: To'xtayev javobi; bilib qo'ying: …".

| # | Mavzu | To'xtayev | Xalqaro (Ross/Junqueira) | Tur |
|---|---|---|---|---|
| 1 | Xorioideya qalinligi | 398: "0,22-0,3 mkm", chetda "0,1-0,15 mkm" | taxminan 0,1–0,3 **mm** (mkm emas) | typo |
| 2 | Boumen membranasining lotincha nomi | 389: "(lamina limitans interna) yoki Boumen" | lamina limitans **anterior** (Bowman's layer) | typo |
| 3 | Shox parda qalinligi | 388: markazda 0,8–0,9 mm | markazda ≈0,5 mm, chetda ≈0,7 mm atrofida (CL tekshiradi) | number |
| 4 | Qizil kolbacha pigmenti | 405: "yodopsin … qizil (625 nm)" | L-kolbacha yutilish cho'qqisi ≈560 nm; "iodopsin" ko'pincha kolbacha pigmentlarining umumiy nomi | number + terminology |
| 5 | Pigment epiteliy tabiati | 410: "MNS makrofaglarining ixtisoslashgan turi" | RPE — neyroektodermal **epiteliy** (tight junction, qon-to'r parda to'sig'i), fagotsitar faolligi yuqori | outdated |
| 6 | Rangdor parda oldingi yuzasi | 395: "oldingi epiteliy … bir qavat yassi" | oldingi yuzada uzluksiz epiteliy yo'q; fibroblast va melanotsitlardan iborat "anterior border layer", kriptalar | outdated |
| 7 | Dua qavati | yo'q | 2013 yilda tavsiflangan pre-Dessemet qavati (xalqaro darsliklarda tilga olinishi mumkin; ishonch past bo'lsa `extra` ga yozmang) | emphasis |

Yangi farq topilsa: handoff'ning "Manbalar bo'yicha eslatma" bo'limiga yozing, CL shu jadvalga qo'shadi.
