// Récupère les derniers articles de presse mentionnant chaque candidat.
// Source : flux RSS publics de Google Actualités (gratuit, sans clé).
// Écrit src/data/news.json  →  { updatedAt, items: { [candidateId]: NewsItem[] } }
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CANDS = path.join(ROOT, 'src/data/candidates.json');
const OUT = path.join(ROOT, 'src/data/news.json');
const MAX_PER_CANDIDATE = 15;
const DAYS = 21;

const decode = (s) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .trim();

const tag = (xml, t) => {
  const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`));
  return m ? decode(m[1]) : '';
};

async function fetchNews(name) {
  const q = encodeURIComponent(`"${name}" when:${DAYS}d`);
  const url = `https://news.google.com/rss/search?q=${q}&hl=fr&gl=FR&ceid=FR:fr`;
  const res = await fetch(url, { headers: { 'User-Agent': 'boussole2027-bot/1.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const it = m[1];
    const source = tag(it, 'source');
    let title = tag(it, 'title');
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    const d = new Date(tag(it, 'pubDate'));
    return { date: isNaN(d) ? '' : d.toISOString().slice(0, 10), title, url: tag(it, 'link'), source };
  });
  // dédoublonnage par titre, tri du plus récent au plus ancien
  const seen = new Set();
  return items
    .filter((i) => i.title && !seen.has(i.title.toLowerCase()) && seen.add(i.title.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_PER_CANDIDATE);
}

const { candidates } = JSON.parse(await readFile(CANDS, 'utf8'));
let previous = { items: {} };
try {
  previous = JSON.parse(await readFile(OUT, 'utf8'));
} catch {
  /* premier lancement : pas d'actualités précédentes */
}

const items = {};
for (const c of candidates) {
  try {
    items[c.id] = await fetchNews(c.name);
    console.log(`✔ ${c.name}: ${items[c.id].length} articles`);
  } catch (e) {
    console.warn(`✘ ${c.name}: ${e.message} (on garde les anciens articles)`);
    items[c.id] = previous.items?.[c.id] ?? [];
  }
  await new Promise((r) => setTimeout(r, 800)); // politesse envers le serveur
}

await writeFile(OUT, JSON.stringify({ updatedAt: new Date().toISOString().slice(0, 10), items }, null, 1));
console.log('news.json écrit.');
