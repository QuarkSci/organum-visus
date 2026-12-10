# Ko'z gistologiyasi kesimlari qamrov matritsasi (`micro-coverage.md`)

## Umumiy ko'rsatkichlar va maqsadlar bajarilishi

- **Jami yozuvlar (`content/micrographs.json`):** **258** ta
- **Ochiq litsenziyali yuklangan rasmlar (`kind: 'embed'`):** **98** ta *(minimal talab: ≥ 60)* ✅
- **Tashqi atlas va virtual preparat havolalari (`kind: 'link'`):** **160** ta *(minimal talab: ≥ 40, shundan WSI: 17 ta)* ✅
- **L0 (a'zo/bo'lim) qamrovi:** **22 / 22**
- **L1 (to'qima qavati) qamrovi:** **54 / 54** *(minimal talab: har bir L1 sid ≥ 1)* ✅
- **Barcha 95 ta `sid` (L0–L3) umumiy qamrovi:** **95 / 95**

### Maxsus sohalar bo'yicha `embed` talabi (har biriga ≥ 3 embed)

| Tuzilma | `sid` | `embed` soni (jami ko'rinadigan) | Asosiy `sids[0]` sifatida | `link` soni | Holat |
|---|---|---:|---:|---:|---|
| To'r parda (`retina`) | `retina` | **28** | 10 | 25 | ✅ ≥ 3 |
| Shox parda (`cornea`) | `cornea` | **19** | 7 | 38 | ✅ ≥ 3 |
| Limb (`limbus`) | `limbus` | **7** | 4 | 12 | ✅ ≥ 3 |
| Gavhar ekvatori (`lens-bow`) | `lens-bow` | **5** | 4 | 7 | ✅ ≥ 3 |
| Fovea (`fovea`) | `fovea` | **7** | 7 | 15 | ✅ ≥ 3 |

---

## 1. L0 va L1 tuzilmalar bo'yicha qamrov matritsasi (76 ta `sid`)

| Daraja | `sid` | Sahna | O'zbekcha nomi | `embed` | `link` | Jami |
|---|---|---|---|---:|---:|---:|
| L0 | `bulbus` | `S0-bulbus` | Ko'z olmasi | 3 | 16 | **19** |
| L0 | `tunica-fibrosa` | `S0-bulbus` | Fibroz parda | 0 | 13 | **13** |
| L0 | `sclera` | `S0-bulbus` | Sklera (oqsil parda) | 11 | 34 | **45** |
| L0 | `cornea` | `S1-cornea` | Muguz (shox) parda | 19 | 38 | **57** |
| L0 | `tunica-vasculosa` | `S0-bulbus` | Tomirli parda | 0 | 13 | **13** |
| L0 | `iris` | `S1-uvea` | Rangdor (Yoy) parda | 6 | 35 | **41** |
| L0 | `pupilla` | `S0-bulbus` | Ko'z qorachig'i | 1 | 4 | **5** |
| L0 | `corpus-ciliare` | `S1-uvea` | Kiprikli (siliar) tana | 5 | 27 | **32** |
| L0 | `choroidea` | `S1-uvea` | Xususiy tomirli parda (xorioideya) | 15 | 32 | **47** |
| L0 | `retina` | `S2-retina` | To'r parda | 28 | 25 | **53** |
| L0 | `pars-optica` | `S0-bulbus` | Ko'ruv qismi | 0 | 10 | **10** |
| L0 | `pars-caeca` | `S0-bulbus` | "Ko'r" qismi (siliar + yoy) | 1 | 12 | **13** |
| L0 | `ora-serrata` | `S0-bulbus` | Tishsimon chiziq | 1 | 6 | **7** |
| L0 | `n-opticus` | `S0-bulbus` | Ko'ruv nervi | 7 | 18 | **25** |
| L0 | `lens` | `S1-lens` | Ko'z gavhari | 14 | 40 | **54** |
| L0 | `vitreous` | `S0-bulbus` | Shishasimon tana | 4 | 14 | **18** |
| L0 | `canalis-hyaloideus` | `S0-bulbus` | Shishasimon tana kanali | 2 | 3 | **5** |
| L0 | `camera-anterior` | `S0-bulbus` | Oldingi kamera | 5 | 25 | **30** |
| L0 | `camera-posterior` | `S0-bulbus` | Orqa kamera | 2 | 13 | **15** |
| L0 | `adnexa` | `S1-adnexa` | Ko'zning yordamchi apparati | 8 | 19 | **27** |
| L0 | `palpebra` | `S1-adnexa` | Qovoq | 5 | 19 | **24** |
| L0 | `development` | `S0-development` | Ko'z taraqqiyoti | 4 | 14 | **18** |
| L1 | `cornea-epi` | `S1-cornea` | Oldingi epiteliy | 13 | 7 | **20** |
| L1 | `bowman` | `S1-cornea` | Oldingi chegaralovchi membrana (Boumen) | 6 | 8 | **14** |
| L1 | `cornea-stroma` | `S1-cornea` | Xususiy modda (stroma) | 13 | 8 | **21** |
| L1 | `descemet` | `S1-cornea` | Orqa chegaralovchi membrana (Dessemet) | 8 | 9 | **17** |
| L1 | `cornea-endo` | `S1-cornea` | Orqa epiteliy ("endoteliy") | 12 | 7 | **19** |
| L1 | `limbus` | `S1-cornea` | Limb | 7 | 12 | **19** |
| L1 | `trabecular-meshwork` | `S1-cornea` | Trabekulyar to'r | 5 | 11 | **16** |
| L1 | `schlemm` | `S1-cornea` | Shlemm kanali (skleraning venoz sinusi) | 4 | 14 | **18** |
| L1 | `iris-ant-epi` | `S1-uvea` | Oldingi epiteliy | 1 | 16 | **17** |
| L1 | `iris-ext-limit` | `S1-uvea` | Tashqi chegaralovchi qavat | 1 | 16 | **17** |
| L1 | `iris-vasc` | `S1-uvea` | Tomirli qavat | 2 | 34 | **36** |
| L1 | `iris-int-limit` | `S1-uvea` | Ichki chegaralovchi qavat | 1 | 5 | **6** |
| L1 | `iris-pig-epi` | `S1-uvea` | Orqa pigmentli epiteliy | 2 | 7 | **9** |
| L1 | `m-sphincter-pupillae` | `S1-uvea` | Qorachiqni toraytiruvchi mushak | 2 | 8 | **10** |
| L1 | `m-dilatator-pupillae` | `S1-uvea` | Qorachiqni kengaytiruvchi mushak | 2 | 5 | **7** |
| L1 | `m-ciliaris` | `S1-uvea` | Kiprikli mushak (meridional, radial, sirkulyar) | 3 | 6 | **9** |
| L1 | `processus-ciliares` | `S1-uvea` | Siliar o'simtalar | 5 | 7 | **12** |
| L1 | `ciliary-epi` | `S1-uvea` | Siliar epiteliy (pigmentli + pigmentsiz) | 2 | 7 | **9** |
| L1 | `zonula` | `S1-lens` | Kiprikli belbog' (Sinn bog'lami) | 6 | 9 | **15** |
| L1 | `suprachoroid` | `S1-uvea` | Tomirlar usti plastinka | 3 | 2 | **5** |
| L1 | `lamina-vasculosa` | `S1-uvea` | Tomirli plastinka (Galler, Zattler) | 3 | 31 | **34** |
| L1 | `choriocapillaris` | `S1-uvea` | Xoriokapillyar plastinka | 4 | 10 | **14** |
| L1 | `bruch` | `S1-uvea` | Bazal kompleks (Brux membranasi) | 2 | 8 | **10** |
| L1 | `r01-rpe` | `S2-retina` | 1. Pigmentli qavat | 18 | 34 | **52** |
| L1 | `r02-photoreceptor-layer` | `S2-retina` | 2. Tayoqcha va kolbachalar qavati | 19 | 33 | **52** |
| L1 | `r03-olm` | `S2-retina` | 3. Tashqi chegaralovchi membrana | 7 | 15 | **22** |
| L1 | `r04-onl` | `S2-retina` | 4. Tashqi donador (yadroli) qavat | 19 | 19 | **38** |
| L1 | `r05-opl` | `S2-retina` | 5. Tashqi to'rsimon qavat | 13 | 17 | **30** |
| L1 | `r06-inl` | `S2-retina` | 6. Ichki donador (yadroli) qavat | 17 | 25 | **42** |
| L1 | `r07-ipl` | `S2-retina` | 7. Ichki to'rsimon qavat | 11 | 20 | **31** |
| L1 | `r08-gcl` | `S2-retina` | 8. Ganglionar qavat | 18 | 24 | **42** |
| L1 | `r09-nfl` | `S2-retina` | 9. Nerv tolalari qavati | 10 | 19 | **29** |
| L1 | `r10-ilm` | `S2-retina` | 10. Ichki chegaralovchi membrana (Babuxin) | 5 | 16 | **21** |
| L1 | `retinal-vessels` | `S2-retina` | To'r parda qon tomirlari | 4 | 8 | **12** |
| L1 | `macula` | `S2-fovea` | Sariq dog' | 8 | 15 | **23** |
| L1 | `fovea` | `S2-fovea` | Markaziy chuqurcha | 7 | 15 | **22** |
| L1 | `discus-n-optici` | `S2-fovea` | Ko'ruv nervi diski ("ko'r" dog') | 5 | 18 | **23** |
| L1 | `lamina-cribrosa` | `S2-fovea` | G'alvirsimon plastinka | 3 | 5 | **8** |
| L1 | `lens-capsule` | `S1-lens` | Gavhar kapsulasi | 5 | 10 | **15** |
| L1 | `lens-epi` | `S1-lens` | Subkapsulyar epiteliy | 4 | 11 | **15** |
| L1 | `lens-bow` | `S1-lens` | O'sish zonasi (ekvator) | 5 | 7 | **12** |
| L1 | `lens-fibers` | `S1-lens` | Gavhar tolalari | 8 | 12 | **20** |
| L1 | `lens-nucleus` | `S1-lens` | Gavhar yadrosi | 2 | 9 | **11** |
| L1 | `palpebra-skin` | `S1-adnexa` | Qovoq terisi | 3 | 9 | **12** |
| L1 | `m-orbicularis` | `S1-adnexa` | Ko'zning aylana mushagi | 2 | 9 | **11** |
| L1 | `m-levator` | `S1-adnexa` | Qovoqni ko'taruvchi mushak | 1 | 2 | **3** |
| L1 | `tarsus` | `S1-adnexa` | Tarzal plastinka | 2 | 9 | **11** |
| L1 | `meibomian` | `S1-adnexa` | Meybomiy bezlar | 2 | 11 | **13** |
| L1 | `zeis` | `S1-adnexa` | Kiprik yog' bezlari (Seys) | 2 | 4 | **6** |
| L1 | `moll` | `S1-adnexa` | Apokrin ter bezlari (Moll) | 2 | 3 | **5** |
| L1 | `cilia` | `S1-adnexa` | Kipriklar | 2 | 7 | **9** |
| L1 | `conjunctiva` | `S1-adnexa` | Kon'yunktiva | 5 | 19 | **24** |
| L1 | `glandula-lacrimalis` | `S1-adnexa` | Ko'z yoshi bezi | 4 | 7 | **11** |
| L1 | `lacrimal-ducts` | `S1-adnexa` | Ko'z yoshi yo'llari va qopchasi | 3 | 4 | **7** |

---

## 2. L2 va L3 (hujayra va ultrastruktura) tuzilmalari qamrovi (19 ta `sid`)

| Daraja | `sid` | Sahna | O'zbekcha nomi | `embed` | `link` | Jami |
|---|---|---|---|---:|---:|---:|
| L2 | `cornea-epi-basal` | `S1-cornea` | Bazal (germinativ) hujayralar | 4 | 6 | **10** |
| L2 | `cornea-epi-wing` | `S1-cornea` | Qanotli (tikanakli) hujayralar | 5 | 6 | **11** |
| L2 | `cornea-epi-squam` | `S1-cornea` | Yuza yassi hujayralar | 7 | 6 | **13** |
| L2 | `keratocyte` | `S1-cornea` | Yassi o'simtali hujayra (keratosit) | 5 | 7 | **12** |
| L2 | `melanocyte-iris` | `S1-uvea` | Pigment hujayra (melanotsit) | 1 | 34 | **35** |
| L2 | `rod` | `S2-retina` | Tayoqchasimon neyrosensor hujayra | 10 | 24 | **34** |
| L2 | `cone` | `S2-retina` | Kolbachasimon neyrosensor hujayra | 8 | 26 | **34** |
| L2 | `bipolar` | `S2-retina` | Bipolyar neyron | 6 | 12 | **18** |
| L2 | `horizontal` | `S2-retina` | Gorizontal neyron | 4 | 12 | **16** |
| L2 | `amacrine` | `S2-retina` | Amakrin neyron | 4 | 11 | **15** |
| L2 | `ganglion` | `S2-retina` | Ganglionar (multipolyar) neyron | 5 | 11 | **16** |
| L2 | `muller` | `S2-retina` | Myuller ustun-hujayrasi (radial gliotsit) | 4 | 5 | **9** |
| L2 | `rpe-cell` | `S2-retina` | Pigment epiteliotsit | 4 | 23 | **27** |
| L3 | `rod-outer-segment` | `S3-photoreceptor` | Tashqi segment (to'liq disklar) | 4 | 10 | **14** |
| L3 | `cone-outer-segment` | `S3-photoreceptor` | Tashqi segment (yarim disklar) | 1 | 8 | **9** |
| L3 | `connecting-cilium` | `S3-photoreceptor` | Bog'lovchi qism (kiprikcha) | 2 | 9 | **11** |
| L3 | `inner-segment` | `S3-photoreceptor` | Ichki segment (mitoxondriyalar, ellipsoid) | 3 | 9 | **12** |
| L3 | `photoreceptor-perikaryon` | `S3-photoreceptor` | Perikarion (yadro) | 2 | 6 | **8** |
| L3 | `photoreceptor-synapse` | `S3-photoreceptor` | Akson va sinaps | 2 | 8 | **10** |

---

## 3. Qamrovda bo'sh qolgan (`0` embed va `0` link) `sid` lar ro'yxati

- **Bo'sh qolgan `sid` yo'q (`0 / 95`)**: `content/registry.json` dagi barcha L0, L1, L2 va L3 tuzilmalar kamida bitta `embed` yoki `link` kesim bilan qamrab olindi.
