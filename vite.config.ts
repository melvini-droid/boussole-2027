/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ISSUES } from './src/data/issues';
import { campaignDates, procurationReminders, toIcs, voteDates } from './src/lib/voteDates';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const polls = JSON.parse(readFileSync(new URL('./src/data/polls.json', import.meta.url), 'utf8'));
const candidates = JSON.parse(readFileSync(new URL('./src/data/candidates.json', import.meta.url), 'utf8'));

// Adresse publique du site (aperçu des liens partagés) : package.json → homepage, ou variable SITE_URL.
const SITE_URL = (process.env.SITE_URL || pkg.homepage || '').replace(/\/?$/, '/');
// Identifiant du compte GoatCounter (mesure d'audience anonyme) : package.json → goatcounter, ou variable GOATCOUNTER_CODE.
const GOATCOUNTER = (process.env.GOATCOUNTER_CODE ?? pkg.goatcounter ?? '').trim();

const git = (cmd: string) => {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
};

/**
 * Allège polls.json dans le bundle : seuls les champs affichés sont gardés
 * (le fichier source conserve tout : scénario, lien, échantillon…).
 */
function slimPolls(): Plugin {
  const keep = (o: Record<string, unknown>, keys: string[]) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));
  return {
    name: 'boussole-slim-polls',
    enforce: 'pre',
    transform(code, id) {
      if (!id.replace(/\\/g, '/').endsWith('/src/data/polls.json')) return null;
      const p = JSON.parse(code);
      const slim = {
        source: p.source,
        updatedAt: p.updatedAt,
        firstRound: p.firstRound.map((x: Record<string, unknown>) => keep(x, ['institute', 'fieldEnd', 'results'])),
        secondRound: p.secondRound.map((x: Record<string, unknown>) => keep(x, ['institute', 'fieldEnd', 'matchup', 'results'])),
      };
      return { code: JSON.stringify(slim), map: null };
    },
  };
}

/**
 * Modules de données générés à la compilation, pour ne charger que ce qui est affiché :
 * - virtual:issue-summary : pour chaque idée, l'outil, la difficulté et les verdicts corrigés
 *   (le tableau des idées n'a besoin que de ça ; le dossier complet est chargé à l'ouverture) ;
 * - virtual:news : date d'actualisation et, par candidat, de quoi charger ses actualités ;
 * - virtual:news/<id> : les 10 articles affichés sur la fiche d'un candidat.
 */
const NEWS_PER_CANDIDATE = 10;
function dataModules(): Plugin {
  const dataDir = fileURLToPath(new URL('./src/data/', import.meta.url));
  const newsFile = join(dataDir, 'news.json');
  const detailsDir = join(dataDir, 'issue-details');
  const readNews = () => JSON.parse(readFileSync(newsFile, 'utf8')) as { updatedAt: string; items: Record<string, unknown[]> };
  return {
    name: 'boussole-data-modules',
    resolveId(id) {
      return id === 'virtual:issue-summary' || id === 'virtual:news' || id.startsWith('virtual:news/') ? '\0' + id : null;
    },
    load(id) {
      if (id === '\0virtual:issue-summary') {
        const out: Record<string, unknown> = {};
        for (const f of readdirSync(detailsDir).filter((f) => f.endsWith('.json'))) {
          this.addWatchFile(join(detailsDir, f));
          const d = JSON.parse(readFileSync(join(detailsDir, f), 'utf8'));
          out[d.key] = {
            vehicle: d.implementation?.vehicle,
            difficulty: d.implementation?.difficulty,
            outcomes: (d.precedents ?? []).map((p: { outcome?: string }) => p.outcome ?? null),
          };
        }
        return `export default ${JSON.stringify(out)};`;
      }
      if (id === '\0virtual:news') {
        this.addWatchFile(newsFile);
        const n = readNews();
        const loaders = Object.keys(n.items)
          .map((k) => `${JSON.stringify(k)}: () => import(${JSON.stringify('virtual:news/' + k)}).then((m) => m.default)`)
          .join(',\n');
        return `export const updatedAt = ${JSON.stringify(n.updatedAt)};\nexport const loaders = {\n${loaders}\n};`;
      }
      if (id.startsWith('\0virtual:news/')) {
        this.addWatchFile(newsFile);
        const items = readNews().items[id.slice('\0virtual:news/'.length)] ?? [];
        return `export default ${JSON.stringify(items.slice(0, NEWS_PER_CANDIDATE))};`;
      }
      return null;
    },
  };
}

