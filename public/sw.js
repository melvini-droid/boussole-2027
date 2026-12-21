// Service worker de Boussole 2027 : application utilisable hors ligne et installable.
// - VERSION et PRECACHE sont remplis à la compilation (vite.config.ts) : chaque publication a sa
//   propre version, ce qui vide les anciens caches et prévient les utilisateurs qu'une mise à jour existe ;
// - PRECACHE associe chaque fichier à l'empreinte de son contenu : à l'installation d'une nouvelle version,
//   seuls les fichiers qui ont changé sont téléchargés, les autres sont recopiés depuis l'ancien cache
//   (le site est republié plusieurs fois par jour avec les données actualisées : sans cela, chaque visiteur
//   retéléchargerait tout, polices et photos comprises) ;
// - pages : réseau d'abord (données actualisées chaque jour), copie en cache si hors ligne ;
// - fichiers compilés (assets/*, noms uniques) : cache d'abord ;
// - autres ressources (photos, icônes) : cache puis actualisation en arrière-plan.
const VERSION = 'dev';
/** @type {[string, string][]} [adresse, empreinte du contenu] */
const PRECACHE = [];
const CACHE = 'boussole-' + VERSION;
const CORE = ['./', './index.html', './manifest.webmanifest'];
// Entrée spéciale du cache : les empreintes des fichiers qu'il contient, pour la version suivante.
const REVS = './__precache-revs';

/** Le cache de la version précédente le plus récent, et les empreintes de ses fichiers. */
async function previousCache() {
  const keys = (await caches.keys()).filter((k) => k.startsWith('boussole-') && k !== CACHE);
  for (const k of keys.reverse()) {
    const c = await caches.open(k);
    const r = await c.match(REVS);
    if (r) {
      try {
        return { cache: c, revs: await r.json() };
      } catch {
        /* entrée illisible : on essaie le suivant */
      }
    }
  }
  return null;
}

async function install() {
  const cache = await caches.open(CACHE);
  const prev = await previousCache();
  const revs = {};
  const toFetch = [...CORE];
  for (const [url, rev] of PRECACHE) {
    revs[url] = rev;
    const old = prev && prev.revs[url] === rev ? await prev.cache.match(url) : undefined;
    if (old) await cache.put(url, old);
    else toFetch.push(url);
  }
  await cache.addAll(Array.from(new Set(toFetch)));
  await cache.put(REVS, new Response(JSON.stringify(revs), { headers: { 'Content-Type': 'application/json' } }));
}

self.addEventListener('install', (event) => {
  event.waitUntil(install().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('boussole-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put('./index.html', res.clone());
    return res;
  } catch {
    return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  const net = fetch(request)
    .then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit || Response.error());
  if (hit) {
    event.waitUntil(net.catch(() => undefined));
    return hit;
  }
  return net;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') return event.respondWith(networkFirst(request));
  if (url.pathname.includes('/assets/')) return event.respondWith(cacheFirst(request));
  // Version du code publiée (version.json) : toujours le réseau, jamais une copie.
  if (url.pathname.endsWith('/version.json')) return;
  return event.respondWith(staleWhileRevalidate(event, request));
});
