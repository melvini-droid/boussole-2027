import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const git = (cmd: string) => {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
};

// base './' : le site fonctionne aussi bien sur GitHub Pages (sous-dossier)
// que sur Netlify / Cloudflare Pages / en local.
export default defineConfig({
  plugins: [react()],
  base: './',
  // Numéro de version affiché en pied de page : version du package + commit + date de compilation.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(git('git rev-parse --short HEAD')),
    __APP_BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
});
