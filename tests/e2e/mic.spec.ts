import { expect, test } from '@playwright/test';
import { mockNetwork, mockSpeech, onboard } from './helpers';

async function openLevante(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: /Physical therapy tasks/ }).click();
  await page.getByRole('button', { name: /Lift your right arm/ }).click();
}

test('say it: a good attempt', async ({ page }) => {
  await mockSpeech(page, { transcript: ['levante el brazo derecho'] });
  await mockNetwork(page);
  await onboard(page);
  await openLevante(page);
  await page.getByRole('button', { name: 'Say it, check me' }).click();
  await page.getByRole('button', { name: 'OK, start listening' }).click();
  await expect(page.getByText('Great! It understood you.')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __sttLang: string }).__sttLang)).toBe('es-MX');
});

test('say it: close attempt highlights the wrong word', async ({ page }) => {
  await mockSpeech(page, { transcript: ['levante el vaso derecho'] });
  await mockNetwork(page);
  await onboard(page);
  await openLevante(page);
  await page.getByRole('button', { name: 'Say it, check me' }).click();
  await page.getByRole('button', { name: 'OK, start listening' }).click();
  await expect(page.getByText('Close! Try again.')).toBeVisible();
  await expect(page.locator('mark.diff-bad')).toHaveText('vaso');
});

test('say it: hidden with a plain explanation when not supported', async ({ page }) => {
  await mockSpeech(page);
  await mockNetwork(page);
  await onboard(page);
  await openLevante(page);
  await expect(page.getByRole('button', { name: 'Say it, check me' })).toHaveCount(0);
  await expect(page.getByText("can't listen")).toBeVisible();
});
