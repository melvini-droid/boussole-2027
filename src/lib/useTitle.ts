import { useEffect } from 'react';

/** Titre de l'onglet du navigateur (historique, favoris, partage) : « Page · Boussole 2027 ». */
export function useTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · Boussole 2027` : 'Boussole 2027';
  }, [title]);
}
