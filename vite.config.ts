import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' : le site fonctionne aussi bien sur GitHub Pages (sous-dossier)
// que sur Netlify / Cloudflare Pages / en local.
export default defineConfig({
  plugins: [react()],
  base: './',
});
