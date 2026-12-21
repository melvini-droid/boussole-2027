import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'boussole-theme';
const THEME_COLORS: Record<Theme, string> = { light: '#f6f2ea', dark: '#15120e' };

function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function storedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', THEME_COLORS[theme]));
}

/** Thème clair / sombre : suit le système tant que l'utilisateur n'a rien choisi, puis mémorise son choix. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => storedTheme() ?? systemTheme());

  useEffect(() => apply(theme), [theme]);

  // Impression : toujours en clair (encre sur papier blanc), puis retour au thème choisi.
  useEffect(() => {
    const before = () => (document.documentElement.dataset.theme = 'light');
    const after = () => (document.documentElement.dataset.theme = theme);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, [theme]);

  // Sans choix mémorisé, on suit les changements du réglage système.
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const on = () => {
      if (!storedTheme()) setTheme(systemTheme());
    };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* navigation privée : le choix vaut pour la session */
    }
    setTheme(next);
  };

  return { theme, toggle };
}
