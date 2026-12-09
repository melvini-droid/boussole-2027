import { useEffect, useState } from 'react';
import { loaders, updatedAt } from 'virtual:news';
import type { NewsItem } from '../types';

/** Date de la dernière récupération des actualités (Google Actualités, cf. scripts/update-news.mjs). */
export const NEWS_UPDATED_AT = updatedAt;

/** Actualités d'un candidat, chargées seulement quand sa fiche s'ouvre. `undefined` pendant le chargement. */
export function useNews(id: string): NewsItem[] | undefined {
  const [state, setState] = useState<{ id: string; items: NewsItem[] } | null>(null);
  useEffect(() => {
    let alive = true;
    const load = loaders[id];
    if (!load) setState({ id, items: [] });
    else
      load()
        .then((items) => alive && setState({ id, items }))
        .catch(() => alive && setState({ id, items: [] }));
    return () => {
      alive = false;
    };
  }, [id]);
  return state?.id === id ? state.items : undefined;
}
