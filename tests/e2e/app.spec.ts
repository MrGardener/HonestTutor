import { expect, test } from '@playwright/test';
import { mockNetwork, mockSpeech, onboard, spoken } from './helpers';

test.beforeEach(async ({ page }) => {
  await mockSpeech(page);
});

test('first launch: pick text size and language, and it is remembered', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page, 'Huge');
  await expect(page.locator('html')).toHaveAttribute('data-scale', 'XXL');
  await expect(page.getByText('Spanish (Latin America)')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Translate a phrase' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-scale', 'XXL');
});

test('shows voice help during setup when the phone has no voice', async ({ context }) => {
  await context.clearCookies();
  const p2 = await context.newPage();
  await mockSpeech(p2, { voices: false });
  await mockNetwork(p2);
  await p2.goto('./');
  await p2.getByRole('button', { name: /^Large/ }).click();
  await p2.getByRole('button', { name: /Korean/ }).click();
  await expect(p2.getByRole('heading', { name: /needs a Korean voice/ })).toBeVisible();
  await p2.getByRole('button', { name: 'Continue' }).click();
  await expect(p2.getByRole('button', { name: 'Translate a phrase' })).toBeVisible();
});

test('translate a phrase with no grammar issue (3 taps from Home)', async ({ page }) => {
  const net = await mockNetwork(page, { translations: { 'I like it': 'Me gusta' } });
  await onboard(page);
  await page.getByRole('button', { name: 'Translate a phrase' }).click();
  await page.getByLabel('Type what you want to say in English').fill('I like it');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Me gusta' })).toBeVisible();
  await expect(page.getByTestId('sounds-like')).toHaveText('meh GOOS-tah');
  expect(net.calls.grammar).toEqual(['I like it']);
  expect(net.calls.translate[0]).toBe('I like it|en|es-MX');
  await page.getByRole('button', { name: 'Me gusta' }).click();
  await expect.poll(async () => (await spoken(page)).at(-1)).toMatchObject({ text: 'Me gusta', lang: 'es-US', rate: 1 });
  await expect(page.getByText('Free translation, may be formal or casual.')).toBeVisible();
});

test('grammar check suggests a fix and "Yes, use this" translates the fixed sentence', async ({ page }) => {
  const net = await mockNetwork(page, {
    grammarMatches: [{ offset: 2, length: 3, replacements: [{ value: 'have' }], rule: { id: 'X', category: { id: 'GRAMMAR' } } }],
    translations: { 'I have a cat': 'Tengo un gato' },
  });
  await onboard(page);
  await page.getByRole('button', { name: 'Translate a phrase' }).click();
  await page.getByLabel('Type what you want to say in English').fill('I has a cat');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Did you mean:' })).toBeVisible();
  await expect(page.getByTestId('suggestion')).toHaveText('I have a cat');
  await page.getByRole('button', { name: 'Yes, use this' }).click();
  await expect(page.getByRole('button', { name: 'Tengo un gato' })).toBeVisible();
  expect(net.calls.translate[0]).toContain('I have a cat');
});

test('"Keep mine" translates what was typed', async ({ page }) => {
  const net = await mockNetwork(page, {
    grammarMatches: [{ offset: 2, length: 3, replacements: [{ value: 'have' }], rule: { id: 'X', category: { id: 'GRAMMAR' } } }],
  });
  await onboard(page);
  await page.getByRole('button', { name: 'Translate a phrase' }).click();
  await page.getByLabel('Type what you want to say in English').fill('I has a cat');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await page.getByRole('button', { name: 'Keep mine' }).click();
  await expect(page.getByRole('button', { name: '[I has a cat]' })).toBeVisible();
  expect(net.calls.translate[0]).toContain('I has a cat');
});

test('daily limit message when the translator quota is used up', async ({ page }) => {
  await mockNetwork(page, { quota: true });
  await onboard(page);
  await page.getByRole('button', { name: 'Translate a phrase' }).click();
  await page.getByLabel('Type what you want to say in English').fill('Hello');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText("daily limit is used up");
});

