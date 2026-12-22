// Aucune page ne doit déborder horizontalement sur téléphone (375 px de large).
import { expect, test } from '@playwright/test';
import { open, ROUTES } from './helpers';

test.describe('pas de débordement horizontal', () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!isMobile, 'vérifié sur téléphone uniquement');
  });

  for (const route of ROUTES) {
    test(route, async ({ page }) => {
      await open(page, route);

      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      // Sur téléphone, une page trop large élargit aussi la fenêtre de mise en page (innerWidth) : on compare donc
      // à la largeur réelle de l'écran, sinon le débordement passe inaperçu (barre du bas décalée, page dézoomée).
      const screen = page.viewportSize()!.width;
      expect(innerWidth, 'fenêtre élargie par un contenu trop large').toBeLessThanOrEqual(screen + 1);
      expect(scrollWidth, 'largeur du document').toBeLessThanOrEqual(innerWidth + 1);

      // Éléments du contenu qui dépassent le bord droit de l'écran (hors zones prévues pour défiler).
      const offenders = await page.evaluate(() => {
        const vw = window.innerWidth;
        const out: string[] = [];
        const describe = (el: Element) => {
          const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '';
          const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
          return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls} « ${text} »`;
        };
        for (const el of document.querySelectorAll('main *')) {
          if (el.closest('.table-scroll, .screen-nav')) continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          if (r.right > vw + 1) out.push(`${describe(el)} → right=${Math.round(r.right)} (écran ${vw})`);
        }
        return out;
      });
      expect(offenders, 'éléments qui débordent à droite').toEqual([]);
    });
  }
});
