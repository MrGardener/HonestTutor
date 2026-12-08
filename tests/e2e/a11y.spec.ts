import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockNetwork, mockSpeech, onboard } from './helpers';

const screens = ['/', '/pet', '/translate', '/topics', '/topic/pt', '/topic/home', '/flashcards/home', '/history', '/favorites', '/settings', '/help', '/voice-help', '/check'];

for (const scheme of ['light', 'dark'] as const) {
  test(`no accessibility problems on any screen (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await mockSpeech(page);
    await mockNetwork(page, { translations: { Hello: 'Hola' } });
    await onboard(page, 'Large');
    await page.getByRole('button', { name: 'Translate a phrase' }).click();
    await page.getByLabel('Type what you want to say in English').fill('Hello');
    await page.getByRole('button', { name: 'Translate', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Hola' })).toBeVisible();
    const practice = page.url().split('#')[1];

    for (const path of [...screens, practice]) {
      await page.goto(`./#${path}`);
      await page.waitForTimeout(150);
      const results = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa']).analyze();
      expect(results.violations.map((v) => `${path}: ${v.id} ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    }
  });
}

test('no sideways scrolling at 360px for every text size', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await mockSpeech(page);
  await mockNetwork(page);
  for (const size of ['Large', 'Extra large', 'Huge'] as const) {
    await page.goto('./');
    await page.evaluate(() => indexedDB.deleteDatabase('phrase-coach'));
    await onboard(page, size);
    for (const path of screens) {
      await page.goto(`./#${path}`);
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${size} ${path}`).toBeLessThanOrEqual(0);
    }
  }
});