/** Remplace %SITE_URL% dans index.html (les balises Open Graph exigent une adresse absolue). */
function siteUrl(): Plugin {
  return {
    name: 'boussole-site-url',
    transformIndexHtml: (html) => html.replace(/%SITE_URL%/g, SITE_URL),
  };
}

/**
 * Pages de partage : une petite page HTML par candidat (c/<id>/) et par idée (i/<clé>/), avec son propre titre,
 * son texte et son image pour l'aperçu des liens (WhatsApp, X, LinkedIn…), qui renvoie aussitôt vers l'application.
 * Les adresses en « #/… » ne permettent pas d'aperçu propre à chaque page : les robots ne lisent pas ce qui suit le #.
 */
function sharePages(): Plugin {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cut = (s: string, n = 200) => (s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : s);
  const page = (o: { title: string; desc: string; image: string; large: boolean; path: string; target: string; feed?: boolean }) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${SITE_URL}${o.path}">
${o.feed ? `<link rel="alternate" type="application/rss+xml" href="${SITE_URL}${o.path}feed.xml">\n` : ''}<meta property="og:type" content="article">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="Boussole 2027">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${SITE_URL}${o.path}">
<meta property="og:image" content="${o.image}">
<meta name="twitter:card" content="${o.large ? 'summary_large_image' : 'summary'}">
<meta http-equiv="refresh" content="0; url=../../${o.target}">
<script>location.replace('../../${o.target}');</script>
<style>body{font-family:Georgia,serif;background:#f6f2ea;color:#16130f;padding:40px 20px;text-align:center}a{color:#b2321e}</style>
</head>
<body>
<h1>${esc(o.title)}</h1>
<p>${esc(o.desc)}</p>
<p><a href="../../${o.target}">Ouvrir dans Boussole 2027</a></p>
</body>
</html>
`;
  return {
    name: 'boussole-share-pages',
    apply: 'build',
    generateBundle() {
      if (!SITE_URL || SITE_URL === '/') return;
      const photos = JSON.parse(readFileSync(new URL('./src/data/photos.json', import.meta.url), 'utf8')) as Record<string, { file: string }>;
      for (const c of candidates.candidates as { id: string; name: string; party: string; summary?: string; status: string }[]) {
        if (c.status !== 'déclaré') continue;
        this.emitFile({
          type: 'asset',
          fileName: `c/${c.id}/index.html`,
          source: page({
            title: `${c.name} (${c.party}) · Boussole 2027`,
            desc: cut(`${c.summary ?? ''} Positions sur 22 sujets, mesures, sondages.`.trim()),
            image: photos[c.id] ? SITE_URL + photos[c.id].file : SITE_URL + 'og-image.png',
            large: !photos[c.id],
            path: `c/${c.id}/`,
            target: `#/candidats/${c.id}`,
            feed: true,
          }),
        });
      }
      for (const i of ISSUES) {
        this.emitFile({
          type: 'asset',
          fileName: `i/${i.key}/index.html`,
          source: page({
            title: `${i.title} · Boussole 2027`,
            desc: cut(`${i.summary} Qui est pour, qui est contre, coût et bilan des précédents.`),
            image: SITE_URL + 'og-image.png',
            large: true,
            path: `i/${i.key}/`,
            target: `#/idees/${i.key}`,
          }),
        });
      }
    },
  };
}

/**
 * Flux RSS (feed.xml) : changements de position des candidats (history.json) et derniers sondages publiés.
 * Permet de suivre la campagne dans un lecteur de flux, sans compte ni serveur.
 */
