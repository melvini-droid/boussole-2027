// Navigation : barre d'onglets du bas (téléphone), onglets du haut (ordinateur), bouton retour, mémoire du défilement.
import { expect, test } from '@playwright/test';
import { open, waitForPage } from './helpers';

const TABS = [
  { label: 'Boussole', hash: '#/boussole' },
  { label: 'Candidats', hash: '#/candidats' },
  { label: 'Sondages', hash: '#/sondages' },
  { label: 'Idées', hash: '#/idees' },
  { label: 'Chiffres', hash: '#/chiffres' },
  { label: 'Quiz', hash: '#/quiz' },
];

test.describe('téléphone', () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!isMobile, 'barre du bas : téléphone uniquement');
  });

  test('la barre du bas a 6 onglets dans le bon ordre, Quiz en dernier ; les onglets du haut sont masqués', async ({ page }) => {
    await open(page, '#/boussole');
    const links = page.locator('nav.bottom-nav a');
    await expect(links).toHaveCount(6);
    await expect(links).toHaveText(TABS.map((t) => t.label));
    await expect(links.last()).toHaveText('Quiz');
    await expect(page.locator('nav.bottom-nav')).toBeVisible();
    await expect(page.locator('nav.tabs')).toBeHidden();
  });

  test('chaque onglet du bas ouvre sa rubrique et devient actif', async ({ page }) => {
    await open(page, '#/methode');
    const links = page.locator('nav.bottom-nav a');
    for (const [i, t] of TABS.entries()) {
      await links.nth(i).click();
      await expect(page).toHaveURL(new RegExp(t.hash + '$'));
      await waitForPage(page);
      await expect(links.nth(i)).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('nav.bottom-nav a[aria-current="page"]')).toHaveCount(1);
    }
  });

  test("toucher l'onglet actif depuis une fiche ramène à la liste", async ({ page }) => {
    await open(page, '#/candidats/marine-le-pen');
    const tab = page.locator('nav.bottom-nav a', { hasText: 'Candidats' });
    await expect(tab).toHaveAttribute('aria-current', 'page');
    await tab.click();
    await expect(page).toHaveURL(/#\/candidats$/);
    await waitForPage(page);
    await expect(page.locator('h1.page-title')).toHaveText('Les candidats déclarés');
  });

  test("le bouton retour de l'en-tête d'une fiche candidat mène à la liste", async ({ page }) => {
    await open(page, '#/candidats/marine-le-pen');
    const back = page.locator('.header .header-back');
    await expect(back).toBeVisible();
    await expect(back).toHaveText(/Candidats/);
    await back.click();
    await expect(page).toHaveURL(/#\/candidats$/);
    await waitForPage(page);
    await expect(page.locator('h1.page-title')).toHaveText('Les candidats déclarés');
    await expect(page.locator('.header .header-back')).toHaveCount(0);
  });
});

test.describe('ordinateur', () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!!isMobile, 'onglets du haut : ordinateur uniquement');
  });

  test('les onglets du haut ouvrent leur rubrique et deviennent actifs ; la barre du bas est masquée', async ({ page }) => {
    await open(page, '#/methode');
    await expect(page.locator('nav.bottom-nav')).toBeHidden();
    const tabs = page.locator('nav.tabs a.tab');
    await expect(tabs).toHaveCount(6);
    await expect(tabs.last()).toContainText('Quiz');
    for (const [i, t] of TABS.entries()) {
      await tabs.nth(i).click();
      await expect(page).toHaveURL(new RegExp(t.hash + '$'));
      await waitForPage(page);
      await expect(tabs.nth(i)).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('nav.tabs a[aria-current="page"]')).toHaveCount(1);
    }
  });
});

test('le retour arrière retrouve la position de défilement de la liste', async ({ page }) => {
  await open(page, '#/candidats');
  const target = 1200;
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  expect(max, 'la liste des candidats doit être assez longue pour défiler').toBeGreaterThanOrEqual(target);

  await page.evaluate((y) => window.scrollTo(0, y), target);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(target);
  // Laisse passer l'événement de défilement (position mémorisée par l'application).
  await page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 100))));
  expect(await page.evaluate(() => window.scrollY), 'position avant de quitter la liste').toBe(target);

  await page.evaluate(() => {
    window.location.hash = '/candidats/marine-le-pen';
  });
  await waitForPage(page);
  await expect(page.locator('h1.page-title')).not.toHaveText('Les candidats déclarés');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(100);

  await page.goBack();
  await expect(page).toHaveURL(/#\/candidats$/);
  await waitForPage(page);
  await expect
    .poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - target), { message: 'écart avec la position quittée (px)' })
    .toBeLessThanOrEqual(60);
  // La position reste stable (pas de décalage après coup).
  await page.waitForTimeout(500);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - target), 'écart après stabilisation (px)').toBeLessThanOrEqual(60);
});
