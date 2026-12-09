/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const polls = JSON.parse(readFileSync(new URL('./src/data/polls.json', import.meta.url), 'utf8'));
const candidates = JSON.parse(readFileSync(new URL('./src/data/candidates.json', import.meta.url), 'utf8'));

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
        .filter((f) => f !== 'sw.js' && !f.endsWith('.map') && f !== 'icons/maskable-512.png' && !/-(cyrillic|greek|vietnamese)/.test(f))
        .sort();
      const hash = createHash('sha256');
      for (const f of precache) hash.update(f).update(readFileSync(join(outDir, f)));
      const version = hash.digest('hex').slice(0, 10);
      const swPath = join(outDir, 'sw.js');
      const sw = readFileSync(swPath, 'utf8')
        .replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`)
        .replace(/const PRECACHE = \[[^\]]*\];/, `const PRECACHE = ${JSON.stringify(precache.map((f) => './' + f))};`);
      writeFileSync(swPath, sw);
    },
  };
}

// base './' : le site fonctionne aussi bien sur GitHub Pages (sous-dossier)
// que sur Netlify / Cloudflare Pages / en local.
export default defineConfig({
  plugins: [slimPolls(), react(), serviceWorkerManifest()],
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
  },
  test: {
    environment: 'node',
  },
});