function rssFeed(): Plugin {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rfc822 = (iso: string) => new Date(iso.slice(0, 10) + 'T07:00:00Z').toUTCString();
  return {
    name: 'boussole-rss',
    apply: 'build',
    generateBundle() {
      if (!SITE_URL || SITE_URL === '/') return;
      const history = JSON.parse(readFileSync(new URL('./src/data/history.json', import.meta.url), 'utf8')) as {
        changes: { date: string; id: string; kind: string; key?: string; from: number; to: number; note?: string }[];
      };
      const names: Record<string, string> = Object.fromEntries(candidates.candidates.map((c: { id: string; name: string }) => [c.id, c.name]));
      const titles: Record<string, string> = Object.fromEntries(ISSUES.map((i) => [i.key, i.title]));
      const stance = (v: number) => (v >= 1.5 ? 'fortement pour' : v >= 0.5 ? 'plutôt pour' : v > -0.5 ? 'partagé' : v > -1.5 ? 'plutôt contre' : 'fortement contre');
      type Item = { date: string; title: string; text: string; link: string; guid: string; who?: string };
      const items: Item[] = [];
      for (const ch of history.changes.slice(0, 200)) {
        const who = names[ch.id] ?? ch.id;
        const title =
          ch.kind === 'issue'
            ? `${who} : ${titles[ch.key ?? ''] ?? ch.key}, ${stance(ch.from)} → ${stance(ch.to)}`
            : `${who} se déplace vers ${ch.to > ch.from ? (ch.kind === 'eco' ? 'plus libéral' : 'plus conservateur') : ch.kind === 'eco' ? 'plus interventionniste' : 'plus progressiste'} (${ch.kind === 'eco' ? 'économie' : 'société'})`;
        items.push({ date: ch.date, title, text: ch.note ?? title, link: `${SITE_URL}c/${ch.id}/`, guid: `${ch.date}-${ch.id}-${ch.kind}-${ch.key ?? ''}`, who: ch.id });
      }
      const seen = new Set<string>();
      const recentPolls = ([...polls.firstRound] as { institute: string; fieldEnd: string; results: Record<string, number> }[])
        .sort((a, b) => b.fieldEnd.localeCompare(a.fieldEnd))
        .filter((p) => !seen.has(p.institute + p.fieldEnd) && seen.add(p.institute + p.fieldEnd))
        .slice(0, 20);
      const fr = (v: number) => `${String(v).replace('.', ',')} %`;
      const pollItems = recentPolls.map((p) => {
        const top = Object.entries(p.results)
          .filter(([, v]) => typeof v === 'number')
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([n, v]) => `${n} ${fr(v)}`)
          .join(', ');
        return { p, item: { date: p.fieldEnd, title: `Sondage ${p.institute.split(' pour ')[0]} : ${top}`, text: `${p.institute}, terrain achevé le ${p.fieldEnd}. ${top}.`, link: `${SITE_URL}#/sondages`, guid: `poll-${p.institute}-${p.fieldEnd}` } };
      });
      const xmlFor = (title: string, description: string, self: string, link: string, list: Item[]) => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(title)}</title>
<link>${esc(link)}</link>
<atom:link href="${esc(self)}" rel="self" type="application/rss+xml"/>
<description>${esc(description)}</description>
<language>fr-fr</language>
${[...list]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 50)
  .map(
    (it) => `<item>
<title>${esc(it.title)}</title>
<link>${esc(it.link)}</link>
<guid isPermaLink="false">${esc(it.guid)}</guid>
<pubDate>${rfc822(it.date)}</pubDate>
<description>${esc(it.text)}</description>
</item>`,
  )
  .join('\n')}
