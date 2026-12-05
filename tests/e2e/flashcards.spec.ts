import { expect, type Page, test } from '@playwright/test';
import { mockNetwork, mockSpeech, onboard, spoken } from './helpers';

test.beforeEach(async ({ page }) => {
  await mockSpeech(page);
});

async function hold(page: Page, name: RegExp | string, check: () => Promise<void>) {
  const btn = page.getByTestId('flashcard').getByRole('button', { name });
  await btn.hover();
  await page.mouse.down();
  await check();
  await page.mouse.up();
}

test('house topic has the words from home visits', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: /Around the house/ }).click();
  for (const en of ['the TV remote', 'the light switch', 'the hand rail', 'the tub bench']) {
    await expect(page.getByRole('button', { name: new RegExp(en) }).first()).toBeVisible();
  }
});

test('flashcards: hold a word to see its meaning in the box above, card text stays put', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.goto('./#/flashcards/home');
  const card = page.getByTestId('flashcard');
  const panel = page.getByTestId('word-gloss-panel');
  await expect(card).toHaveText('la silla');
  await expect(panel).toContainText('Press and hold a Spanish word');

  await hold(page, /^silla/, async () => {
    await expect(page.getByTestId('word-gloss')).toHaveText('chair');
    await expect(panel).toContainText('silla');
    await expect(card).toHaveText('la silla');
  });
  await expect(page.getByTestId('word-gloss')).toHaveCount(0);
  await expect(panel).toContainText('Press and hold a Spanish word');

  await page.getByRole('button', { name: 'Hear it' }).click();
  await expect.poll(async () => (await spoken(page)).at(-1)?.text).toBe('la silla');
});

test('flashcards: flip card shows English and back', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.goto('./#/flashcards/home');
  await expect(page.getByTestId('flashcard')).toHaveText('la silla');
  const flip = page.getByRole('button', { name: 'Flip card' });
  await flip.click();
  await expect(page.getByTestId('flash-english')).toHaveText('the chair');
  await expect(page.getByTestId('word-gloss-panel')).toContainText('Flip the card');
  await flip.click();
  await expect(page.getByTestId('flashcard')).toHaveText('la silla');
});

test('flashcards: English first is remembered', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.goto('./#/flashcards/home');
  await page.getByRole('button', { name: 'English first' }).click();
  await expect(page.getByTestId('flash-english')).toHaveText('the chair');
  await page.getByRole('button', { name: 'Flip card' }).click();
  await expect(page.getByTestId('flashcard')).toHaveText('la silla');
  await page.reload();
  await expect(page.getByRole('button', { name: 'English first' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('flash-english')).toHaveText('the chair');
});

test('flashcards: answer buttons count and move on; previous and the answers list go back', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.goto('./#/flashcards/home');
  const card = page.getByTestId('flashcard');
  await expect(card).toHaveText('la silla');
  await page.getByRole('button', { name: 'I knew it, next' }).click();
  await expect(card).toHaveText('la cama');
  await page.getByRole('button', { name: 'Not yet, next' }).click();
  await expect(page.getByText(/^Card 3 of/)).toBeVisible();

  await page.getByRole('button', { name: 'Previous' }).click();
  await expect(card).toHaveText('la cama');
  await expect(page.getByText('You marked this card: ✗ not yet')).toBeVisible();

  await page.getByRole('button', { name: 'Cards so far (2)' }).click();
  const dialog = page.getByRole('dialog', { name: 'Cards so far (2)' });
  await expect(dialog).toContainText('la silla');
  await expect(dialog).toContainText('the bed');
  await dialog.getByRole('button', { name: /la silla/ }).click();
  await expect(card).toHaveText('la silla');
  await expect(page.getByText('You marked this card: ✓ knew it')).toBeVisible();
});

test('flashcards: finishing a deck offers the missed ones', async ({ page }) => {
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
  await expect(page.getByTestId('flashcard')).toHaveText('[one]');
  await page.getByRole('button', { name: 'Not yet, next' }).click();
  await expect(page.getByTestId('flashcard')).toHaveText('[two]');
  await page.getByRole('button', { name: 'I knew it, next' }).click();
  await expect(page.getByText('You knew 1 of 2.')).toBeVisible();
  await page.getByRole('button', { name: 'Practice the 1 I missed' }).click();
  await expect(page.getByText('Card 1 of 1')).toBeVisible();
  await expect(page.getByTestId('flashcard')).toHaveText('[one]');
});

test('flashcards for all topics together', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: 'Flashcards: all topics' }).click();
  await expect(page.getByRole('heading', { name: 'Flashcards: All topics' })).toBeVisible();
  const count = Number((await page.getByText(/^Card 1 of \d+/).textContent())!.match(/of (\d+)/)![1]);
  expect(count).toBeGreaterThan(2000);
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
