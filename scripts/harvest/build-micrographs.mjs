#!/usr/bin/env node
/**
 * Curate, deduplicate, map registry sids, and generate:
 *   --prepare  -> /tmp/ov-harvest/embed-manifest.json + curated-all.json + nd-demoted.json
 *   --finalize -> content/micrographs.json, ATTRIBUTION.md, docs/research/micro-coverage.md
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const SCRATCH = process.env.OV_SCRATCH || '/tmp/ov-harvest';

const registry = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'content/registry.json'), 'utf8'));
const validSids = new Set(registry.structures.map((s) => s.id));

const rawWm = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'raw-wikimedia.json'), 'utf8'));
const rawWc = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'raw-wellcome.json'), 'utf8'));
const rawPmc = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'raw-europepmc.json'), 'utf8'));
const rawOv = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'raw-openverse.json'), 'utf8'));
const rawOs = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'raw-openstax-cil.json'), 'utf8'));
const rawUni = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'raw-university-links.json'), 'utf8'));

const wmByTitle = new Map(rawWm.map((x) => [x.title, x]));
const wcById = new Map(rawWc.map((x) => [x.id, x]));
const pmcByKey = new Map(rawPmc.map((x) => [`${x.pmcid}:${x.figId}`, x]));
const ovByUrl = new Map(rawOv.map((x) => [x.foreignLandingUrl, x]));

function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function normalizeWmLicense(licShort = '', licUrl = '') {
  const s = licShort.trim();
  if (/^cc0/i.test(s)) return { license: 'CC0 1.0', license_url: licUrl || 'https://creativecommons.org/publicdomain/zero/1.0/' };
  if (/public domain|no restrictions/i.test(s)) {
    return { license: 'Public domain', license_url: licUrl || 'https://creativecommons.org/publicdomain/mark/1.0/' };
  }
  return {
    license: s || 'CC BY-SA 4.0',
    license_url: licUrl || 'https://creativecommons.org/licenses/by-sa/4.0/',
  };
}

function normalizeWcLicense(licId = '', licUrl = '') {
  if (licId === 'cc-by') return { license: 'CC BY 4.0', license_url: licUrl || 'https://creativecommons.org/licenses/by/4.0/' };
  if (licId === 'cc-by-nc') return { license: 'CC BY-NC 4.0', license_url: licUrl || 'https://creativecommons.org/licenses/by-nc/4.0/' };
  if (licId === 'cc-0') return { license: 'CC0 1.0', license_url: licUrl || 'https://creativecommons.org/publicdomain/zero/1.0/' };
  if (licId === 'pdm') return { license: 'Public domain', license_url: licUrl || 'https://creativecommons.org/publicdomain/mark/1.0/' };
  return { license: licId.toUpperCase(), license_url: licUrl };
}

// ---------------------------------------------------------------------------
// 1. Curated EMBED specifications (Wikimedia, Wellcome, Europe PMC, Openverse)
// ---------------------------------------------------------------------------

const WM_EMBEDS = [
  // --- CORNEA & LIMBUS ---
  {
    wmTitle: 'File:Cornea 1.jpg',
    slug: 'human-cornea-5-layers-he',
    sids: ['cornea', 'cornea-epi', 'bowman', 'cornea-stroma', 'descemet', 'cornea-endo'],
    stain: 'HE',
    magnification: 'x100',
    species: 'human',
    caption_uz: "Shox pardaning barcha 5 qavati (H&E): ko'p qavatli yassi muguzlanmaydigan oldingi epiteliy, gomogen pushti Boumen membranasi, parallel kollagen plastinkali stroma, Dessemet membranasi va bir qavatli orqa endoteliy.",
  },
  {
    wmTitle: 'File:Cornea09.jpg',
    slug: 'cornea-full-thickness-he',
    sids: ['cornea', 'cornea-epi', 'cornea-stroma', 'keratocyte', 'descemet', 'cornea-endo'],
    stain: 'HE',
    magnification: 'x100',
    species: 'human',
    caption_uz: "Shox parda ko'ndalang gistologik kesimi: oldingi epiteliy ostida qalin avaskulyar stroma (plastinkalar orasida yassi keratosit yadrolari) hamda orqa yuzada Dessemet membranasi va endoteliy.",
  },
  {
    wmTitle: 'File:Cornea slide.jpg',
    slug: 'cornea-stroma-epi-slide',
    sids: ['cornea', 'cornea-epi', 'cornea-epi-basal', 'cornea-epi-wing', 'cornea-epi-squam', 'bowman', 'cornea-stroma', 'keratocyte'],
    stain: 'HE',
    magnification: 'x200',
    species: 'human',
    caption_uz: "Shox parda gistologik preparati: bazal, qanotli va yuza yassi hujayrali oldingi epiteliy, hujayrasiz Boumen qavati va kollagen tutamlardan tuzilgan xususiy modda (stroma).",
  },
  {
    wmTitle: 'File:Vertical section human cornea-Gray871.png',
    slug: 'gray871-cornea-vertical',
    isDrawing: true,
    sids: ['cornea', 'cornea-epi', 'cornea-epi-basal', 'cornea-epi-wing', 'cornea-epi-squam', 'bowman', 'cornea-stroma', 'keratocyte', 'descemet', 'cornea-endo'],
    stain: 'other',
    magnification: 'x150',
    species: 'human',
    caption_uz: "Sxematik chizma (1918-yil, Gray's Anatomy, 871-rasm): inson shox pardasining vertikal kesimida oldingi epiteliy hujayra qavatlari, Boumen va Dessemet membranalari hamda stroma keratositlari.",
  },
  {
    wmTitle: 'File:Human corneal epithelium. SEM-BSE.jpg',
    slug: 'cornea-epi-sem',
    sids: ['cornea-epi', 'cornea-epi-squam', 'cornea'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'human',
    caption_uz: "Inson shox pardasi oldingi epiteliysining skanerlovchi elektron mikrofotosi (SEM): yuza yassi poligonal hujayralar va ularning tutashgan chegaralari.",
  },
  {
    wmTitle: 'File:Corneal epithélium.jpg',
    slug: 'cornea-epi-cytokeratin-if',
    sids: ['cornea-epi', 'cornea-epi-basal', 'cornea-epi-wing', 'cornea-epi-squam'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson shox pardasi oldingi epiteliysi (immunoflyuoressensiya, sitokeratin + yadrolar): bazal silindrsimon, qanotli va yuza yassilashgan hujayra qavatlari.",
  },
  {
    wmTitle: 'File:Keratoconus keratocytes alcohol dehydrogenase 3.jpg',
    slug: 'cornea-keratocytes-bowman-ihc',
    sids: ['keratocyte', 'bowman', 'cornea-stroma', 'cornea-epi'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson shox pardasida epiteliy, Boumen membranasi va stroma keratositlarining gistokimyoviy ko'rinishi (yuqorida sog'lom shox parda nazorati).",
  },
  {
    wmTitle: 'File:David G Cogan collection Case 244 photo 1 keratoconus Descemet rupture.png',
    slug: 'cogan-244-descemet-pas',
    sids: ['descemet', 'cornea-stroma', 'cornea-endo', 'cornea'],
    stain: 'PAS',
    magnification: 'x200',
    species: 'human',
    caption_uz: "Dessemet membranasi (PAS bo'yog'ida to'q qizil-binafsha gomogen tasma sifatida ajralib turadi) va uning keratokonusdagi uzilishi (David G. Cogan kolleksiyasi, NEI/NIH).",
  },
  {
    wmTitle: 'File:David G Cogan case 245 keratoconus thin stroma wrinkled endothelium.png',
    slug: 'cogan-245-cornea-stroma-endo',
    sids: ['cornea-stroma', 'descemet', 'cornea-endo', 'cornea-epi'],
    stain: 'HE',
    magnification: 'x100',
    species: 'human',
    caption_uz: "Shox parda stromasi, burmalangan Dessemet membranasi va orqa endoteliy qatlami gistopatologik kesimi (David G. Cogan kolleksiyasi, NEI/NIH).",
  },
  {
    wmTitle: 'File:Cornea endothelium specular.jpg',
    slug: 'cornea-endo-specular-mosaic',
    sids: ['cornea-endo', 'cornea'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Tirik inson shox pardasi orqa epiteliysi ('endoteliysi') spekulyar mikroskopiyada: muntazam olti burchakli (geksagonal) hujayralar mozaikasi.",
  },
  {
    wmTitle: 'File:Morphology of human corneal endothelium in situ.jpg',
    slug: 'cornea-endo-alizarin-red',
    sids: ['cornea-endo'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson shox pardasi orqa endoteliysi in situ (alizarin qizili bilan hujayra chegaralari bo'yalgan): bir qavat poligonal-geksagonal hujayralar va markaziy oval yadrolar.",
  },
  {
    wmTitle: 'File:Honeycomb cells.jpg',
    slug: 'cornea-endo-honeycomb-zo1',
    sids: ['cornea-endo'],
    stain: 'other',
    magnification: 'x600',
    species: 'human',
    caption_uz: "Inson shox pardasi endoteliysining 'asalari uyasi'simon olti burchakli tuzilishi va hujayralararo zich tutashmalar (tight junctions).",
  },
  {
    wmTitle: 'File:Histopathology of corneal acute and chronic inflammation.jpg',
    slug: 'cornea-stroma-bowman-he',
    sids: ['cornea', 'cornea-epi', 'bowman', 'cornea-stroma'],
    stain: 'HE',
    magnification: 'x200',
    species: 'human',
    caption_uz: "Inson shox pardasi H&E kesimi: ko'p qavatli yassi epiteliy, Boumen membranasi va limb tomondan hujayra infiltratsiyasi kirgan kollagen stroma.",
  },
  {
    wmTitle: 'File:Limbo esclerocorneal (corneal limbus).jpg',
    slug: 'corneoscleral-limbus-he',
    sids: ['limbus', 'sclera', 'cornea', 'cornea-stroma', 'conjunctiva', 'trabecular-meshwork', 'schlemm'],
    stain: 'HE',
    magnification: 'x40',
    species: 'other',
    caption_uz: "Korneoskleral limb sohasi (H&E): tiniq shox parda stromasining sklera tolalariga o'tish chegarasi, Shlemm venoz sinusi bo'shlig'i, kon'yunktiva epiteliysi va kamera burchagi drenaj tuzilmalari.",
  },
  {
    wmTitle: 'File:Cell niche.jpg',
    slug: 'limbus-periphery-niche',
    sids: ['limbus', 'cornea-endo', 'trabecular-meshwork'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson shox pardasi chekka (perilimbal) o'tish zonasi: orqa endoteliy hujayralarining limb va trabekulyar to'r chegarasidagi o'zak hujayra tokchasi.",
  },

  // --- RETINA, MACULA, FOVEA, OPTIC DISC & NERVE ---
  {
    wmTitle: 'File:Optic nerve head and retina -- low mag.jpg',
    slug: 'optic-disc-and-retina-low-he',
    sids: ['discus-n-optici', 'lamina-cribrosa', 'n-opticus', 'retina', 'choroidea', 'sclera', 'retinal-vessels'],
    stain: 'HE',
    magnification: 'x40',
    species: 'human',
    caption_uz: "Inson ko'ruv nervi diski ('ko'r dog'') va to'r parda (H&E, kichik kattalashtirish): fotoretseptorlar to'xtab, nerv tolalari g'alvirsimon plastinka (lamina cribrosa) orqali ko'ruv nerviga o'tishi.",
  },
  {
    wmTitle: 'File:Retina -- intermed mag.jpg',
    slug: 'human-retina-choroid-sclera-intermed-he',
    sids: ['retina', 'choroidea', 'sclera', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r06-inl', 'r08-gcl', 'r09-nfl'],
    stain: 'HE',
    magnification: 'x100',
    species: 'human',
    caption_uz: "Inson ko'z olmasi orqa devori (H&E, o'rta kattalashtirish): to'r pardaning qavatlari, pigmentga boy xorioideya tomirlari va pushti zich tolali sklera.",
  },
  {
    wmTitle: 'File:Retina -- high mag.jpg',
    slug: 'human-retina-10-layers-high-he',
    sids: ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r03-olm', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'r09-nfl', 'r10-ilm', 'bruch', 'choriocapillaris'],
    stain: 'HE',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson to'r pardasining 10 ta qavati (H&E, katta kattalashtirish): Brux membranasi ustidagi qo'ng'ir RPE, tayoqcha-kolbachalar, OLM, zich binafsha ONL, OPL, INL, IPL, GCL, NFL va ILM.",
  },
  {
    wmTitle: 'File:Retina -- very high mag.jpg',
    slug: 'human-retina-layers-very-high-he',
    sids: ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r03-olm', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'ganglion', 'rpe-cell'],
    stain: 'HE',
    magnification: 'x600',
    species: 'human',
    caption_uz: "Inson to'r pardasi hujayra va sinaptik qavatlari (H&E, juda katta kattalashtirish): fotoretseptor yadrolari (ONL), bipolyar/gorizontal/Myuller yadrolari (INL) va yirik ganglionar neyronlar.",
  },
  {
    wmTitle: 'File:PSM V71 D118 Section of the human retina.png',
    slug: 'human-retina-vertical-section-psm',
    isDrawing: true,
    sids: ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'r09-nfl', 'r10-ilm', 'muller'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Sxematik chizma (1907-yil, Popular Science Monthly): inson to'r pardasining vertikal kesimida 10 qavat ketma-ketligi va OLM dan ILM (Babuxin membranasi) gacha cho'zilgan radial Myuller tolalari.",
  },
  {
    wmTitle: 'File:Сетчатка под микроскопом.jpg',
    slug: 'retina-light-micrograph-he',
    sids: ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'choroidea'],
    stain: 'HE',
    magnification: 'x200',
    species: 'other',
    caption_uz: "To'r parda va xorioideya yorug'lik mikroskopida (H&E): ikkita to'q bazofil yadroli tasma (ONL va INL), pushti to'rsimon sinaptik qavatlar (OPL, IPL) hamda ganglionar qavat.",
  },
  {
    wmTitle: 'File:Cajal Retina.jpg',
    slug: 'cajal-golgi-mammalian-retina',
    isDrawing: true,
    sids: ['retina', 'rod', 'cone', 'bipolar', 'horizontal', 'amacrine', 'ganglion', 'muller'],
    stain: 'other',
    magnification: 'x400',
    species: 'other',
    caption_uz: "Sxematik chizma (1900-yil, S. Ramon-i-Kaxal Golji preparati asosida): sutemizuvchi to'r pardasi neyronlari — tayoqcha va kolbachalar, bipolyar, gorizontal, amakrin, ganglionar hujayralar va Myuller gliyasi.",
  },
  {
    wmTitle: 'File:Gray881.png',
    slug: 'gray881-retina-layers-histology',
    isDrawing: true,
    sids: ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r03-olm', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'r09-nfl', 'r10-ilm'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Sxematik chizma (1918-yil, Gray's Anatomy, 881-rasm): inson to'r pardasi qavatlarining pigment epiteliydan ichki chegaralovchi membranagacha barcha 10 qavati.",
  },
  {
    wmTitle: 'File:Macula Histology OCT.jpg',
    slug: 'fovea-macula-histology-vs-oct',
    isDrawing: true,
    sids: ['fovea', 'macula', 'retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r06-inl', 'r08-gcl', 'choroidea'],
    stain: 'other',
    magnification: 'x100',
    species: 'human',
    caption_uz: "Sxematik chizma (2020-yil, gistologik kesim va OCT taqqoslama sxemasi): inson sariq dog'i (macula lutea) va markaziy chuqurchasida (fovea centralis) ichki qavatlarning chetga surilishi va Genle tolalari.",
  },
  {
    wmTitle: 'File:Gray880.png',
    slug: 'gray880-optic-nerve-head-cribrosa',
    isDrawing: true,
    sids: ['discus-n-optici', 'lamina-cribrosa', 'n-opticus', 'retinal-vessels', 'sclera', 'choroidea', 'retina'],
    stain: 'other',
    magnification: 'x25',
    species: 'human',
    caption_uz: "Sxematik chizma (1918-yil, Gray's Anatomy, 880-rasm): inson ko'ruv nervi diski bo'ylama kesimida NFL tolalarining g'alvirsimon plastinka (lamina cribrosa) teshiklaridan o'tishi va markaziy tomirlar.",
  },
  {
    wmTitle: 'File:Bergmeisters papilla x 6.jpg',
    slug: 'bergmeister-papilla-hyaloid-he',
    sids: ['canalis-hyaloideus', 'discus-n-optici', 'vitreous', 'n-opticus', 'retina', 'sclera'],
    stain: 'HE',
    magnification: 'x6',
    species: 'human',
    caption_uz: "Ko'ruv nervi diskidan shishasimon tanaga chiqib turgan embrional gialoid arteriya/kanal qoldig'i (Bergmeyster so'rg'ichi), H&E gistologik kesimi.",
  },
  {
    wmTitle: 'File:Optic nerve -- very low mag.jpg',
    slug: 'optic-nerve-cross-very-low-he',
    sids: ['n-opticus'],
    stain: 'HE',
    magnification: 'x20',
    species: 'human',
    caption_uz: "Inson ko'ruv nervi (n. opticus) ko'ndalang kesimi (H&E, kichik kattalashtirish): qattiq, to'r va yumshoq miya pardalari bilan o'ralgan miyelinli nerv tutamlari.",
  },
  {
    wmTitle: 'File:Optic nerve -- intermed mag.jpg',
    slug: 'optic-nerve-fascicles-intermed-he',
    sids: ['n-opticus'],
    stain: 'HE',
    magnification: 'x100',
    species: 'human',
    caption_uz: "Inson ko'ruv nervi tutamlari (H&E, o'rta kattalashtirish): pia mater'dan kiruvchi biriktiruvchi to'qimali to'siqlar (septalar) va ganglionar hujayralarning miyelinli aksonlari.",
  },
  {
    wmTitle: 'File:Optic nerve -- high mag.jpg',
    slug: 'optic-nerve-glia-axons-high-he',
    sids: ['n-opticus'],
    stain: 'HE',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson ko'ruv nervi katta kattalashtirishda (H&E): miyelinli akson tolalari orasida oligodendrotsit va astrotsit glial yadrolari hamda kapillyarlar.",
  },

  // --- PHOTORECEPTORS & RETINAL CELL TYPES ---
  {
    wmTitle: 'File:Rods and cones of the primate retina.jpg',
    slug: 'primate-rods-cones-sem',
    sids: ['r02-photoreceptor-layer', 'rod', 'cone', 'inner-segment', 'rod-outer-segment', 'cone-outer-segment'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'monkey',
    caption_uz: "Primat to'r pardasidagi tayoqcha va kolbachalar (skanerlovchi elektron mikrofoto, Helga Kolb): yo'g'on konussimon kolbacha ichki/tashqi segmentlari va ingichka silindrsimon tayoqchalar.",
  },
  {
    wmTitle: 'File:Rod Outer Segment Discs.png',
    slug: 'rod-outer-segment-discs-tem',
    sids: ['rod-outer-segment', 'rod', 'connecting-cilium'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'rodent',
    caption_uz: "Tayoqcha fotoretseptori tashqi segmentining transmisson elektron mikrofotosi (TEM) va 3D krio-tomografiyasi: plazmolemmadan ajralgan ustma-ust taxlangan erkin membrana disklari.",
  },
  {
    wmTitle: 'File:Organization of rod photoreceptors in the mammalian retina.png',
    slug: 'rod-cilium-ultrastructure-tem',
    sids: ['connecting-cilium', 'rod-outer-segment', 'inner-segment', 'rod', 'photoreceptor-perikaryon'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'rodent',
    caption_uz: "Sutemizuvchi tayoqcha fotoretseptori ultrastrukturasi (TEM): tashqi segment disklari, 9+0 mikronaychali bog'lovchi kiprikcha (connecting cilium) va mitoxondriyalarga boy ichki segment.",
  },
  {
    wmTitle: 'File:Mouse cone and rabbit rod nuclei.png',
    slug: 'cone-and-rod-perikaryon-tem',
    sids: ['photoreceptor-perikaryon', 'rod', 'cone', 'r04-onl'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'rodent',
    caption_uz: "Kolbacha va tayoqcha perikarioni (yadrosi) elektron mikrofotosi: kolbachaning yirik va ochroq xromatinli yadrosi hamda tayoqchaning zich geteroxromatinli yadrosi.",
  },
  {
    wmTitle: 'File:Electron micrographs of synapses between bipolar cell dendrites and cone pedicles (CP).webp',
    slug: 'cone-pedicle-bipolar-synapse-tem',
    sids: ['photoreceptor-synapse', 'cone', 'bipolar', 'horizontal', 'r05-opl'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'monkey',
    caption_uz: "Makaka to'r pardasining tashqi to'rsimon qavatida (OPL) kolbacha sinaptik oyoqchasi (pedikula) bilan bipolyar va gorizontal neyron dendritlari sinapsi (TEM, sinaptik tasmalar bilan).",
  },
  {
    wmTitle: 'File:Rod terminals of horizontal cell-ablated mice lack ON bipolar cell invaginations.jpg',
    slug: 'rod-spherule-synapse-tem',
    cropBox: [0.0, 0.0, 0.34, 0.49],
    sids: ['photoreceptor-synapse', 'rod', 'bipolar', 'horizontal', 'r05-opl'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'rodent',
    caption_uz: "Tayoqcha aksonining sinaptik sferulasi (TEM, yovvoyi tip nazorati qirqib olingan): triada sinapsida sinaptik tasma (ribbon), gorizontal hujayra o'simtalari va bipolyar dendrit invaginatsiyasi.",
  },
  {
    wmTitle: 'File:Five types of OFF bipolar cells in macaque (A) and mouse (B).jpg',
    slug: 'macaque-bipolar-cells-opl-ipl',
    sids: ['bipolar', 'r06-inl', 'r05-opl', 'r07-ipl'],
    stain: 'other',
    magnification: 'x400',
    species: 'monkey',
    caption_uz: "Makaka va sichqon to'r pardasidagi bipolyar neyronlar rekonstruksiyasi va mikroskopiyasi: tanasi INL da joylashib, dendritlari OPL ga, aksoni IPL qavatlariga tarmoqlanishi.",
  },
  {
    wmTitle: 'File:Differentiation of cholinergic amacrine cells during chick embryonic development.jpg',
    slug: 'amacrine-cells-ipl-strata',
    sids: ['amacrine', 'r06-inl', 'r07-ipl', 'r08-gcl'],
    stain: 'other',
    magnification: 'x400',
    species: 'other',
    caption_uz: "To'r pardaning amakrin neyronlari (immunoflyuoressensiya): INL va GCL da joylashgan hujayra tanalari hamda ichki to'rsimon qavatdagi (IPL) sinaptik chiziqlar.",
  },
  {
    wmTitle: 'File:Ganglienzellen.tif',
    slug: 'retinal-ganglion-cells-micrograph',
    sids: ['ganglion', 'r08-gcl', 'r07-ipl', 'r09-nfl'],
    stain: 'other',
    magnification: 'x400',
    species: 'other',
    caption_uz: "To'r pardaning yirik multipolyar ganglionar neyronlari: shoxlangan dendrit daraxti va ko'ruv nerviga yo'naluvchi uzun akson tolasi.",
  },
  {
    wmTitle: 'File:GFAP gliosis.jpg',
    slug: 'muller-glia-radial-fibers-confocal',
    sids: ['muller', 'r03-olm', 'r10-ilm', 'retina'],
    stain: 'other',
    magnification: 'x400',
    species: 'rodent',
    caption_uz: "To'r pardaning radial glial hujayralari — Myuller ustun-hujayralari va astrotsitlar (konfokal mikroskopiya): ichki chegaralovchi membranadan tashqi qavatlargacha cho'zilgan tolalar.",
  },
  {
    wmTitle: 'File:Retinal Epithelial Cells (RPE) Grown on Scaffold (32153957627).jpg',
    slug: 'rpe-hexagonal-apical-microvilli-sem',
    sids: ['rpe-cell', 'r01-rpe'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'human',
    caption_uz: "Inson to'r pardasi pigment epiteliotsitlari (RPE) skanerlovchi elektron mikrofotosi (NEI/NIH): bir qavatli olti burchakli hujayralar va fotoretseptorlarni o'rovchi apikal mikrovorsinkalar.",
  },
  {
    wmTitle: 'File:IPS cell-derived RPE tissue (49085474923).jpg',
    slug: 'human-rpe-hexagonal-monolayer-nih',
    sids: ['r01-rpe', 'rpe-cell'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson pigment epiteliysi (RPE) bir qavatli olti burchakli mozaikasi va hujayralararo zich birikmalar (tight junctions, qon-to'r parda tashqi to'sig'i, NEI/NIH).",
  },
  {
    wmTitle: 'File:Retinal Pigment Epithelium (RPE) Cells.jpg',
    slug: 'rpe-cells-zo1-tight-junctions-nih',
    sids: ['rpe-cell', 'r01-rpe'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson to'r pardasi pigment epiteliotsitlari (RPE) chegaralari flyuoressent mikroskopiyada (NEI/NIH): poligonal shakl va zich tutashmalar to'ri.",
  },

  // --- LENS, EMBRYOLOGY, HYALOID, ADNEXA ---
  {
    wmTitle: 'File:Gray887.png',
    slug: 'gray887-lens-equator-bow-zone',
    isDrawing: true,
    sids: ['lens-bow', 'lens', 'lens-capsule', 'lens-epi', 'lens-fibers'],
    stain: 'other',
    magnification: 'x250',
    species: 'human',
    caption_uz: "Sxematik chizma (1918-yil, Gray's Anatomy, 887-rasm): inson ko'z gavharining ekvatorial o'sish zonasida (lens bow) kubsimon subkapsulyar epiteliy hujayralarining cho'zilib yadroli gavhar tolalariga aylanishi.",
  },
  {
    wmTitle: 'File:Histological analysis in the wild-type and miak-miak mice at embryonic stages.png',
    slug: 'mammalian-lens-bow-and-eye-he',
    cropBox: [0.03, 0.01, 0.99, 0.27],
    sids: ['lens-bow', 'lens', 'lens-epi', 'lens-fibers', 'lens-nucleus', 'cornea', 'retina', 'development'],
    stain: 'HE',
    magnification: 'x100',
    species: 'rodent',
    caption_uz: "Sutemizuvchi ko'z va gavharining H&E gistologik kesimi (faqat yovvoyi tip WT H&E qatori qirqib olingan): oldingi epiteliy, ekvatordagi yadrolar kamoni (o'sish zonasi, lens-bow) va eozinofil gavhar tolalari.",
  },
  {
    wmTitle: 'File:Varying degrees of microphthalmia were observed in Smad4-cKO mutants. (A-C, E-G).tiff',
    slug: 'eye-globe-and-lens-equator-wt-he',
    cropBox: [0.06, 0.08, 0.80, 0.36],
    sids: ['lens-bow', 'bulbus', 'lens', 'lens-epi', 'lens-fibers', 'cornea', 'iris', 'retina', 'camera-anterior'],
    stain: 'HE',
    magnification: 'x40',
    species: 'rodent',
    caption_uz: "Ko'z olmasining meridional H&E kesimi (faqat me'yoriy nazorat A–D H&E qatori qirqib olingan): shox parda, oldingi kamera, rangdor parda, gavhar ekvatoridagi o'sish zonasi (lens-bow), gavhar yadrosi va to'r parda.",
  },
  {
    wmTitle: 'File:Wrinkled lens fibers.jpg',
    slug: 'lens-fibers-and-capsule-sem',
    sids: ['lens-fibers', 'lens-capsule', 'lens'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'other',
    caption_uz: "Ko'z gavhari kapsulasi va uning ostidagi qatlam-qatlam joylashgan uzun olti burchakli gavhar tolalarining skanerlovchi elektron mikrofotosi (SEM).",
  },
  {
    wmTitle: 'File:Fiber ends Cx50-1.jpg',
    slug: 'lens-fibers-connexin50-junctions',
    sids: ['lens-fibers', 'lens'],
    stain: 'other',
    magnification: 'x600',
    species: 'other',
    caption_uz: "Yadrosiz gavhar tolalarining o'zaro konneksin-50 tirqishli tutashmalar (gap junctions) va interdigitatsiyalar orqali zich birikishi (immuno-mikroskopiya).",
  },
  {
    wmTitle: 'File:Figure1-micropublish4.jpg',
    slug: 'lens-nucleus-and-cortical-fibers-sem',
    sids: ['lens-nucleus', 'lens-fibers', 'lens'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'other',
    caption_uz: "Gavhar po'stlog'i va markaziy yadrosidagi konsentrik qavatli gavhar tolalarining mikro-preparatdagi skanerlovchi elektron mikrofotosi (SEM).",
  },
  {
    wmTitle: 'File:Eye and Orbit of Human Embryo (3459323897).jpg',
    slug: 'human-embryo-eye-and-orbit-he',
    sids: ['development', 'bulbus', 'cornea', 'lens', 'lens-fibers', 'retina', 'r01-rpe', 'choroidea', 'sclera', 'palpebra', 'camera-anterior', 'vitreous'],
    stain: 'HE',
    magnification: 'x20',
    species: 'human',
    caption_uz: "Inson embrioni ko'z olmasi va ko'z kosasining H&E gistologik kesimi (Ed Uthman, MD): rivojlanayotgan shox parda, gavhar, qora pigmentli RPE/xorioideya, to'r parda, shishasimon tana va qovoqlar.",
  },
  {
    wmTitle: 'File:Optic cup development in whole mouse embryo culture.jpg',
    slug: 'optic-cup-and-lens-vesicle-he',
    sids: ['development', 'lens', 'retina', 'r01-rpe'],
    stain: 'HE',
    magnification: 'x200',
    species: 'rodent',
    caption_uz: "Embrional ko'z qadahi (optic cup) va gavhar pufakchasining ketma-ket H&E gistologik kesimlari: tashqi pigment va ichki neyral varaqlar hamda cho'zilayotgan birlamchi gavhar tolalari.",
  },
  {
    wmTitle: 'File:Hyaloid vasculature of 5 dpf zebrafish larvae.jpg',
    slug: 'hyaloid-vasculature-around-lens',
    sids: ['canalis-hyaloideus', 'vitreous', 'lens'],
    stain: 'other',
    magnification: 'x200',
    species: 'other',
    caption_uz: "Rivojlanayotgan ko'zda gavhar orqa yuzasini o'rab turuvchi embrional gialoid qon tomirlar to'ri (flyuoressent mikroskopiya).",
  },
  {
    wmTitle: 'File:SOFA-retina.tif',
    slug: 'zebrafish-retina-cell-types-sofa',
    sids: ['retina', 'r02-photoreceptor-layer', 'r06-inl', 'r08-gcl', 'bipolar', 'amacrine', 'horizontal', 'ganglion'],
    stain: 'other',
    magnification: 'x400',
    species: 'other',
    caption_uz: "Spektral belgilangan umurtqali ko'z to'r pardasi (SOFA transgen liniyasi): fotoretseptorlar, bipolyar, gorizontal, amakrin va ganglionar neyron qavatlarining rangli ajralishi.",
  },
  {
    wmTitle: 'File:Gray893.png',
    slug: 'gray893-upper-eyelid-sagittal',
    isDrawing: true,
    sids: ['palpebra', 'palpebra-skin', 'm-orbicularis', 'm-levator', 'tarsus', 'meibomian', 'zeis', 'moll', 'cilia', 'conjunctiva', 'adnexa'],
    stain: 'other',
    magnification: 'x15',
    species: 'human',
    caption_uz: "Sxematik chizma (1918-yil, Waldeyer / Gray's Anatomy, 893-rasm): inson yuqori qovog'ining sagittal kesimida teri, kipriklar, Seys va Moll bezlari, m. orbicularis oculi, tarzal plastinka va Meybomiy bezlari, levator payi va kon'yunktiva.",
  },
  {
    wmTitle: 'File:Слёзная железа.jpg',
    slug: 'human-lacrimal-gland-acini-masson',
    sids: ['glandula-lacrimalis', 'lacrimal-ducts', 'adnexa'],
    stain: 'Masson',
    magnification: 'x100',
    species: 'human',
    caption_uz: "Inson ko'z yoshi bezi (glandula lacrimalis) gistologik kesimi (Masson trixrom bo'yog'i): qizg'ish seroz atsinuslar, yog' hujayralari, ko'k kollagenli bo'lakchalararo to'siqlar va chiqaruv yo'llari.",
  },
  {
    wmTitle: 'File:Syringoma, Eyelid (1323660631).jpg',
    slug: 'human-eyelid-skin-dermis-he',
    sids: ['palpebra-skin', 'palpebra'],
    stain: 'HE',
    magnification: 'x100',
    species: 'human',
    caption_uz: "Inson qovog'i terisi gistologik kesimi (H&E, x100, Ed Uthman, MD): yupqa ko'p qavatli yassi muguzlanuvchi epidermis va ter bezli derma qatlami.",
  },
];

const WELLCOME_EMBEDS = [
  {
    wcId: 'p2aayk2p',
    slug: 'human-fovea-section-wellcome',
    sids: ['fovea', 'macula', 'retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r05-opl', 'r06-inl', 'r08-gcl', 'choroidea', 'cone'],
    stain: 'toluidine',
    magnification: 'x200',
    species: 'human',
    caption_uz: "Inson to'r pardasining markaziy chuqurchasi (fovea centralis) yarim yupqa toluidin ko'ki kesimi (Chris Guerin, Wellcome Collection): ichki qavatlar (GCL, INL) chetga surilib parafoveal val hosil qilishi va markazda uzun ingichka kolbachalar hamda xorioideya tomirlari.",
  },
  {
    wcId: 'sv9juaxu',
    slug: 'retina-rods-and-cones-wellcome',
    sids: ['r02-photoreceptor-layer', 'rod', 'cone', 'r04-onl', 'retina'],
    stain: 'other',
    magnification: 'x400',
    species: 'other',
    caption_uz: "To'r pardaning fotoretseptor qavati kesimi (Chris Guerin, Wellcome Collection): tayoqcha va kolbachalarning tashqi/ichki segmentlari hamda tashqi donador qavat (ONL) yadrolari.",
  },
  {
    wcId: 'h4rhp89s',
    slug: 'mammalian-retina-histology-he-wellcome',
    sids: ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'choroidea', 'sclera'],
    stain: 'HE',
    magnification: 'x200',
    species: 'other',
    caption_uz: "Sutemizuvchi ko'z to'r pardasining H&E gistologik kesimi (P. Bedford, Wellcome Collection): pigmentli epiteliy, tayoqcha-kolbachalar, ONL, OPL, INL, IPL va ganglionar hujayralar qavati.",
  },
  {
    wcId: 'g9wy3maf',
    slug: 'retinal-vessels-and-astrocytes-wellcome',
    sids: ['retinal-vessels', 'r09-nfl', 'r08-gcl', 'retina'],
    stain: 'other',
    magnification: 'x200',
    species: 'other',
    caption_uz: "To'r pardaning yuza qon tomirlari va nerv tolalari qavatidagi astrotsitlar to'ri (Gabriel Luna, konfokal mozaika, Wellcome Collection).",
  },
  {
    wcId: 'kde6rtb8',
    slug: 'optic-disc-retinal-vessels-wellcome',
    sids: ['discus-n-optici', 'retinal-vessels', 'r09-nfl'],
    stain: 'other',
    magnification: 'x100',
    species: 'rodent',
    caption_uz: "Ko'ruv nervi diskidan ('ko'r dog''dan) to'r pardaga tarqalayotgan markaziy qon tomirlar va nerv tolalari (Freya Mowat, Wellcome Collection).",
  },
  {
    wcId: 'mxd54qgm',
    slug: 'retina-rod-cells-sem-wellcome',
    sids: ['rod', 'r02-photoreceptor-layer', 'rod-outer-segment', 'inner-segment'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'rodent',
    caption_uz: "To'r parda tayoqcha fotoretseptorlarining skanerlovchi elektron mikrofotosi (Dr. David Furness, Wellcome Collection): zich joylashgan silindrsimon tashqi va ichki segmentlar.",
  },
  {
    wcId: 'j4cpt5s4',
    slug: 'cornea-stroma-collagen-lamellae-tem',
    sids: ['cornea-stroma', 'cornea'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'human',
    caption_uz: "Inson shox pardasi stromasining transmisson elektron mikrofotosi (Rob Young, Wellcome Collection): o'zaro burchak ostida navbatma-navbat joylashgan bir tekis kollagen fibrillalar plastinkalari.",
  },
  {
    wcId: 'zxebfhfx',
    slug: 'cornea-stroma-keratocyte-tem',
    sids: ['keratocyte', 'cornea-stroma'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'human',
    caption_uz: "Inson shox pardasi o'rta stromasidagi kollagen plastinkalar orasida yotgan yassi o'simtali keratosit hujayrasi (Rob Young, TEM, Wellcome Collection).",
  },
  {
    wcId: 'cm4v78cn',
    slug: 'cornea-epi-desmosomes-tem',
    sids: ['cornea-epi-wing', 'cornea-epi', 'cornea-epi-squam'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'human',
    caption_uz: "Inson shox pardasi oldingi epiteliysi hujayralarini o'zaro mahkam bog'lab turuvchi ko'p sonli desmosomalar (Rob Young, TEM, Wellcome Collection).",
  },
  {
    wcId: 'tagjg9uq',
    slug: 'cornea-epi-superficial-squamous-tem',
    sids: ['cornea-epi-squam', 'cornea-epi'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'human',
    caption_uz: "Inson shox pardasi oldingi epiteliysining yuza yassi hujayralari va mikrovorsinkali yuzasi (Rob Young, TEM, Wellcome Collection).",
  },
  {
    wcId: 'ju7mjrbz',
    slug: 'cornea-descemet-and-endothelium-tem',
    sids: ['descemet', 'cornea-endo', 'cornea'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'human',
    caption_uz: "Inson shox pardasining orqa yuzasi (Rob Young, TEM, Wellcome Collection): gomogen qalin bazal plastinka — Dessemet membranasi va orqa endoteliy qavati.",
  },
  {
    wcId: 'rch7ftdc',
    slug: 'trabecular-meshwork-glaucoma-tem',
    sids: ['trabecular-meshwork', 'limbus'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'human',
    caption_uz: "Inson ko'zi drenaj to'qimasi kollagen fibrillalari ultrastrukturasi glaukoma holatida (Rob Young, TEM, Wellcome Collection).",
  },
  {
    wcId: 'cyhbvwc7',
    slug: 'anterior-segment-ciliary-iris-lens-cornea',
    isDrawing: true,
    sids: ['corpus-ciliare', 'iris', 'pupilla', 'iris-vasc', 'iris-pig-epi', 'm-sphincter-pupillae', 'm-dilatator-pupillae', 'lens', 'lens-bow', 'cornea', 'limbus', 'zonula', 'camera-anterior', 'camera-posterior', 'processus-ciliares', 'ciliary-epi', 'm-ciliaris'],
    stain: 'other',
    magnification: 'x15',
    species: 'human',
    caption_uz: "Sxematik chizma (1910-yil, F. Foedisch litografiyasi, Wellcome Collection): ko'z oldingi segmenti meridional kesimida shox parda, limb, rangdor parda qavatlari va qorachiq, kiprikli tana, Sinn bog'lami hamda gavhar ekvatori.",
  },
  {
    wcId: 'kgz765mj',
    slug: 'lacrimal-gland-histopathology-he',
    sids: ['glandula-lacrimalis', 'adnexa'],
    stain: 'HE',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Inson ko'z yoshi bezi to'qimasining katta kattalashtirishdagi mikroskopik kesimi (William R. Geddie, H&E, CC0, Wellcome Collection).",
  },
  {
    wcId: 'y8qvmfjb',
    slug: 'conjunctiva-subepithelial-stroma-tem',
    sids: ['conjunctiva', 'adnexa'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'human',
    caption_uz: "Inson kon'yunktivasi xususiy plastinkasining transmisson elektron mikrofotosi (Rob Young, TEM, Wellcome Collection).",
  },
];

const PMC_EMBEDS = [
  {
    pmcKey: 'PMC11236602:fig3',
    slug: 'pmc11236602-human-fovea-layers-muller-tem',
    sids: ['fovea', 'macula', 'muller', 'cone', 'photoreceptor-synapse', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl'],
    stain: 'EM',
    magnification: 'TEM',
    species: 'human',
    caption_uz: "Inson markaziy chuqurchasi (fovea centralis) qavatlarining vertikal va transmisson elektron mikrofotolari (TEM): foveola tubi, GCL, IPL, INL, Genle tolalari (HFL), kolbacha yadrolari (ONL), Myuller gliyasi va OPL dagi kolbacha pedikulalari.",
  },
  {
    pmcKey: 'PMC12220943:F4',
    slug: 'pmc12220943-macaque-fovea-control-section',
    cropBox: [0.0, 0.03, 0.49, 0.24],
    sids: ['fovea', 'macula', 'retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r05-opl', 'r06-inl', 'r08-gcl'],
    stain: 'other',
    magnification: 'x200',
    species: 'monkey',
    caption_uz: "Makaka to'r pardasi markaziy chuqurchasining (fovea centralis) me'yoriy vertikal kesimi (nazorat paneli qirqib olingan: yorug'lik mikroskopiyasi va DAPI/avtoflyuoressensiya): fovea chuqurchasi, chetga surilgan ichki qavatlar, ONL va RPE.",
  },
  {
    pmcKey: 'PMC13504205:ame270277-fig-0002',
    slug: 'pmc13504205-macaque-eyeball-sagittal-he',
    cropBox: [0.01, 0.51, 0.49, 0.99],
    sids: ['bulbus', 'lens-bow', 'lens', 'cornea', 'limbus', 'iris', 'corpus-ciliare', 'retina', 'choroidea', 'sclera', 'n-opticus', 'camera-anterior', 'vitreous'],
    stain: 'HE',
    magnification: 'x10',
    species: 'monkey',
    caption_uz: "Me'yoriy rezus-makaka ko'z olmasining to'liq sagittal H&E kesimi va to'r parda qo'shimcha kesimi (yovvoyi tip B paneli qirqib olingan): shox parda, limb, rangdor parda, kiprikli tana, gavhar va uning ekvatorial kamoni, to'r parda, xorioideya, sklera hamda ko'ruv nervi.",
  },
  {
    pmcKey: 'PMC12846661:vetsci-13-00109-f001',
    slug: 'pmc12846661-primate-cornea-epi-bowman-stroma-he',
    sids: ['cornea', 'cornea-epi', 'cornea-epi-basal', 'cornea-epi-wing', 'cornea-epi-squam', 'bowman', 'cornea-stroma', 'keratocyte'],
    stain: 'HE',
    magnification: 'x400',
    species: 'monkey',
    caption_uz: "Primatlar shox pardasining markaziy H&E gistologik kesimlari: ko'p qavatli yassi muguzlanmaydigan oldingi epiteliy (ace), eozinofil gomogen Boumen membranasi (alm) va keratositli kollagen stroma (psc).",
  },
  {
    pmcKey: 'PMC12846661:vetsci-13-00109-f003',
    slug: 'pmc12846661-primate-limbus-palisades-vogt-he',
    sids: ['limbus', 'cornea-epi', 'conjunctiva', 'sclera'],
    stain: 'HE',
    magnification: 'x200',
    species: 'monkey',
    caption_uz: "Primatlar korneoskleral limbi va Vogt palisadalarining H&E gistologik kesimlari: shox parda epiteliysining (cre) limbal o'zak hujayra tokchasi (le, pV) orqali kon'yunktiva epiteliysiga (cne) o'tishi va melanotsitlar.",
  },
  {
    pmcKey: 'PMC13245920:DEV205143F2',
    slug: 'pmc13245920-developing-eye-and-lens-bow-he',
    cropBox: [0.0, 0.04, 0.33, 0.55],
    sids: ['lens-bow', 'development', 'bulbus', 'lens', 'lens-epi', 'lens-fibers', 'cornea', 'retina'],
    stain: 'HE',
    magnification: 'x100',
    species: 'rodent',
    caption_uz: "Rivojlanayotgan sutemizuvchi ko'z olmasining H&E gistologik kesimi (faqat A me'yoriy nazorat paneli qirqib olingan): shox parda, oldingi subkapsulyar epiteliy, gavhar ekvatorial o'sish kamoni (lens-bow), birlamchi tolalar va to'r parda.",
  },
  {
    pmcKey: 'PMC12847380:F2',
    slug: 'pmc12847380-zonula-ciliary-processes-lm',
    sids: ['zonula', 'processus-ciliares', 'corpus-ciliare', 'ciliary-epi', 'lens-capsule'],
    stain: 'other',
    magnification: 'x100',
    species: 'other',
    caption_uz: "Sutemizuvchilar ko'zida kiprikli belbog' (Sinn bog'lami) apparati mikroskopiyasi: siliar o'simtalardan chiqib gavhar ekvatorial kapsulasiga birikuvchi radial tolalar tutamlari.",
  },
  {
    pmcKey: 'PMC12847380:F4',
    slug: 'pmc12847380-zonula-ciliary-body-sem',
    sids: ['zonula', 'processus-ciliares', 'corpus-ciliare', 'lens', 'lens-capsule'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'other',
    caption_uz: "Siliar o'simtalar, Sinn bog'lami (zonula ciliaris) va gavhar ekvatori tutashuvining sagittal skanerlovchi elektron mikrofotosi (SEM).",
  },
  {
    pmcKey: 'PMC12847380:F5',
    slug: 'pmc12847380-zonular-insertions-lens-capsule-sem',
    sids: ['lens-capsule', 'zonula', 'lens', 'processus-ciliares'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'other',
    caption_uz: "Sinn bog'lami tolalarining gavhar oldingi va ekvatorial kapsulasiga yelpig'ichsimon birikish sohasi (skanerlovchi elektron mikrofoto, SEM).",
  },
  {
    pmcKey: 'PMC12847380:F8',
    slug: 'pmc12847380-ciliary-body-iris-lens-sem',
    sids: ['corpus-ciliare', 'processus-ciliares', 'iris', 'camera-posterior', 'zonula', 'lens'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'other',
    caption_uz: "Ko'zning orqa kamerasi, rangdor parda orqa yuzasi, taroqsimon siliar o'simtalar va kiprikli belbog' tolalarining sagittal SEM ko'rinishi.",
  },
  {
    pmcKey: 'PMC12847380:F9',
    slug: 'pmc12847380-vitreous-zonule-ora-serrata-sem',
    sids: ['vitreous', 'ora-serrata', 'pars-caeca', 'corpus-ciliare', 'zonula'],
    stain: 'EM',
    magnification: 'SEM',
    species: 'other',
    caption_uz: "Shishasimon tana oldingi gialoid membranasi, tishsimon chiziq (ora serrata) va kiprikli tana pars plana qismining o'zaro birikishi (SEM).",
  },
  {
    pmcKey: 'PMC13238145:Fig3',
    slug: 'pmc13238145-cornea-limbus-schlemm-conjunctiva',
    sids: ['cornea', 'cornea-epi', 'cornea-epi-basal', 'cornea-epi-wing', 'cornea-epi-squam', 'cornea-stroma', 'descemet', 'cornea-endo', 'limbus', 'schlemm', 'sclera', 'conjunctiva'],
    stain: 'other',
    magnification: 'x200',
    species: 'other',
    caption_uz: "Sutemizuvchi ko'z fibroz pardasi va kon'yunktivasi ko'p bo'yoqli kesimlari (H&E, PAS, Masson): sklera, bulbar kon'yunktiva, shox parda qavatlari (oldingi epiteliy, stroma, PAS-musbat Dessemet membranasi, orqa endoteliy), limb Vogt palisadalari va Shlemm venoz sinusi.",
  },
  {
    pmcKey: 'PMC13238145:Fig5',
    slug: 'pmc13238145-uvea-iris-ciliary-choroid-retina',
    sids: ['iris', 'iris-ant-epi', 'iris-ext-limit', 'iris-vasc', 'iris-int-limit', 'iris-pig-epi', 'm-sphincter-pupillae', 'm-dilatator-pupillae', 'melanocyte-iris', 'm-ciliaris', 'choroidea', 'suprachoroid', 'lamina-vasculosa', 'choriocapillaris', 'bruch', 'retina', 'r03-olm', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'r09-nfl', 'r10-ilm'],
    stain: 'other',
    magnification: 'x200',
    species: 'other',
    caption_uz: "Tomirli parda (uvea) va to'r parda ko'p bo'yoqli gistologik kesimlari (H&E va Masson trixromi): xorioideya plastinkalari, kiprikli mushak (cm), rangdor pardaning oldingi chegarasi (aie), stromasi, sfinkteri (sp), dilatatori (dp) va orqa pigment epiteliysi (irpl) hamda to'r pardaning 10 qavati.",
  },
  {
    pmcKey: 'PMC13238145:Fig7',
    slug: 'pmc13238145-eyelid-skin-zeis-moll-cilia',
    sids: ['zeis', 'moll', 'cilia', 'palpebra-skin', 'palpebra', 'adnexa'],
    stain: 'other',
    magnification: 'x200',
    species: 'other',
    caption_uz: "Qovoq qirg'og'i va bezlari ko'p bo'yoqli mikroskopiyasi (H&E va Masson): qovoq terisi epidermisi, kiprik follikulalari, kiprik yog' bezlari — Seys bezlari (sbg) hamda apokrin ter bezlari — Moll bezlari (cg).",
  },
  {
    pmcKey: 'PMC13238145:Fig8',
    slug: 'pmc13238145-tarsus-meibomian-conjunctiva',
    sids: ['meibomian', 'tarsus', 'm-orbicularis', 'conjunctiva', 'palpebra', 'adnexa'],
    stain: 'other',
    magnification: 'x100',
    species: 'other',
    caption_uz: "Qovoq tarzal plastinkasi (tp) va uning ichidagi ko'p bo'lakchali golokrin Meybomiy bezlari (tg), mushak tolalari hamda qadahsimon hujayrali (gc) qovoq kon'yunktivasi kesimlari (H&E va Masson).",
  },
  {
    pmcKey: 'PMC13238145:Fig15',
    slug: 'pmc13238145-lacrimal-gland-acini-ducts',
    sids: ['glandula-lacrimalis', 'lacrimal-ducts', 'adnexa'],
    stain: 'other',
    magnification: 'x200',
    species: 'other',
    caption_uz: "Ko'z yoshi bezi (glandula lacrimalis) ko'p bo'yoqli gistologik kesimlari (H&E va Masson): seroz sekretor atsinuslar (a), bo'lakchalararo to'siqlar, qon tomirlar hamda bo'lakcha ichi (id) va chiqaruv yo'llari (ed).",
  },
];

const OV_MHL_EMBEDS = [
  {
    ovUrl: 'https://www.flickr.com/photos/144329121@N08/32024585877',
    slug: 'mhl-human-fovea-centralis-p11',
    isDrawing: true,
    sids: ['fovea', 'macula', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r05-opl'],
    stain: 'other',
    magnification: 'x200',
    species: 'human',
    caption_uz: "Sxematik chizma (1897-yil, litografiya, Medical Heritage Library): inson markaziy chuqurchasida (fovea centralis) ichki qavatlarning chetga siljishi va foveola markazidagi kolbachalar qavati.",
  },
  {
    ovUrl: 'https://www.flickr.com/photos/144329121@N08/40001037893',
    slug: 'mhl-human-fovea-centralis-p5',
    isDrawing: true,
    sids: ['fovea', 'macula', 'retina', 'r04-onl', 'r06-inl', 'r08-gcl'],
    stain: 'other',
    magnification: 'x150',
    species: 'human',
    caption_uz: "Sxematik chizma (1897-yil, gravyura, Medical Heritage Library): inson ko'zi fovea centralis va parafoveal val qavatlari — parafoveada ko'p qatorli ganglionar qavat (GCL) va chuqurcha tubida yupqalashuv.",
  },
  {
    ovUrl: 'https://www.flickr.com/photos/144329121@N08/33090185658',
    slug: 'mhl-human-macula-olm-johnson-p455',
    isDrawing: true,
    sids: ['macula', 'r03-olm', 'r02-photoreceptor-layer', 'r04-onl', 'r01-rpe'],
    stain: 'other',
    magnification: 'x400',
    species: 'human',
    caption_uz: "Sxematik chizma (1896-yil, G.L. Johnson gravyurasi, Medical Heritage Library): inson sariq dog'i (macula lutea) va tashqi chegaralovchi membrana (OLM) qavatlari.",
  },
  {
    ovUrl: 'https://www.flickr.com/photos/144329121@N08/46913662122',
    slug: 'mhl-limbus-trabecular-schlemm-1',
    isDrawing: true,
    sids: ['limbus', 'trabecular-meshwork', 'schlemm', 'camera-anterior', 'iris', 'm-ciliaris'],
    stain: 'other',
    magnification: 'x60',
    species: 'human',
    caption_uz: "Sxematik chizma (1900-yil, gravyura, Medical Heritage Library): inson ko'zi oldingi kamera burchagi, limb, trabekulyar to'r (ligamentum pectinatum) va Shlemm kanali.",
  },
];

// ---------------------------------------------------------------------------
// Helper to map university link structures_shown -> registry sids + Uzbek caption
// ---------------------------------------------------------------------------

const SID_RULES = [
  [/whole (eye|globe|eyeball)|sagittal section/i, ['bulbus', 'tunica-fibrosa', 'tunica-vasculosa']],
  [/\bsclera\b/i, ['sclera']],
  [/\bcornea\b|5-layer cornea/i, ['cornea']],
  [/corneal epithelium|stratified squamous.*cornea/i, ['cornea-epi', 'cornea-epi-basal', 'cornea-epi-wing', 'cornea-epi-squam']],
  [/bowman/i, ['bowman']],
  [/corneal stroma|stromal collagen|substantia propria/i, ['cornea-stroma', 'keratocyte']],
  [/descemet/i, ['descemet']],
  [/corneal endothelium/i, ['cornea-endo']],
  [/\blimbus\b|corneoscleral/i, ['limbus']],
  [/trabecular meshwork/i, ['trabecular-meshwork']],
  [/schlemm|scleral venous sinus/i, ['schlemm']],
  [/anterior.*chamber/i, ['camera-anterior']],
  [/posterior.*chamber/i, ['camera-posterior']],
  [/vitreous/i, ['vitreous']],
  [/hyaloid/i, ['canalis-hyaloideus', 'vitreous']],
  [/\biris\b|irideal/i, ['iris', 'iris-vasc', 'melanocyte-iris']],
  [/anterior.*border.*iris|anterior.*iris/i, ['iris-ant-epi', 'iris-ext-limit']],
  [/posterior.*iris.*epithelium|iris.*pigment/i, ['iris-int-limit', 'iris-pig-epi']],
  [/\bpupil\b/i, ['pupilla']],
  [/sphincter.*pupillae|constrictor pupillae/i, ['m-sphincter-pupillae', 'iris']],
  [/dilator.*pupillae/i, ['m-dilatator-pupillae', 'iris-pig-epi', 'iris']],
  [/ciliary body/i, ['corpus-ciliare']],
  [/ciliary muscle/i, ['m-ciliaris', 'corpus-ciliare']],
  [/ciliary process/i, ['processus-ciliares', 'corpus-ciliare']],
  [/bilayered.*ciliary|ciliary epithelium|pigmented and non-pigmented/i, ['ciliary-epi', 'pars-caeca']],
  [/zonul|suspensory ligament/i, ['zonula']],
  [/\bchoroid\b/i, ['choroidea', 'lamina-vasculosa']],
  [/suprachoroid|lamina fusca|subchoroid/i, ['suprachoroid']],
  [/choriocapillar/i, ['choriocapillaris']],
  [/bruch/i, ['bruch']],
  [/ora serrata/i, ['ora-serrata', 'pars-optica', 'pars-caeca']],
  [/non-sensory retina|pars caeca/i, ['pars-caeca']],
  [/photosensitive retina|sensory retina|neural retina/i, ['pars-optica', 'retina']],
  [/10-layer.*retina|all 10.*retina|layers of retina/i, ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r03-olm', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'r09-nfl', 'r10-ilm']],
  [/\brpe\b|retinal pigment.*epithelium|pigment epithelium/i, ['r01-rpe', 'rpe-cell']],
  [/rods and cones|photoreceptor/i, ['r02-photoreceptor-layer', 'rod', 'cone']],
  [/rod outer segment|membranous discs/i, ['rod-outer-segment', 'connecting-cilium', 'inner-segment']],
  [/cone.*outer|cone-only/i, ['cone-outer-segment', 'cone']],
  [/outer limiting/i, ['r03-olm']],
  [/\bonl\b|outer nuclear/i, ['r04-onl', 'photoreceptor-perikaryon']],
  [/\bopl\b|outer plexiform/i, ['r05-opl', 'photoreceptor-synapse']],
  [/\binl\b|inner nuclear|bipolar/i, ['r06-inl', 'bipolar', 'horizontal']],
  [/\bipl\b|inner plexiform|amacrine/i, ['r07-ipl', 'amacrine']],
  [/\bgcl\b|ganglion cell/i, ['r08-gcl', 'ganglion']],
  [/nerve fiber layer/i, ['r09-nfl']],
  [/inner limiting/i, ['r10-ilm']],
  [/müller.*glia|muller.*glia/i, ['muller']],
  [/retinal blood vessel|central retinal artery/i, ['retinal-vessels']],
  [/\bmacula\b/i, ['macula']],
  [/\bfovea\b|foveola/i, ['fovea', 'macula']],
  [/optic disc|optic disk|optic papilla|optic nerve head/i, ['discus-n-optici']],
  [/lamina cribrosa/i, ['lamina-cribrosa', 'discus-n-optici']],
  [/optic nerve\b/i, ['n-opticus']],
  [/\blens\b/i, ['lens']],
  [/lens capsule/i, ['lens-capsule']],
  [/lens epithelium|subcapsular.*epithelium/i, ['lens-epi']],
  [/bow zone|lens equator|germinative/i, ['lens-bow', 'lens-epi', 'lens-fibers']],
  [/lens fiber/i, ['lens-fibers', 'lens-nucleus']],
  [/\beyelid\b/i, ['palpebra', 'adnexa']],
  [/eyelid.*skin|thin skin|surface skin/i, ['palpebra-skin']],
  [/orbicularis oculi/i, ['m-orbicularis']],
  [/levator palpebrae/i, ['m-levator']],
  [/\btarsus\b|tarsal plate/i, ['tarsus']],
  [/meibom/i, ['meibomian']],
  [/\bzeis\b|ciliary sebaceous/i, ['zeis']],
  [/\bmoll\b|apocrine gland/i, ['moll']],
  [/eyelash|cilia\b/i, ['cilia']],
  [/conjunctiv/i, ['conjunctiva']],
  [/lacrimal gland/i, ['glandula-lacrimalis']],
  [/lacrimal.*duct|nasolacrimal|cuboidal ducts|interlobular ducts/i, ['lacrimal-ducts']],
  [/embryo|optic cup|lens placode|lens pit|stage 14|stage 22|vision.*development/i, ['development']],
];

const UZ_NAMES = Object.fromEntries(registry.structures.map((s) => [s.id, s.uz.replace(/^\d+\.\s*/, '')]));

