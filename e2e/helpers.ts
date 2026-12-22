import { expect, type Page } from '@playwright/test';

/** Toutes les adresses de l'application testées (navigation par le fragment #). */
export const ROUTES = [
  '#/boussole',
  '#/candidats',
  '#/candidats/marine-le-pen',
  '#/candidats/jordan-bardella',
  '#/candidats/gabriel-attal',
  '#/candidats/david-lisnard',
  '#/comparer',
  '#/sondages',
  '#/idees',
  '#/idees/nucleaire',
  '#/idees/retraite_62',
  '#/idees/tableau',
  '#/idees/par-candidat,marine-le-pen',
  '#/chiffres/dette',
  '#/chiffres/budget',
  '#/chiffres/simulateur',
  '#/chiffres/economie',
  '#/chiffres/travail',
  '#/chiffres/securite',
  '#/chiffres/immigration',
  '#/quiz',
  '#/quiz/devine',
  '#/methode',
  '#/voter',
] as const;

/** Attend que la page (chargée à la demande) soit affichée : titre présent, plus d'indicateur de chargement, polices prêtes. */
export async function waitForPage(page: Page) {
  const title = page.locator('main#contenu h1.page-title').first();
  await expect(title).toBeVisible();
  // Écran d'erreur (ErrorBoundary) : la page n'a pas pu s'afficher.
  await expect(title).not.toHaveText('Un problème est survenu');
  await expect(page.locator('main#contenu .page-loading')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // Deux images d'animation : les effets de mise en page (graphiques mesurés, etc.) ont le temps de s'appliquer.
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
}

/** Ouvre une adresse de l'application et attend son contenu. */
export async function open(page: Page, hash: string) {
  await page.goto('/' + hash);
  await waitForPage(page);
}
