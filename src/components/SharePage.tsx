import { useState } from 'react';

/**
 * Partager une fiche (candidat, idée) avec un lien qui a son propre aperçu (titre, texte, image) :
 * en ligne, on partage la page de partage générée à la compilation (c/<id>/, i/<clé>/, cf. vite.config.ts).
 * Téléphone : feuille de partage du système ; ordinateur : lien copié.
 */
export function SharePage({ path, title, text }: { path: string; title: string; text?: string }) {
  const [copied, setCopied] = useState(false);
  const url = import.meta.env.PROD ? location.origin + location.pathname.replace(/[^/]*$/, '') + path : location.href;
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copiez ce lien :', url);
    }
  };
  return (
    <button className="btn share-page" onClick={share} aria-live="polite">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
      </svg>
      {copied ? 'Lien copié ✓' : 'Partager'}
    </button>
  );
}
