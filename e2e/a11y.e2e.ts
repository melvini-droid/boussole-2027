// Accessibilité (axe-core) : aucune anomalie « serious » ou « critical », en thème clair comme en thème sombre.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open } from './helpers';

const PAGES = [
  '#/boussole',
  '#/candidats',
  '#/candidats/marine-le-pen',
  '#/sondages',
  '#/idees',
  '#/idees/tableau',
  '#/idees/par-candidat,marine-le-pen',
  '#/chiffres/dette',
  '#/quiz',
  '#/methode',
  '#/voter',
];
const THEMES = ['light', 'dark'] as const;
const BLOCKING = new Set(['serious', 'critical']);

for (const theme of THEMES) {
  test.describe(`thème ${theme}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('boussole-theme', t);
        } catch {
          /* stockage indisponible */
        }
      }, theme);
    });

    for (const route of PAGES) {
      test(route, async ({ page }, testInfo) => {
        await open(page, route);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
        const blocking = results.violations.filter((v) => BLOCKING.has(v.impact ?? ''));
        const report = blocking.flatMap((v) =>
          v.nodes.map((n) => ({
            rule: v.id,
            impact: v.impact,
            target: n.target.join(' '),
            help: v.help,
            summary: n.failureSummary?.split('\n').slice(0, 2).join(' ') ?? '',
          })),
        );
        if (report.length) {
          await testInfo.attach('axe-violations.json', { body: JSON.stringify(report, null, 2), contentType: 'application/json' });
          console.log(`[axe] ${testInfo.project.name} ${theme} ${route}\n` + report.map((r) => `  ${r.impact} ${r.rule} — ${r.target} — ${r.summary}`).join('\n'));
        }
        expect(report, `anomalies d'accessibilité sérieuses ou critiques (${route}, thème ${theme})`).toEqual([]);
      });
    }
  });
}