</channel>
</rss>
`;
      this.emitFile({
        type: 'asset',
        fileName: 'feed.xml',
        source: xmlFor(
          'Boussole 2027 : ce qui bouge dans la campagne',
          'Changements de position des candidats à la présidentielle 2027 et derniers sondages publiés.',
          `${SITE_URL}feed.xml`,
          SITE_URL,
          [...items.slice(0, 40), ...pollItems.map((x) => x.item)],
        ),
      });
      // Un flux par candidat (c/<id>/feed.xml) : ses changements de position et son score dans chaque nouveau sondage.
      for (const c of candidates.candidates as { id: string; name: string; status: string }[]) {
        if (c.status !== 'déclaré') continue;
        const own = items.filter((it) => it.who === c.id);
        for (const { p } of pollItems) {
          const key = Object.keys(p.results).find((n) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().endsWith(c.name.split(' ').slice(-1)[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()));
          if (!key || typeof p.results[key] !== 'number') continue;
          own.push({
            date: p.fieldEnd,
            title: `${c.name} : ${fr(p.results[key])} (sondage ${p.institute.split(' pour ')[0]})`,
            text: `${p.institute}, terrain achevé le ${p.fieldEnd} : ${c.name} à ${fr(p.results[key])}.`,
            link: `${SITE_URL}c/${c.id}/`,
            guid: `poll-${c.id}-${p.institute}-${p.fieldEnd}`,
          });
        }
        this.emitFile({
          type: 'asset',
          fileName: `c/${c.id}/feed.xml`,
          source: xmlFor(
            `${c.name} · Boussole 2027`,
            `Changements de position de ${c.name} et ses scores dans les derniers sondages.`,
            `${SITE_URL}c/${c.id}/feed.xml`,
            `${SITE_URL}c/${c.id}/`,
            own,
          ),
        });
      }
    },
  };
}

/** Plan du site (sitemap.xml) : l'accueil et les pages de partage des candidats et des idées. */
function sitemap(): Plugin {
  return {
    name: 'boussole-sitemap',
    apply: 'build',
    generateBundle() {
      if (!SITE_URL || SITE_URL === '/') return;
      const today = new Date().toISOString().slice(0, 10);
      const paths = [
        '',
        ...(candidates.candidates as { id: string; status: string }[]).filter((c) => c.status === 'déclaré').map((c) => `c/${c.id}/`),
        ...ISSUES.map((i) => `i/${i.key}/`),
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `<url><loc>${SITE_URL}${p}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq></url>`).join('\n')}
</urlset>
`;
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: xml });
      // Agenda par abonnement (agenda.ics) : dates pour voter, rappels de procuration, échéances de campagne.
      const ctx = candidates.context ?? {};
      if (ctx.firstRound) {
        const all = [...voteDates(ctx.firstRound, ctx.secondRound), ...procurationReminders(ctx.firstRound, ctx.secondRound), ...campaignDates(ctx.upcoming)];
        const seen = new Set<string>();
        const unique = all.filter((d) => !seen.has(d.date + d.title) && seen.add(d.date + d.title)).sort((a, b) => a.date.localeCompare(b.date));
        this.emitFile({ type: 'asset', fileName: 'agenda.ics', source: toIcs(unique, 'Présidentielle 2027 · Boussole 2027') });
      }
      // Pas de robots.txt : sur GitHub Pages le site est dans un sous-dossier, où les robots ne le lisent pas.
      // Le plan du site se déclare dans Google Search Console (et via le lien ci-dessous dans index.html).
    },
  };
}

/**
 * Service worker : après la compilation, inscrit dans dist/sw.js une version unique
 * (empreinte des fichiers) et la liste des fichiers à mettre en cache pour le hors-ligne.
 */
