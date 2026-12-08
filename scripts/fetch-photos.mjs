// Télécharge le portrait de chaque candidat depuis Wikimedia Commons (licences libres uniquement)
// et enregistre l'auteur et la licence, obligatoires pour l'attribution.
// Usage : node scripts/fetch-photos.mjs            (ne retélécharge pas les photos existantes)
//         node scripts/fetch-photos.mjs --force    (tout retélécharger)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url);
const OUT_DIR = new URL('public/candidats/', ROOT);
const CREDITS = new URL('src/data/photos.json', ROOT);
const UA = 'Boussole2027/1.0 (projet non commercial)';
const SIZE = 240;
const force = process.argv.includes('--force');

// Titre Wikipédia quand il diffère du nom affiché.
const TITLES = {};

const data = JSON.parse(readFileSync(new URL('src/data/candidates.json', ROOT), 'utf8'));
const candidates = data.candidates ?? data;
const credits = existsSync(CREDITS) ? JSON.parse(readFileSync(CREDITS, 'utf8')) : {};
mkdirSync(OUT_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const strip = (html = '') => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// Wikimedia limite le débit (429) : on réessaie en attendant de plus en plus longtemps.
async function get(url) {
  for (let i = 0; ; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.status !== 429 || i >= 4) {
      if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}`);
      return res;
    }
    await sleep(Number(res.headers.get('retry-after')) * 1000 || 5000 * 2 ** i);
  }
}

async function api(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params });
  return (await get(url)).json();
}

for (const c of candidates) {
  const file = new URL(`${c.id}.jpg`, OUT_DIR);
  if (!force && existsSync(file) && credits[c.id]) {
    console.log(`= ${c.name} (déjà présent)`);
    continue;
  }
  try {
    // pageimages ne renvoie que des images sous licence libre (pilicense=free par défaut).
    const page = await api('fr.wikipedia.org', {
      action: 'query',
      prop: 'pageimages',
      piprop: 'thumbnail|name',
      pithumbsize: String(SIZE),
      redirects: '1',
      titles: TITLES[c.id] ?? c.name,
    });
    const p = page.query?.pages?.[0];
    if (!p?.thumbnail || !p.pageimage) throw new Error('pas de photo libre sur Wikipédia');

    const info = await api('commons.wikimedia.org', {
      action: 'query',
      prop: 'imageinfo',
      iiprop: 'extmetadata|url',
      titles: 'File:' + p.pageimage,
    });
    const ii = info.query?.pages?.[0]?.imageinfo?.[0];
    if (!ii) throw new Error("fichier absent de Commons (image locale, non libre ?)");
    const meta = ii.extmetadata ?? {};

    const img = await get(p.thumbnail.source);
    writeFileSync(file, Buffer.from(await img.arrayBuffer()));

    credits[c.id] = {
      file: `candidats/${c.id}.jpg`,
      author: strip(meta.Artist?.value) || 'Auteur inconnu',
      license: strip(meta.LicenseShortName?.value) || 'Licence libre',
      licenseUrl: meta.LicenseUrl?.value,
      source: ii.descriptionurl,
    };
    console.log(`✓ ${c.name} — ${credits[c.id].author} (${credits[c.id].license})`);
  } catch (e) {
    console.log(`✗ ${c.name} : ${e.message}`);
  }
  await sleep(2000);
}

writeFileSync(CREDITS, JSON.stringify(credits, null, 2) + '\n');
