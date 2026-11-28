import { expect, test } from '@playwright/test';
import { mockNetwork, mockSpeech, onboard, spoken } from './helpers';

test.beforeEach(async ({ page }) => {
  await mockSpeech(page);
});

test('house nouns topic has the words from home visits', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: /Around the house/ }).click();
  for (const en of ['the TV remote', 'the light switch', 'the hand rail', 'the tub bench', 'How many stairs do you have to get into your house?']) {
    await expect(page.getByRole('button', { name: new RegExp(en.replace(/[?]/g, '\\?')) }).first()).toBeVisible();
  }
});

test('flashcards show Spanish only, reveal English on tap, and count what I knew', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: /Around the house/ }).click();
  await page.getByRole('button', { name: 'Flashcards' }).click();

  const card = page.getByTestId('flashcard');
  await expect(page.getByText(/Card 1 of \d+/)).toBeVisible();
  await expect(card).toHaveText('la silla');
  await expect(page.getByTestId('flash-english')).toHaveCount(0);

  await card.click();
  await expect(page.getByTestId('flash-english')).toHaveText('the chair');
  await page.getByRole('button', { name: 'Hear it' }).click();
  await expect.poll(async () => (await spoken(page)).at(-1)?.text).toBe('la silla');
  await page.getByRole('button', { name: 'I knew it' }).click();

  await expect(card).toHaveText('la cama');
  await page.getByRole('button', { name: 'Show English' }).click();
  await expect(page.getByTestId('flash-english')).toHaveText('the bed');
  await page.getByRole('button', { name: 'Not yet' }).click();
  await expect(page.getByText(/Card 3 of/)).toBeVisible();
});

test('flashcards: finishing a deck offers to practice the missed ones', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: 'New topic' }).click();
  await page.getByLabel('Name for the new topic').fill('Mini');
  await page.getByRole('button', { name: 'Create' }).click();
  for (const en of ['one', 'two']) {
    await page.getByRole('button', { name: 'Add phrase' }).click();
    await page.getByLabel('Type the phrase in English').fill(en);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Flashcards' }).click();
  // translated on the fly (mock returns [english])
  await expect(page.getByTestId('flashcard')).toHaveText('[one]');
  await page.getByTestId('flashcard').click();
  await page.getByRole('button', { name: 'Not yet' }).click();
  await page.getByTestId('flashcard').click();
  await page.getByRole('button', { name: 'I knew it' }).click();
  await expect(page.getByText('You knew 1 of 2.')).toBeVisible();
  await page.getByRole('button', { name: 'Practice the 1 I missed' }).click();
  await expect(page.getByText('Card 1 of 1')).toBeVisible();
  await expect(page.getByTestId('flashcard')).toHaveText('[one]');
});

test('flashcards respect the "Patient says" filter', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: /Physical therapy tasks/ }).click();
  await page.getByRole('button', { name: 'Patient says', exact: true }).click();
  await page.getByRole('button', { name: 'Flashcards' }).click();
  await expect(page.getByTestId('flashcard')).toHaveText('Me duele aquí');
});
