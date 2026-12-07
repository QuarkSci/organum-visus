# Organum Visus — Mikrofotolar va o'lchamlarni yig'ish skriptlari (`scripts/harvest/`)

Ushbu papkadagi skriptlar **AG-0** vazifasi doirasida internetdagi barcha ochiq va universitet ko'z gistologiyasi kesimlarini hamda morfometrik adabiyotlarni yig'ish, saralash, litsenziyasini tekshirish va rasmlarni qayta ishlash uchun mo'ljallangan (veb-ilovaning o'ziga import qilinmaydi).

## Skriptlar tarkibi

1. `http.mjs` — `User-Agent`, qayta urinish (`retry`) va tizim CA sertifikatlarini qo'llab-quvvatlovchi umumiy HTTP/yuklash yordamchisi.
2. `wikimedia.mjs` va `wikimedia-targeted.mjs` — Wikimedia Commons API (`categorymembers` + `search` + `extmetadata`) orqali ko'z gistologiyasi, elektron mikrofotolar, OCT kesimlari va Cogan kolleksiyasini yig'adi.
3. `openverse.mjs` — Openverse API (Flickr, Medical Heritage Library, Europeana va boshqalar) orqali litsenziyasi ko'rsatilgan gistologik kesimlarni yig'adi (`ND` litsenziyalilarni alohida ajratadi).
4. `wellcome.mjs` — Wellcome Collection Catalogue API v2 (`/images` va `/works/{id}`) orqali inson va sutemizuvchilar ko'z to'qimalari TEM/SEM/yorug'lik mikrofotolari hamda mualliflarini yig'adi.
5. `europepmc.mjs` va `europepmc-targeted.mjs` — Europe PMC REST API va JATS `fullTextXML` orqali `CC BY` ochiq maqolalardagi rasmlarni ajratib oladi va uchinchi tomon mualliflik cheklovlarini (`reproduced with permission`, `©`) filtrlaydi.
6. `openstax.mjs` — OpenStax *Anatomy & Physiology 2e* ko'z bo'limi rasmlarini tekshiradi (Michigan universiteti `©` huquqli mikrofotolarni `link` sifatida ajratadi).
7. `build-micrographs.mjs` — barcha yig'ilgan manbalarni birlashtiradi, dublikatlarni olib tashlaydi, `content/registry.json` dagi `sid` larga bog'laydi (`--prepare` va `--finalize` bosqichlari) hamda `content/micrographs.json`, `ATTRIBUTION.md` va `docs/research/micro-coverage.md` ni yaratadi.
8. `download-embeds.mjs` — `embed` rasmlarning xom nusxalarini vaqtinchalik keshga (`/tmp/ov-harvest/downloads/`) yuklaydi.
9. `process-images.py` — Pillow yordamida har bir rasmni uzun tomoni `≤ 1600 px`, hajmi `≤ 340 KB` bo'ladigan qilib proporsional kichraytiradi, barcha EXIF/XMP metama'lumotlarini o'chiradi va `public/micro/<asosiy-sid>__<slug>.jpg` ko'rinishida saqlaydi.
10. `spotcheck-licenses.mjs` — tanlangan `embed` yozuvlarning asl veb-sahifalarini yuklab, ochiq litsenziya belgisini va `ND` yo'qligini tekshiradi.
11. `verify-dimensions.mjs` va `verify-crossref.mjs` — `docs/research/dimensions.md` dagi barcha morfometrik ko'rsatkichlar uchun PubMed (`PMID`) va Crossref (`DOI`) identifikatorlarini tekshiradi.

## Qayta ishga tushirish tartibi

```bash
node scripts/harvest/wikimedia.mjs
node scripts/harvest/wikimedia-targeted.mjs
node scripts/harvest/openverse.mjs
node scripts/harvest/wellcome.mjs
node scripts/harvest/europepmc.mjs
node scripts/harvest/openstax.mjs
node scripts/harvest/build-micrographs.mjs --prepare
node scripts/harvest/download-embeds.mjs
python3 scripts/harvest/process-images.py
node scripts/harvest/build-micrographs.mjs --finalize
```