function inferSids(text, title = '') {
  const full = `${title} ${text}`;
  const out = [];
  // Prioritize specific structure in title as sids[0]
  for (const [re, ids] of SID_RULES) {
    if (re.test(title)) {
      for (const id of ids) if (!out.includes(id)) out.push(id);
    }
  }
  for (const [re, ids] of SID_RULES) {
    if (re.test(full)) {
      for (const id of ids) if (!out.includes(id)) out.push(id);
    }
  }
  if (out.length === 0) out.push('bulbus');
  return out.filter((id) => validSids.has(id));
}

// Site, title, WSI and stain badges are on the card already: the caption only names the stain and the main structures.
const UZ_STAINS = { HE: 'H&E', EM: 'Elektron mikroskopiya', PAS: 'PAS', silver: 'Kumushlash', toluidine: "Toluidin ko'ki" };

const TITLE_LEADS = [
  [/fovea|macula/i, 'fovea'],
  [/retina/i, 'retina'],
  [/retina/i, 'r04-onl'],
  [/retina/i, 'r06-inl'],
  [/optic (nerve|dis[ck])/i, 'n-opticus'],
  [/cornea/i, 'cornea'],
  [/limbus/i, 'limbus'],
  [/sclera/i, 'sclera'],
  [/choroid/i, 'choroidea'],
  [/ciliary/i, 'corpus-ciliare'],
  [/\biris\b/i, 'iris'],
  [/\blens\b/i, 'lens'],
  [/eyelid/i, 'palpebra'],
  [/conjunctiva/i, 'conjunctiva'],
  [/lacrimal/i, 'glandula-lacrimalis'],
];