test('practice controls: slow, single word, favorite', async ({ page }) => {
  await mockNetwork(page, { translations: { 'Where does it hurt?': '¿Dónde le duele?' } });
  await onboard(page);
  await page.getByRole('button', { name: 'Translate a phrase' }).click();
  await page.getByLabel('Type what you want to say in English').fill('Where does it hurt?');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('button', { name: '¿Dónde le duele?' })).toBeVisible();

  await page.getByRole('button', { name: 'Slow' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(async () => (await spoken(page)).at(-1)?.rate).toBe(0.6);

  await page.getByRole('button', { name: 'duele', exact: true }).click();
  await expect.poll(async () => (await spoken(page)).at(-1)?.text).toBe('duele');

  await page.getByRole('button', { name: 'Favorite' }).click();
  await expect(page.getByRole('button', { name: 'Saved to favorites' })).toBeVisible();
  // Translate → Practice replaces the typing screen, so one Back returns Home.
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Favorites' }).click();
  await expect(page.getByText('¿Dónde le duele?')).toBeVisible();
});

test('history replays with no internet, and new translations explain they need internet', async ({ page, context }) => {
  await mockNetwork(page, { translations: { 'Thank you': 'Gracias' } });
  await onboard(page);
  await page.getByRole('button', { name: 'Translate a phrase' }).click();
  await page.getByLabel('Type what you want to say in English').fill('Thank you');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Gracias' })).toBeVisible();

  await context.setOffline(true);
  await page.goto('./#/history');
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect.poll(async () => (await spoken(page)).at(-1)?.text).toBe('Gracias');

  await page.goto('./#/translate');
  await page.getByLabel('Type what you want to say in English').fill('Good luck');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('No internet right now');
  await context.setOffline(false);
});

test('ready-made physical therapy phrases: speaker filter and formal/casual switch', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: /Physical therapy tasks/ }).click();
  await page.getByRole('button', { name: 'Patient says', exact: true }).click();
  await expect(page.getByText('It hurts here')).toBeVisible();
  await expect(page.getByText('Lift your right arm')).toHaveCount(0);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('button', { name: /Lift your right arm/ }).click();
  await expect(page.getByRole('button', { name: 'Levante el brazo derecho' })).toBeVisible();
  await expect(page.getByText('You say (to patient)')).toBeVisible();
  await expect(page.getByTestId('sounds-like')).toHaveText('leh-BAHN-teh ehl BRAH-soh deh-REH-choh');
  await page.getByRole('button', { name: 'Casual' }).click();
  await expect(page.getByRole('button', { name: 'Levanta el brazo derecho' })).toBeVisible();
  await page.getByRole('button', { name: 'Formal', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Levante el brazo derecho' })).toBeVisible();
});

test('ready-made phrases in another language are translated and cached', async ({ page }) => {
  const net = await mockNetwork(page, { translations: { 'Good morning': 'Bonjour' } });
  await onboard(page, 'Large', 'French');
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: /Everyday basics/ }).click();
  await page.getByRole('button', { name: 'Good morning', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bonjour' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByText('Bonjour')).toBeVisible();
  expect(net.calls.translate).toEqual(['Good morning|en|fr']);
});

test('my topics: create, add phrase, rename, delete and undo', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page);
  await page.getByRole('button', { name: 'Topics' }).click();
  await page.getByRole('button', { name: 'New topic' }).click();
  await page.getByLabel('Name for the new topic').fill('Garden');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('heading', { name: 'Garden' })).toBeVisible();

  await page.getByRole('button', { name: 'Add phrase' }).click();
  await page.getByLabel('Type the phrase in English').fill('Water the plants');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('Water the plants')).toBeVisible();

  await page.getByRole('button', { name: 'Rename topic' }).click();
  await page.getByLabel('New name').fill('My garden');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'My garden' })).toBeVisible();

  await page.getByRole('button', { name: 'Delete topic' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('heading', { name: 'Topics', exact: true })).toBeVisible();
  await expect(page.getByText('Topic deleted')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('heading', { name: 'My garden' })).toBeVisible();
  await expect(page.getByText('Water the plants')).toBeVisible();
});

test('backup, clear history, restore', async ({ page }) => {
  await mockNetwork(page, { translations: { Hello: 'Hola' } });
  await onboard(page);
  await page.getByRole('button', { name: 'Translate a phrase' }).click();
  await page.getByLabel('Type what you want to say in English').fill('Hello');
  await page.getByRole('button', { name: 'Translate', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Hola' })).toBeVisible();

  await page.goto('./#/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save a backup' }).first().click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^phrase-coach-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await file.path();

  await page.getByRole('button', { name: 'Clear history' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Clear history' }).click();
  await page.goto('./#/history');
  await expect(page.getByText('Nothing here yet')).toBeVisible();

  await page.goto('./#/settings');
  await page.getByTestId('restore-input').setInputFiles(path);
  await expect(page.getByRole('dialog', { name: 'Restore this backup?' })).toContainText('1');
  await page.getByRole('button', { name: /Add to what I have/ }).click();
  await expect(page.getByText('Backup restored')).toBeVisible();
  await page.goto('./#/history');
  await expect(page.getByText('Hola')).toBeVisible();
});

test('text size change in Settings persists', async ({ page }) => {
  await mockNetwork(page);
  await onboard(page, 'Large');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: /^Huge/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-scale', 'XXL');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-scale', 'XXL');
});
