// Quiz : parcours complet (version courte), profil gardé sur l'appareil, et rien ne sort du navigateur.
import { expect, test, type Request } from '@playwright/test';
import { open, waitForPage } from './helpers';

const PROFILE_KEY = 'boussole2027.profile.v2';

const ANSWERS = ["Pas du tout d'accord", "Plutôt pas d'accord", 'Neutre', "Plutôt d'accord", "Tout à fait d'accord"];

type StoredProfile = { quizzes: { answers: { value: number | null }[] }[]; draft?: unknown };

test('quiz court : toutes les questions, résultats, profil gardé après rechargement, aucune donnée envoyée', async ({ page, baseURL }) => {
  const requests: Request[] = [];
  page.on('request', (r) => requests.push(r));

  await open(page, '#/quiz');
  await expect(page.locator('.privacy-note')).toBeVisible();

  // Longueur la plus courte proposée (« Court · N questions »).
  const short = page.getByRole('button', { name: /^Court\b.*questions/ });
  await expect(short).toBeVisible();
  const total = Number((await short.innerText()).match(/(\d+)\s*questions/)?.[1]);
  expect(total).toBeGreaterThan(0);
  await short.click();

  await page.getByRole('button', { name: 'Commencer le quiz' }).click();

  for (let i = 1; i <= total; i++) {
    await expect(page.locator('main#contenu')).toContainText(`Question ${i} / ${total}`);
    // Réponses variées : les cinq niveaux d'accord tour à tour.
    await page.getByRole('button', { name: new RegExp(ANSWERS[i % ANSWERS.length] + '$') }).click();
  }

  // Résultats : classement des candidats.
  await expect(page.locator('h1.page-title')).toHaveText('Votre profil');
  await expect(page.locator('main#contenu')).toContainText('Affinité avec chaque candidat');
  await expect(page.locator('main#contenu')).toContainText(/Le candidat le plus proche de vos réponses est .+ \(\d+ % d'affinité\)/);
  const rows = page.getByRole('button', { name: /^\d+\s.+\d+ %/ });
  expect(await rows.count(), 'lignes du classement').toBeGreaterThan(1);
  await expect(page.getByRole('button', { name: /Partager mon résultat/ })).toBeVisible();

  // Profil enregistré sur l'appareil.
  const readProfile = () =>
    page.evaluate((k) => {
      const raw = localStorage.getItem(k);
      return raw ? (JSON.parse(raw) as StoredProfile) : null;
    }, PROFILE_KEY);
  const saved = await readProfile();
  expect(saved, `profil dans localStorage["${PROFILE_KEY}"]`).not.toBeNull();
  expect(saved!.quizzes).toHaveLength(1);
  expect(saved!.quizzes[0].answers.length).toBe(total);
  expect(saved!.draft ?? null).toBeNull();

  // Après rechargement : le profil est toujours là et les résultats s'affichent directement.
  await page.reload();
  await waitForPage(page);
  await expect(page.locator('h1.page-title')).toHaveText('Votre profil');
  await expect(page.locator('main#contenu')).toContainText('Affinité avec chaque candidat');
  expect(await readProfile()).toEqual(saved);

  // Confidentialité : aucune requête hors du site, sauf la mesure d'audience GoatCounter (adresse de la page seulement).
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  for (const r of requests) {
    const url = new URL(r.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') continue;
    if (url.origin === origin) continue;
    if (/(^|\.)goatcounter\.com$/.test(url.hostname)) {
      const keys = [...url.searchParams.keys()].sort();
      expect(keys, `paramètres envoyés à GoatCounter : ${url}`).toEqual(expect.arrayContaining(['p']));
      for (const k of keys) expect(['p', 'r', 'rnd'], `paramètre inattendu « ${k} » dans ${url}`).toContain(k);
      expect(url.searchParams.get('p'), `chemin compté : ${url}`).toMatch(/^\/[a-z]+(\/[a-z0-9_,-]+)?$/i);
      continue;
    }
    external.push(`${r.method()} ${r.url()}`);
  }
  expect(external, 'requêtes vers un autre site').toEqual([]);

  // Aucune requête (même vers le site) ne transporte les réponses : pas de POST, pas de corps de requête.
  const withBody = requests.filter((r) => r.method() !== 'GET' || r.postData()).map((r) => `${r.method()} ${r.url()}`);
  expect(withBody, 'requêtes avec envoi de données').toEqual([]);
});