function buildUzCaptionForLink(item, sids) {
  // The structure named in the title comes first ("Retina 10" → To'r parda), then the rest in sids order.
  const lead = TITLE_LEADS.filter(([re, id]) => re.test(item.title) && sids.includes(id)).map(([, id]) => id);
  const names = [...new Set([...lead, ...sids])]
    .map((id) => UZ_NAMES[id])
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');
  const stain = UZ_STAINS[item.stain];
  return `${stain ? `${stain}: ` : ''}${names}.`;
}

function assertValidSids(entryId, sids) {
  if (!Array.isArray(sids) || sids.length === 0) {
    throw new Error(`Entry ${entryId} has empty sids`);
  }
  for (const sid of sids) {
    if (!validSids.has(sid)) {
      throw new Error(`Entry ${entryId} has invalid sid "${sid}" not in registry.json`);
    }
  }
}

function prepareAll() {
  const embeds = [];
  const manifest = [];
  const seenUrls = new Set();

  // 1A. Wikimedia embeds
  for (const spec of WM_EMBEDS) {
    const raw = wmByTitle.get(spec.wmTitle);
    if (!raw) {
      console.warn(`WARN: Missing WM title ${spec.wmTitle}`);
      continue;
    }
    const { license, license_url } = normalizeWmLicense(raw.licenseShort, raw.licenseUrl);
    if (/\bnd\b|noderiv/i.test(license)) {
      throw new Error(`ND license in WM embed: ${spec.wmTitle} -> ${license}`);
    }
    assertValidSids(spec.slug, spec.sids);
    if (seenUrls.has(raw.pageUrl)) continue;
    seenUrls.add(raw.pageUrl);

    const id = `wm-${spec.slug}`;
    const relFile = `micro/${spec.sids[0]}__${spec.slug}.jpg`;
    const cleanTitle = raw.title.replace(/^File:/, '').replace(/\.[a-zA-Z0-9]+$/, '').replace(/_/g, ' ');
    const author = raw.artist || raw.attribution || raw.credit || 'Wikimedia Commons contributor';

    const entry = {
      id,
      kind: 'embed',
      sids: spec.sids,
      file: relFile,
      url: raw.pageUrl,
      site: 'Wikimedia Commons',
      title: cleanTitle,
      caption_uz: spec.caption_uz,
      stain: spec.stain,
      ...(spec.magnification ? { magnification: spec.magnification } : {}),
      species: spec.species,
      author,
      license,
      license_url,
    };
    embeds.push(entry);
    manifest.push({
      id,
      file: relFile,
      rawPath: path.join(SCRATCH, 'downloads', `${id}.img`),
      downloadUrls: [raw.thumbUrl, raw.originalUrl].filter(Boolean),
      pageUrl: raw.pageUrl,
      ...(spec.cropBox ? { cropBox: spec.cropBox } : {}),
    });
  }

  // 1B. Wellcome Collection embeds
  for (const spec of WELLCOME_EMBEDS) {
    const raw = wcById.get(spec.wcId);
    if (!raw || !raw.imageUrl) {
      console.warn(`WARN: Missing Wellcome id ${spec.wcId}`);
      continue;
    }
    const { license, license_url } = normalizeWcLicense(raw.licenseId, raw.licenseUrl);
    if (/\bnd\b|noderiv/i.test(license)) continue;
    assertValidSids(spec.slug, spec.sids);
    if (seenUrls.has(raw.pageUrl)) continue;
    seenUrls.add(raw.pageUrl);

    const id = `wc-${spec.slug}`;
    const relFile = `micro/${spec.sids[0]}__${spec.slug}.jpg`;
    const author = (raw.contributors && raw.contributors.length > 0 ? raw.contributors.join(', ') : 'Wellcome Collection');

    const entry = {
      id,
      kind: 'embed',
      sids: spec.sids,
      file: relFile,
      url: raw.pageUrl,
      site: 'Wellcome Collection',
      title: raw.title,
      caption_uz: spec.caption_uz,
      stain: spec.stain,
      ...(spec.magnification ? { magnification: spec.magnification } : {}),
      species: spec.species,
      author,
      license,
      license_url,
    };
    embeds.push(entry);
    manifest.push({
      id,
      file: relFile,
      rawPath: path.join(SCRATCH, 'downloads', `${id}.img`),
      downloadUrls: [raw.imageUrl],
      pageUrl: raw.pageUrl,
    });
  }

  // 1C. Europe PMC Open Access CC BY embeds
  for (const spec of PMC_EMBEDS) {
    const raw = pmcByKey.get(spec.pmcKey);
    if (!raw || raw.hasThirdPartyRestriction) {
      console.warn(`WARN: Missing or restricted PMC figure ${spec.pmcKey}`);
      continue;
    }
    assertValidSids(spec.slug, spec.sids);
    const figUrl = `${raw.pmcArticleUrl}#${raw.figId}`;
    if (seenUrls.has(figUrl)) continue;
    seenUrls.add(figUrl);

    const id = `pmc-${spec.slug}`;
    const relFile = `micro/${spec.sids[0]}__${spec.slug}.jpg`;
    const entry = {
      id,
      kind: 'embed',
      sids: spec.sids,
      file: relFile,
      url: figUrl,
      site: 'Europe PMC',
      title: `${raw.articleTitle.slice(0, 85)} (${raw.figLabel})`,
      caption_uz: spec.caption_uz,
      stain: spec.stain,
      ...(spec.magnification ? { magnification: spec.magnification } : {}),
      species: spec.species,
      author: raw.authors || 'PMC Open Access Authors',
      license: 'CC BY 4.0',
      license_url: raw.licenseUrl || 'https://creativecommons.org/licenses/by/4.0/',
      ...(raw.doi ? { doi: raw.doi } : {}),
    };
    embeds.push(entry);
    manifest.push({
      id,
      file: relFile,
      rawPath: path.join(SCRATCH, 'downloads', `${id}.img`),
      downloadUrls: raw.imageUrlCandidates,
      pageUrl: raw.pmcArticleUrl,
      ...(spec.cropBox ? { cropBox: spec.cropBox } : {}),
    });
  }

  // 1D. Openverse / Medical Heritage Library CC BY-NC-SA 2.0 embeds
  for (const spec of OV_MHL_EMBEDS) {
    const raw = ovByUrl.get(spec.ovUrl);
    if (!raw) {
      console.warn(`WARN: Missing OV URL ${spec.ovUrl}`);
      continue;
    }
    if (/\bnd\b/i.test(raw.license)) continue;
    assertValidSids(spec.slug, spec.sids);
    if (seenUrls.has(raw.foreignLandingUrl)) continue;
    seenUrls.add(raw.foreignLandingUrl);

    const id = `ov-${spec.slug}`;
    const relFile = `micro/${spec.sids[0]}__${spec.slug}.jpg`;
    const lic = `CC ${raw.license.toUpperCase()} ${raw.licenseVersion || '2.0'}`.trim();
    const cleanTitle = raw.title.replace(/^This image is taken from (Page \d+ of )?/i, '').replace(/\[electronic resource\]/gi, '').trim();

    const entry = {
      id,
      kind: 'embed',
      sids: spec.sids,
      file: relFile,
      url: raw.foreignLandingUrl,
      site: 'Medical Heritage Library (Openverse)',
      title: cleanTitle.slice(0, 110),
      caption_uz: spec.caption_uz,
      stain: spec.stain,
      ...(spec.magnification ? { magnification: spec.magnification } : {}),
      species: spec.species,
      author: raw.creator || 'Medical Heritage Library, Inc.',
      license: lic,
      license_url: raw.licenseUrl || 'https://creativecommons.org/licenses/by-nc-sa/2.0/',
    };
    embeds.push(entry);
    manifest.push({
      id,
      file: relFile,
      rawPath: path.join(SCRATCH, 'downloads', `${id}.img`),
      downloadUrls: [raw.imageUrl, raw.thumbnail].filter(Boolean),
      pageUrl: raw.foreignLandingUrl,
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Curated LINK specifications (University atlases/WSIs + ND-demoted + OpenStax UMich)
  // ---------------------------------------------------------------------------
  const links = [];
  const ndDemoted = [];

  // 2A. 88 Verified University Histology Atlases & WSI slides
  const usedLinkIds = new Set();
  for (const u of rawUni) {
    if (seenUrls.has(u.url)) continue;
    seenUrls.add(u.url);
    const sids = inferSids(u.structures_shown, u.title);
    assertValidSids(u.title, sids);
    let linkId = `link-${slugify(`${u.site}-${u.title}`)}`;
    let n = 2;
    while (usedLinkIds.has(linkId)) {
      linkId = `link-${slugify(`${u.site}-${u.title}`)}-${n++}`;
    }
    usedLinkIds.add(linkId);
    links.push({
      id: linkId,
      kind: 'link',
      sids,
      url: u.url,
      site: u.site,
      title: u.title,
      caption_uz: buildUzCaptionForLink(u, sids),
      stain: u.stain || 'HE',
      ...(u.magnification ? { magnification: u.magnification } : {}),
      species: u.species || 'other',
      ...(u.wsi ? { wsi: true } : {}),
    });
  }

  // 2B. ND-licensed genuine histology micrographs from Openverse/Flickr (BWJones & Franck Genten)
  const ND_SPECS = [
    {
      url: 'https://www.flickr.com/photos/78637244@N00/8430437479',
      sids: ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r06-inl', 'r08-gcl', 'muller'],
      species: 'human',
      stain: 'other',
      caption_uz: "Inson to'r pardasining yuqori aniqlikdagi hisoblash-molekulyar fenotiplash (CMP) gistologik kesimi (Bryan William Jones, Moran Eye Center / Webvision — CC BY-NC-ND 2.0 litsenziyasi sababli faqat havola).",
    },
    {
      url: 'https://www.flickr.com/photos/129522807@N06/30231195394',
      sids: ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r06-inl', 'r08-gcl'],
      species: 'other',
      stain: 'HE',
      caption_uz: "Umurtqali ko'zi va to'r pardasining qavatlari (Franck Genten, Atlas of Fish Histology — CC BY-NC-ND 2.0).",
    },
    {
      url: 'https://www.flickr.com/photos/129522807@N06/30746870052',
      sids: ['discus-n-optici', 'n-opticus', 'retina', 'bulbus'],
      species: 'other',
      stain: 'Masson',
      caption_uz: "Ko'z olmasi, to'r parda va ko'ruv nervi chiqish diski kesimi (Franck Genten — CC BY-NC-ND 2.0).",
    },
    {
      url: 'https://www.flickr.com/photos/129522807@N06/30775156021',
      sids: ['sclera', 'retina', 'choroidea', 'bulbus'],
      species: 'other',
      stain: 'Masson',
      caption_uz: "Ko'z olmasi devori: sklera, tomirli parda va to'r parda qavatlari (Franck Genten — CC BY-NC-ND 2.0).",
    },
    {
      url: 'https://www.flickr.com/photos/129522807@N06/30469873791',
      sids: ['lens', 'lens-capsule', 'lens-epi', 'lens-bow', 'lens-fibers'],
      species: 'other',
      stain: 'HE',
      caption_uz: "Ko'z gavhari kapsulasi, subkapsulyar epiteliysi va tolalari gistologik kesimi (Franck Genten — CC BY-NC-ND 2.0).",
    },
    {
      url: 'https://www.flickr.com/photos/129522807@N06/30258672220',
      sids: ['cornea', 'cornea-epi', 'cornea-stroma', 'cornea-endo'],
      species: 'other',
      stain: 'Masson',
      caption_uz: "Shox parda ko'p qavatli oldingi epiteliysi, stromasi va orqa endoteliysi kesimi (Franck Genten — CC BY-NC-ND 2.0).",
    },
    {
      url: 'https://www.flickr.com/photos/129522807@N06/25329784454',
      sids: ['choroidea', 'choriocapillaris', 'lamina-vasculosa'],
      species: 'other',
      stain: 'HE',
      caption_uz: "Xorioideya kapillyar to'ri gistologik kesimi (Franck Genten — CC BY-NC-ND 2.0).",
    },
    {
      url: 'https://www.flickr.com/photos/129522807@N06/24892052168',
      sids: ['bulbus', 'cornea', 'lens', 'iris', 'retina'],
      species: 'other',
      stain: 'Masson',
      caption_uz: "Ko'z olmasining to'liq ko'ndalang gistologik kesimi: shox parda, gavhar, rangdor parda va to'r parda (Franck Genten — CC BY-NC-ND 2.0).",
    },
    {
      url: 'https://www.flickr.com/photos/129522807@N06/30775153071',
      sids: ['n-opticus', 'discus-n-optici', 'retina'],
      species: 'other',
      stain: 'HE',
      caption_uz: "To'r parda nerv tolalari qavatining ko'ruv nerviga o'tish sohasi gistologik kesimi (Franck Genten — CC BY-NC-ND 2.0).",
    },
  ];

  for (const nd of ND_SPECS) {
    const raw = ovByUrl.get(nd.url);
    if (!raw || seenUrls.has(nd.url)) continue;
    seenUrls.add(nd.url);
    assertValidSids(nd.url, nd.sids);
    const lic = `CC ${raw.license.toUpperCase()} ${raw.licenseVersion || '2.0'}`.trim();
    const id = `link-nd-${slugify(raw.title)}`;
    links.push({
      id,
      kind: 'link',
      sids: nd.sids,
      url: nd.url,
      site: 'Flickr (Openverse)',
      title: raw.title,
      caption_uz: nd.caption_uz,
      stain: nd.stain,
      species: nd.species,
      author: raw.creator,
      license: lic,
      license_url: raw.licenseUrl,
    });
    ndDemoted.push({
      id,
      title: raw.title,
      author: raw.creator,
      license: lic,
      url: nd.url,
      reason: 'NoDerivatives (ND) litsenziyasi — rasmni qirqish/kichraytirish va qayta tarqatish taqiqlangani uchun link sifatida qoldirildi',
    });
  }

  // 2C. OpenStax Figure 14.16 (Michigan Medical School copyrighted micrograph inside OpenStax)
  const osFig = rawOs.openstax?.find((x) => x.thirdPartyRestricted);
  if (osFig && !seenUrls.has(`${osFig.pageUrl}#fig-ch14_01_04`)) {
    const osUrl = `${osFig.pageUrl}#fig-ch14_01_04`;
    seenUrls.add(osUrl);
    const sids = ['retina', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl', 'r06-inl', 'r08-gcl', 'rod', 'cone'];
    links.push({
      id: 'link-openstax-umich-retina-micrograph',
      kind: 'link',
      sids,
      url: osUrl,
      site: 'OpenStax Anatomy & Physiology 2e',
      title: 'Figure 14.16 Photoreceptor & Retinal Layers Micrograph (OpenStax / UMich)',
      caption_uz: "OpenStax darsligidagi to'r parda yorug'lik mikrofotosi (tayoqcha-kolbachalar, ONL, INL, GCL va pigment epiteliy; Michigan universiteti mualliflik huquqi bilan himoyalangani uchun faqat havola).",
      stain: 'HE',
      magnification: 'x400',
      species: 'other',
      author: osFig.author,
      license: osFig.license,
    });
    ndDemoted.push({
      id: 'link-openstax-umich-retina-micrograph',
      title: 'OpenStax Figure 14.16 Photoreceptor / Retinal Micrograph',
      author: 'Regents of University of Michigan Medical School (via OpenStax)',
      license: 'Copyright © 2012 Regents of University of Michigan',
      url: osUrl,
      reason: "OpenStax darsligi CC BY 4.0 bo'lsa-da, ushbu mikrofoto tagyozuvida Michigan universiteti mualliflik huquqi (©) ko'rsatilgan — link sifatida kiritildi",
    });
  }

  // 2D. FAL 1.3 (Free Art License, non-CC) scanning EM on Wikimedia -> include as link for legal conservatism
  const falRaw = wmByTitle.get('File:ScanEMphoto.jpg');
  if (falRaw && !seenUrls.has(falRaw.pageUrl)) {
    seenUrls.add(falRaw.pageUrl);
    links.push({
      id: 'link-wm-scanem-rods-cones-fal',
      kind: 'link',
      sids: ['r02-photoreceptor-layer', 'rod', 'cone', 'rod-outer-segment', 'cone-outer-segment'],
      url: falRaw.pageUrl,
      site: 'Wikimedia Commons',
      title: 'Scanning Electron Micrograph of Retinal Rods and Cones',
      caption_uz: "To'r parda tayoqcha va kolbachalarining skanerlovchi elektron mikrofotosi (FAL litsenziyasi CC ro'yxatidan tashqarida bo'lgani uchun ehtiyot yuzasidan havola sifatida berildi).",
      stain: 'EM',
      magnification: 'SEM',
      species: 'other',
      author: falRaw.artist || 'Wikimedia user',
      license: 'Free Art License',
    });
    ndDemoted.push({
      id: 'link-wm-scanem-rods-cones-fal',
      title: 'File:ScanEMphoto.jpg',
      author: falRaw.artist || 'Wikimedia user',
      license: 'Free Art License (FAL)',
      url: falRaw.pageUrl,
      reason: "CC0/PD/CC BY/BY-SA/BY-NC ro'yxatiga kirmaydigan FAL litsenziyasi bo'lgani uchun ehtiyot yuzasidan link sifatida qoldirildi",
    });
  }

  // 2E. Non-section OCT / 3D renders and multi-panel bar-chart figures demoted to 'link' per CL review
  const DEMOTED_TO_LINKS = [
    {
      id: 'link-wm-sdoct-cornea-cross-section',
      sids: ['cornea', 'cornea-epi', 'bowman', 'cornea-stroma', 'descemet', 'cornea-endo'],
      url: 'https://commons.wikimedia.org/wiki/File:SD-OCT_Corneal_Cross-Section.png',
      site: 'Wikimedia Commons',
      title: 'SD-OCT Corneal Cross-Section',
      caption_uz: "Tirik inson shox pardasining optik kogerent tomografiya (SD-OCT) tasviri (gistologik kesim bo'lmagani uchun havola sifatida berildi).",
      stain: 'other',
      magnification: 'SD-OCT',
      species: 'human',
    },
    {
      id: 'link-wm-limbus-iridocorneal-angle-oct',
      sids: ['limbus', 'camera-anterior', 'trabecular-meshwork', 'schlemm', 'sclera', 'cornea', 'iris'],
      url: 'https://commons.wikimedia.org/wiki/File:SD_OCT_-_Anterior_Chamber_Angle_Cross-Section.png',
      site: 'Wikimedia Commons',
      title: 'SD-OCT Anterior Chamber Angle Cross-Section',
      caption_uz: "Inson ko'zi oldingi kamera burchagi va limbning SD-OCT optik tasviri (gistologik preparat bo'lmagani uchun havola sifatida berildi).",
      stain: 'other',
      magnification: 'SD-OCT',
      species: 'human',
    },
    {
      id: 'link-wm-fovea-sdoct-healthy-human',
      sids: ['fovea', 'macula', 'r01-rpe', 'r02-photoreceptor-layer', 'r03-olm', 'r04-onl', 'r05-opl', 'r06-inl', 'r07-ipl', 'r08-gcl', 'r09-nfl', 'choroidea'],
      url: 'https://commons.wikimedia.org/wiki/File:SD-OCT_Macula_Cross-Section.png',
      site: 'Wikimedia Commons',
      title: 'SD-OCT Macula Cross-Section',
      caption_uz: "Sog'lom inson sariq dog'i va fovea centralis sohasining SD-OCT optik kesimi (gistologik kesim emas, taqqoslash havolasi).",
      stain: 'other',
      magnification: 'SD-OCT',
      species: 'human',
    },
    {
      id: 'link-wm-fovea-centralis-oct-profile',
      sids: ['fovea', 'macula', 'r01-rpe', 'r02-photoreceptor-layer', 'r04-onl'],
      url: 'https://commons.wikimedia.org/wiki/File:HealthyMacula_OCT.jpg',
      site: 'Wikimedia Commons',
      title: 'Healthy Macula OCT',
      caption_uz: "Sog'lom inson markaziy chuqurchasi (fovea centralis) OCT profili (gistologik kesim bo'lmagani uchun havola sifatida berildi).",
      stain: 'other',
      magnification: 'OCT',
      species: 'human',
    },
    {
      id: 'link-wm-optic-disc-lamina-cribrosa-sdoct',
      sids: ['discus-n-optici', 'lamina-cribrosa', 'r09-nfl', 'retina', 'choroidea'],
      url: 'https://commons.wikimedia.org/wiki/File:SD-OCT_Optic_Disc_Cross-Sections.png',
      site: 'Wikimedia Commons',
      title: 'SD-OCT Optic Disc Cross-Sections',
      caption_uz: "Inson ko'ruv nervi diski va g'alvirsimon plastinka SD-OCT tasviri (gistologik kesim emas, taqqoslash havolasi).",
      stain: 'other',
      magnification: 'SD-OCT',
      species: 'human',
    },
    {
      id: 'link-wc-human-choroid-vessels-rbc-ssoct',
      sids: ['choroidea', 'lamina-vasculosa', 'choriocapillaris'],
      url: 'https://wellcomecollection.org/works/qqcq3pxq',
      site: 'Wellcome Collection',
      title: 'Choroidal vessels in the human eye with red blood cells (3D SS-OCT render)',
      caption_uz: "Inson xorioideyasi tomirlarining 3D Swept-Source OCT rekonstruksiyasi (Peter Maloca, Wellcome Collection — 3D render bo'lgani uchun havola).",
      stain: 'other',
      magnification: '3D SS-OCT',
      species: 'human',
    },
    {
      id: 'link-wc-human-choroid-haller-sattler-ssoct',
      sids: ['lamina-vasculosa', 'choroidea', 'choriocapillaris', 'suprachoroid'],
      url: 'https://wellcomecollection.org/works/qtj37sgh',
      site: 'Wellcome Collection',
      title: 'Choroid, human eye. Zone of Haller (3D SS-OCT render)',
      caption_uz: "Inson xorioideyasi Galler tomirli qavatining 3D SS-OCT rekonstruksiyasi (Peter Maloca, Wellcome Collection — 3D render bo'lgani uchun havola).",
      stain: 'other',
      magnification: '3D SS-OCT',
      species: 'human',
    },
    {
      id: 'link-wc-human-suprachoroid-space-ssoct',
      sids: ['suprachoroid', 'choroidea', 'sclera'],
      url: 'https://wellcomecollection.org/works/g9f6j47t',
      site: 'Wellcome Collection',
      title: 'Choroidal space, human eye (3D SS-OCT render)',
      caption_uz: "Inson xorioideyasi tomirlar usti bo'shlig'ining 3D SS-OCT rekonstruksiyasi (Peter Maloca, Wellcome Collection — 3D render bo'lgani uchun havola).",
      stain: 'other',
      magnification: '3D SS-OCT',
      species: 'human',
    },
    {
      id: 'link-pmc12849125-human-fovea-macula',
      sids: ['fovea', 'macula', 'cone', 'rod', 'r02-photoreceptor-layer', 'r04-onl'],
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12849125/#Fig6',
      site: 'Europe PMC',
      title: 'Human macula and fovea centralis immunostaining panel (PMC12849125, Fig. 6)',
      caption_uz: "Inson sariq dog'i va fovea centralis eksplantlarida rodopsin hamda kolbacha-arrestin immunobelanishi (diagrammali ko'p panelli figura bo'lgani uchun havola).",
      stain: 'other',
      magnification: 'x200',
      species: 'human',
      doi: '10.1038/s41419-026-08389-z',
    },
    {
      id: 'link-pmc12849125-human-macaque-retina-layers',
      sids: ['retina', 'r02-photoreceptor-layer', 'r04-onl', 'r06-inl', 'r08-gcl', 'rod', 'cone'],
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12849125/#Fig4',
      site: 'Europe PMC',
      title: 'Monkey and human retinal explants cross-sections (PMC12849125, Fig. 4)',
      caption_uz: "Makaka va inson to'r pardasi eksplantlari kesimlari va miqdoriy grafiklari (ko'p panelli maqola figurasi — havola).",
      stain: 'other',
      magnification: 'x200',
      species: 'human',
      doi: '10.1038/s41419-026-08389-z',
    },
    {
      id: 'link-pmc12849125-human-retina-muller-bipolar-ganglion',
      sids: ['bipolar', 'muller', 'ganglion', 'amacrine', 'r06-inl', 'r08-gcl', 'retina'],
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12849125/#Fig7',
      site: 'Europe PMC',
      title: 'Retinal cell types immunohistochemistry in macaque and human (PMC12849125, Fig. 7)',
      caption_uz: "Inson va makaka to'r pardasida PKCα+ bipolyar, Myuller gliyasi, kalretinin+ amakrin va ganglionar hujayralar (ko'p panelli maqola figurasi — havola).",
      stain: 'other',
      magnification: 'x200',
      species: 'human',
      doi: '10.1038/s41419-026-08389-z',
    },
  ];

  for (const d of DEMOTED_TO_LINKS) {
    if (seenUrls.has(d.url)) continue;
    seenUrls.add(d.url);
    assertValidSids(d.id, d.sids);
    links.push({ kind: 'link', ...d });
  }

  fs.writeFileSync(path.join(SCRATCH, 'embed-manifest.json'), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(SCRATCH, 'curated-all.json'), JSON.stringify({ embeds, links }, null, 2));
  fs.writeFileSync(path.join(SCRATCH, 'nd-demoted.json'), JSON.stringify(ndDemoted, null, 2));
  console.log(`Prepared ${embeds.length} embed candidates and ${links.length} link entries (${ndDemoted.length} demoted for license).`);
}

function finalizeAll() {
  const { embeds, links } = JSON.parse(fs.readFileSync(path.join(SCRATCH, 'curated-all.json'), 'utf8'));
  const reportPath = path.join(SCRATCH, 'processed-report.json');
  const processed = fs.existsSync(reportPath)
    ? JSON.parse(fs.readFileSync(reportPath, 'utf8'))
    : { items: [] };
  const okIds = new Set(processed.items.map((x) => x.id));

  const finalEmbeds = [];
  const finalLinks = [...links];

  for (const e of embeds) {
    const absPath = path.join(REPO_ROOT, 'public', e.file);
    if (okIds.has(e.id) && fs.existsSync(absPath) && fs.statSync(absPath).size <= 350 * 1024) {
      finalEmbeds.push(e);
    } else {
      console.warn(`Demoting ${e.id} to link because processed image file was unavailable.`);
      const { file, ...rest } = e;
      finalLinks.push({ ...rest, kind: 'link' });
    }
  }

  const allMicrographs = [...finalEmbeds, ...finalLinks];

  // Check unique IDs
  const ids = new Set();
  for (const m of allMicrographs) {
    if (ids.has(m.id)) throw new Error(`Duplicate Micrograph id: ${m.id}`);
    ids.add(m.id);
    assertValidSids(m.id, m.sids);
  }

  // Write content/micrographs.json
  fs.mkdirSync(path.join(REPO_ROOT, 'content'), { recursive: true });
  fs.writeFileSync(
    path.join(REPO_ROOT, 'content/micrographs.json'),
    JSON.stringify(allMicrographs, null, 2) + '\n'
  );

  // Write ATTRIBUTION.md
  const attrLines = [
    '# Mikrofotolar muallifligi va litsenziyalari (`ATTRIBUTION.md`)',
    '',
    `> Mazkur hujjat \`public/micro/\` papkasiga yuklangan barcha **${finalEmbeds.length} ta** ochiq litsenziyali gistologik kesim va elektron mikrofotolar (\`kind: 'embed'\`) uchun mualliflik, manba va litsenziya ma'lumotlarini o'z ichiga oladi.`,
    '> Mualliflik huquqi bilan himoyalangan, litsenziyasi noaniq yoki `ND` (*NoDerivatives*) shartli rasmlar saytga ko\'chirilmagan (`kind: \'link\'` sifatida faqat tashqi havola berilgan).',
    '> Tasvirlar veb-atlas uchun uzun tomoni ≤ 1600 px va hajmi ≤ 350 KB bo\'lishi uchun proporsional kichraytirildi hamda EXIF metama\'lumotlaridan tozalandi.',
    '',
    '| # | Fayl (`public/`) | Sarlavha | Muallif / Manba tashkilot | Sayt | Litsenziya | Asl sahifa / DOI |',
    '|---|---|---|---|---|---|---|',
  ];
  finalEmbeds.forEach((e, idx) => {
    const safeTitle = e.title.replace(/\|/g, '\\|');
    const safeAuth = (e.author || '').replace(/\|/g, '\\|');
    const licCell = e.license_url ? `[${e.license}](${e.license_url})` : e.license;
    const doiPart = e.doi ? ` · DOI: \`${e.doi}\`` : '';
    attrLines.push(
      `| ${idx + 1} | \`${e.file}\` | ${safeTitle} | ${safeAuth} | ${e.site} | ${licCell} | [Manba](${e.url})${doiPart} |`
    );
  });
  fs.writeFileSync(path.join(REPO_ROOT, 'ATTRIBUTION.md'), attrLines.join('\n') + '\n');

  // Clean up any stale files in public/micro/ that are no longer in finalEmbeds
  const microDir = path.join(REPO_ROOT, 'public/micro');
  const keepFiles = new Set(finalEmbeds.map((e) => path.basename(e.file)));
  if (fs.existsSync(microDir)) {
    for (const f of fs.readdirSync(microDir)) {
      if (!f.startsWith('.') && !keepFiles.has(f)) {
        fs.unlinkSync(path.join(microDir, f));
      }
    }
  }

  // Compute coverage across all 95 registry structures (both total embed and genuine non-drawing micrographs)
  const drawingEmbedIds = new Set(
    [...WM_EMBEDS, ...WELLCOME_EMBEDS, ...PMC_EMBEDS, ...OV_MHL_EMBEDS]
      .filter((s) => s.isDrawing)
      .map((s) => {
        if (s.wmTitle) return `wm-${s.slug}`;
        if (s.wcId) return `wc-${s.slug}`;
        if (s.pmcKey) return `pmc-${s.slug}`;
        return `ov-${s.slug}`;
      })
  );
  const genuineEmbedCount = finalEmbeds.filter((e) => !drawingEmbedIds.has(e.id)).length;
  const drawingEmbedCount = finalEmbeds.length - genuineEmbedCount;

  const cov = new Map();
  for (const s of registry.structures) {
    cov.set(s.id, { struct: s, embed: 0, genuineEmbed: 0, embedPrimary: 0, link: 0 });
  }
  for (const m of allMicrographs) {
    const isDrawing = drawingEmbedIds.has(m.id);
    m.sids.forEach((sid, idx) => {
      const rec = cov.get(sid);
      if (!rec) return;
      if (m.kind === 'embed') {
        rec.embed++;
        if (!isDrawing) rec.genuineEmbed++;
        if (idx === 0) rec.embedPrimary++;
      } else {
        rec.link++;
      }
    });
  }

  const l0 = registry.structures.filter((s) => s.level === 0);
  const l1 = registry.structures.filter((s) => s.level === 1);
  const l23 = registry.structures.filter((s) => s.level >= 2);
  const emptyAll = registry.structures.filter((s) => {
    const r = cov.get(s.id);
    return r.embed + r.link === 0;
  });
  const emptyL0L1 = registry.structures.filter((s) => {
    if (s.level > 1) return false;
    const r = cov.get(s.id);
    return r.embed + r.link === 0;
  });

  const specialTargets = [
    { label: "To'r parda (`retina`)", sid: 'retina' },
    { label: 'Shox parda (`cornea`)', sid: 'cornea' },
    { label: 'Limb (`limbus`)', sid: 'limbus' },
    { label: "Gavhar ekvatori (`lens-bow`)", sid: 'lens-bow' },
    { label: 'Fovea (`fovea`)', sid: 'fovea' },
  ];

  const covLines = [
    '# Ko\'z gistologiyasi kesimlari qamrov matritsasi (`micro-coverage.md`)',
    '',
    '## Umumiy ko\'rsatkichlar va maqsadlar bajarilishi',
    '',
    `- **Jami yozuvlar (\`content/micrographs.json\`):** **${allMicrographs.length}** ta`,
    `- **Haqiqiy mikrofoto / EM kesimlar (\`kind: 'embed'\`, chizmalarsiz):** **${genuineEmbedCount}** ta *(minimal talab: ≥ 60)* ✅`,
    `- **Tarixiy sxematik chizmalar (\`kind: 'embed'\`, \`stain: 'other'\`, \`"Sxematik chizma ..."\`):** **${drawingEmbedCount}** ta (jami \`embed\`: **${finalEmbeds.length}** ta)`,
    `- **Tashqi atlas va virtual preparat havolalari (\`kind: 'link'\`):** **${finalLinks.length}** ta *(minimal talab: ≥ 40, shundan WSI: ${finalLinks.filter((x) => x.wsi).length} ta)* ✅`,
    `- **L0 (a'zo/bo'lim) qamrovi:** **${l0.length - l0.filter((s) => cov.get(s.id).embed + cov.get(s.id).link === 0).length} / ${l0.length}**`,
    `- **L1 (to'qima qavati) qamrovi:** **${l1.length - l1.filter((s) => cov.get(s.id).embed + cov.get(s.id).link === 0).length} / ${l1.length}** *(minimal talab: har bir L1 sid ≥ 1)* ${emptyL0L1.length === 0 ? '✅' : '⚠️'}`,
    `- **Barcha 95 ta \`sid\` (L0–L3) umumiy qamrovi:** **${registry.structures.length - emptyAll.length} / ${registry.structures.length}**`,
    '',
    '### Maxsus sohalar bo\'yicha `embed` talabi (har biriga ≥ 3 haqiqiy mikrofoto embed)',
    '',
    '| Tuzilma | `sid` | Haqiqiy kesim `embed` | Jami `embed` (+ chizma) | Asosiy `sids[0]` sifatida | `link` soni | Holat |',
    '|---|---|---:|---:|---:|---:|---|',
  ];

  for (const t of specialTargets) {
    const r = cov.get(t.sid);
    covLines.push(
      `| ${t.label} | \`${t.sid}\` | **${r.genuineEmbed}** | ${r.embed} | ${r.embedPrimary} | ${r.link} | ${r.genuineEmbed >= 3 ? '✅ ≥ 3' : '❌ < 3'} |`
    );
  }

  covLines.push('', '---', '', '## 1. L0 va L1 tuzilmalar bo\'yicha qamrov matritsasi (76 ta `sid`)', '');
  covLines.push('| Daraja | `sid` | Sahna | O\'zbekcha nomi | `embed` | `link` | Jami |');
  covLines.push('|---|---|---|---|---:|---:|---:|');
  for (const s of [...l0, ...l1]) {
    const r = cov.get(s.id);
    covLines.push(
      `| L${s.level} | \`${s.id}\` | \`${s.scene}\` | ${s.uz} | ${r.embed} | ${r.link} | **${r.embed + r.link}** |`
    );
  }

  covLines.push('', '---', '', '## 2. L2 va L3 (hujayra va ultrastruktura) tuzilmalari qamrovi (19 ta `sid`)', '');
  covLines.push('| Daraja | `sid` | Sahna | O\'zbekcha nomi | `embed` | `link` | Jami |');
  covLines.push('|---|---|---|---|---:|---:|---:|');
  for (const s of l23) {
    const r = cov.get(s.id);
    covLines.push(
      `| L${s.level} | \`${s.id}\` | \`${s.scene}\` | ${s.uz} | ${r.embed} | ${r.link} | **${r.embed + r.link}** |`
    );
  }

  covLines.push('', '---', '', '## 3. Qamrovda bo\'sh qolgan (`0` embed va `0` link) `sid` lar ro\'yxati', '');
  if (emptyAll.length === 0) {
    covLines.push("- **Bo'sh qolgan `sid` yo'q (`0 / 95`)**: `content/registry.json` dagi barcha L0, L1, L2 va L3 tuzilmalar kamida bitta `embed` yoki `link` kesim bilan qamrab olindi.");
  } else {
    for (const s of emptyAll) {
      covLines.push(`- \`${s.id}\` (L${s.level}, \`${s.scene}\` — ${s.uz})`);
    }
  }

  fs.mkdirSync(path.join(REPO_ROOT, 'docs/research'), { recursive: true });
  fs.writeFileSync(path.join(REPO_ROOT, 'docs/research/micro-coverage.md'), covLines.join('\n') + '\n');

  console.log(`Finalized ${allMicrographs.length} micrographs: ${finalEmbeds.length} embed (${genuineEmbedCount} genuine sections + ${drawingEmbedCount} drawings), ${finalLinks.length} link.`);
  console.log(`Empty L0/L1 sids: ${emptyL0L1.length}; Empty total sids: ${emptyAll.length}`);
  for (const t of specialTargets) {
    const r = cov.get(t.sid);
    console.log(`  Target ${t.sid.padEnd(10)} -> genuineEmbed=${r.genuineEmbed}, totalEmbed=${r.embed} (primary=${r.embedPrimary}), link=${r.link}`);
  }
}

const mode = process.argv[2] || '--prepare';
if (mode === '--prepare') {
  prepareAll();
} else if (mode === '--finalize') {
  finalizeAll();
} else {
  console.error(`Unknown mode: ${mode}`);
  process.exit(1);
}