function serviceWorkerManifest(): Plugin {
  let outDir = 'dist';
  return {
    name: 'boussole-sw-manifest',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const f of readdirSync(dir)) {
          const p = join(dir, f);
          if (statSync(p).isDirectory()) walk(p);
          else files.push(relative(outDir, p).replace(/\\/g, '/'));
        }
      };
      walk(outDir);
      // Polices : seuls les jeux latins servent au français (les autres alphabets ne sont jamais téléchargés).
      const precache = files
        // Les portraits JPEG ne servent que de secours aux miniatures WebP : inutile de les télécharger d'avance.
        .filter((f) => f !== 'sw.js' && !f.endsWith('.map') && f !== 'icons/maskable-512.png' && f !== 'og-image.png' && !/-(cyrillic|greek|vietnamese)/.test(f))
        .filter((f) => !(f.startsWith('candidats/') && f.endsWith('.jpg') && files.includes(f.replace(/\.jpg$/, '.webp'))))
        // Pages de partage : simples renvois vers l'application, inutiles hors ligne.
        .filter((f) => !/^(c|i)\//.test(f) && !/(^|\/)(feed\.xml|sitemap\.xml|robots\.txt|version\.json|agenda\.ics)$/.test(f))
        // Italique : peu de texte l'utilise ; téléchargée à la première lecture (puis gardée), pas d'avance.
        .filter((f) => !/newsreader-latin-wght-italic/.test(f))
        .sort();
      // Empreinte de chaque fichier : le service worker ne retélécharge que ceux qui ont changé.
      const hash = createHash('sha256');
      const entries = precache.map((f) => {
        const body = readFileSync(join(outDir, f));
        hash.update(f).update(body);
        return ['./' + f, createHash('sha256').update(body).digest('hex').slice(0, 10)];
      });
      const version = hash.digest('hex').slice(0, 10);
      const swPath = join(outDir, 'sw.js');
      const sw = readFileSync(swPath, 'utf8')
        .replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`)
        .replace(/const PRECACHE = \[[^\]]*\];/, `const PRECACHE = ${JSON.stringify(entries)};`);
      // Version du code : la page la compare à la sienne pour ne signaler que les vraies mises à jour de l'application
      // (une simple actualisation des données n'affiche pas de bandeau).
      writeFileSync(join(outDir, 'version.json'), JSON.stringify({ app: pkg.version }));
      writeFileSync(swPath, sw);
    },
  };
}

/**
 * Préchargement de la page d'accueil (Boussole) et de ses données : sans cela, le navigateur attend d'avoir exécuté
 * le script principal pour découvrir qu'il lui faut ces fichiers (un aller-retour réseau de plus, sensible sur mobile).
 */
function preloadHome(): Plugin {
  return {
    name: 'boussole-preload-home',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle;
        if (!bundle) return html;
        const chunks = Object.values(bundle).filter((c) => c.type === 'chunk');
        const home = chunks.find((c) => c.type === 'chunk' && c.facadeModuleId?.replace(/\\/g, '/').endsWith('/src/pages/CompassPage.tsx'));
        if (!home || home.type !== 'chunk') return html;
        const files = new Set<string>();
        const visit = (name: string) => {
          if (files.has(name)) return;
          files.add(name);
          const c = bundle[name];
          if (c?.type === 'chunk') c.imports.forEach(visit);
        };
        visit(home.fileName);
        const tags = [...files]
          .filter((f) => !html.includes(f))
          .map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: './' + f }, injectTo: 'head' as const }));
        return { html, tags };
      },
    },
  };
}

// base './' : le site fonctionne aussi bien sur GitHub Pages (sous-dossier)
// que sur Netlify / Cloudflare Pages / en local.
export default defineConfig({
  plugins: [slimPolls(), dataModules(), react(), siteUrl(), preloadHome(), sharePages(), rssFeed(), sitemap(), serviceWorkerManifest()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        // Noms lisibles pour les fichiers de données partagés entre plusieurs onglets.
        manualChunks(id) {
          const f = id.replace(/\\/g, '/');
          if (f.endsWith('/src/data/candidates.json') || f.endsWith('/src/data/photos.json')) return 'donnees-candidats';
          if (f.endsWith('/src/data/issues.ts') || f.endsWith('/src/data/quizBank.ts')) return 'donnees-sujets';
          if (f.includes('/node_modules/react') || f.includes('/node_modules/scheduler')) return 'react';
        },
      },
    },
  },
  // Constantes de l'en-tête et du pied de page : connues à la compilation, pour ne pas
  // charger les gros fichiers de données avant l'affichage de la page.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(git('git rev-parse --short HEAD')),
    __APP_BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
    __POLLS_SOURCE__: JSON.stringify(polls.source ?? ''),
    __POLLS_UPDATED_AT__: JSON.stringify(polls.updatedAt ?? ''),
    __FIRST_ROUND__: JSON.stringify(candidates.context?.firstRound ?? '2027-04-18'),
    __SECOND_ROUND__: JSON.stringify(candidates.context?.secondRound ?? ''),
    __GOATCOUNTER__: JSON.stringify(GOATCOUNTER),
  },
  test: {
    environment: 'node',
  },
});
