export type Route = 'boussole' | 'candidats' | 'comparer' | 'sondages' | 'quiz' | 'idees' | 'chiffres' | 'methode' | 'voter';
export type Nav = (route: Route, id?: string) => void;

/**
 * Vues de la page Idées, qui partagent son adresse avec les dossiers (#/idees/<clé du dossier>) :
 * « tableau » (qui pense quoi) et « par-candidat[,<id>] » (les idées d'un candidat).
 */
export const isIdeaView = (id?: string) => !!id && (id === 'tableau' || id === 'par-candidat' || id.startsWith('par-candidat,'));

/** Adresse d'une page (navigation par le fragment # : fonctionne sur tout hébergement statique). */
export const hrefFor = (r: Route, i?: string) => `#/${r}${i ? '/' + encodeURIComponent(i).replace(/%2C/g, ',') : ''}`;
