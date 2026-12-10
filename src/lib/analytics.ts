/**
 * Mesure d'audience anonyme avec GoatCounter (https://www.goatcounter.com) :
 * pas de cookie, pas de script tiers chargé, seule l'adresse de la page vue est transmise.
 * Les réponses au quiz, le profil et tout ce qui est gardé sur l'appareil ne sont jamais envoyés.
 *
 * Le compte GoatCounter se règle dans package.json → "goatcounter" (ou la variable GOATCOUNTER_CODE à la compilation).
 * Sans identifiant, rien n'est compté.
 */
const CODE = __GOATCOUNTER__;
const OPT_OUT_KEY = 'boussole-no-stats';

/** Mesure d'audience prévue dans cette version du site. */
export const ANALYTICS_ON = /^[a-z0-9-]+$/i.test(CODE);

export function isOptedOut(): boolean {
  try {
    return localStorage.getItem(OPT_OUT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setOptedOut(out: boolean) {
  try {
    if (out) localStorage.setItem(OPT_OUT_KEY, '1');
    else localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    /* navigation privée : rien n'est compté de toute façon au-delà de la session */
  }
}

/** Le navigateur demande à ne pas être suivi (Do Not Track, Global Privacy Control) : on respecte. */
function browserRefuses(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; doNotTrack?: string | null };
  return n.globalPrivacyControl === true || n.doNotTrack === '1' || n.webdriver === true;
}

function isLocal(): boolean {
  return location.protocol === 'file:' || /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(location.hostname);
}

export type CountStatus = 'off' | 'local' | 'browser' | 'optout' | 'on';

/** Les visites de cet appareil sont-elles comptées, et sinon pourquoi (affiché dans « Méthode & sources »). */
export function countStatus(): CountStatus {
  if (!ANALYTICS_ON) return 'off';
  if (isLocal()) return 'local';
  if (isOptedOut()) return 'optout';
  if (browserRefuses()) return 'browser';
  return 'on';
}

let first = true;
// Les images en cours d'envoi sont gardées jusqu'à leur chargement, pour que le navigateur n'abandonne pas la requête.
const pending = new Set<HTMLImageElement>();

/** Compte une page vue. `path` est l'adresse de la rubrique (« /quiz », « /candidats/… »), sans aucune donnée de l'utilisateur. */
export function countPageView(path: string) {
  const isFirst = first;
  first = false;
  if (countStatus() !== 'on') return;
  const params = new URLSearchParams({ p: path, rnd: Math.random().toString(36).slice(2) });
  // Site d'où vient le visiteur (son domaine seulement), à la première page (lien partagé sur WhatsApp, X…).
  if (isFirst && document.referrer) {
    try {
      const from = new URL(document.referrer).origin;
      if (from !== location.origin) params.set('r', from);
    } catch {
      /* adresse illisible : ignorée */
    }
  }
  const img = new Image();
  pending.add(img);
  img.onload = img.onerror = () => pending.delete(img);
  img.referrerPolicy = 'strict-origin';
  img.src = `https://${CODE}.goatcounter.com/count?${params}`;
}
