export type Route = 'boussole' | 'candidats' | 'comparer' | 'sondages' | 'quiz' | 'idees' | 'chiffres' | 'methode';
export type Nav = (route: Route, id?: string) => void;

/** Adresse d'une page (navigation par le fragment # : fonctionne sur tout hébergement statique). */
export const hrefFor = (r: Route, i?: string) => `#/${r}${i ? '/' + encodeURIComponent(i).replace(/%2C/g, ',') : ''}`;
