import { expect, type Page, test } from '@playwright/test';
import { mockNetwork, mockSpeech, onboard } from './helpers';

const NOON = new Date(2026, 5, 15, 10, 0, 0);

/** Merge fields into the saved settings. `log` keys are day offsets from today (0 = today) -> seconds. */
async function seed(page: Page, patch: Record<string, unknown> & { log?: Record<number, number>; adoptedDaysAgo?: number }, path = '/pet') {
  await page.evaluate(async (p) => {
    const { log, adoptedDaysAgo, ...rest } = p;
    const key = (off: number) => {
      const d = new Date();
      d.setDate(d.getDate() + off);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const fields: Record<string, unknown> = { ...rest };
    if (log) fields.studyLog = Object.fromEntries(Object.entries(log).map(([k, v]) => [key(Number(k)), v]));
    if (adoptedDaysAgo !== undefined) {
      fields.pet = { species: 'capybara', name: 'Capitán', adoptedAt: new Date(Date.now() - adoptedDaysAgo * 86_400_000).toISOString() };
    }
    const db: IDBDatabase = await new Promise((res, rej) => {
      const r = indexedDB.open('phrase-coach', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('settings', 'readwrite');
    const store = tx.objectStore('settings');
    const cur: Record<string, unknown> = await new Promise((res) => {
      const g = store.get('main');
      g.onsuccess = () => res(g.result);
    });
    store.put({ ...cur, ...fields });
    await new Promise((res) => (tx.oncomplete = res));
    db.close();
  }, patch);
  await page.goto(`./#${path}`);
  await page.reload();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOON);
  await mockSpeech(page);
  await mockNetwork(page);
});

test('adopt a pet: choose, name, adopt', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: /Adopt a pet/ }).click();
  await expect(page.getByRole('heading', { name: 'Choose your pet' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Capybara/ })).toBeVisible();
  await page.getByRole('button', { name: /Capybara/ }).click();
  await expect(page.getByLabel('Name your pet')).toHaveValue('Capitán');
  await page.getByRole('button', { name: 'Adopt Capitán' }).click();
  await expect(page.getByRole('heading', { name: 'My pet' })).toBeVisible();
  await expect(page.locator('.mood-badge')).toHaveText('Hungry');
  await expect(page.getByText('0 of 10 minutes today', { exact: true })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await expect(page.getByRole('img', { name: /Capitán the capybara, Baby, hungry/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Feed Capitán: practice now' })).toBeVisible();

  await page.getByRole('button', { name: 'Pet Capitán' }).click();
  await expect(page.getByText('Capitán loves you!')).toBeVisible();

  await page.goto('./#/');
  await expect(page.getByRole('button', { name: /My pet.*Capitán · Hungry/ })).toBeVisible();
});

test('feed button opens flashcards for all topics', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/pet');
  await page.getByRole('button', { name: /Capybara/ }).click();
  await page.getByRole('button', { name: 'Adopt Capitán' }).click();
  await page.getByRole('button', { name: 'Feed Capitán: practice now' }).click();
  await expect(page).toHaveURL(/#\/flashcards\/all/);
});

test('home shows the pet tile first, with the other tiles', async ({ page }) => {
  await onboard(page);
  const tiles = page.locator('.tiles > button');
  await expect(tiles).toHaveCount(4);
  await expect(tiles.first()).toContainText('Adopt a pet');
  await expect(page.getByRole('button', { name: 'Topics' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Favorites' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'History' })).toBeVisible();
});

test('moods follow practice minutes', async ({ page }) => {
  await onboard(page);
  await seed(page, { adoptedDaysAgo: 100, log: { [-1]: 600, 0: 600 } });
  await expect(page.locator('.mood-badge')).toHaveText('Happy');
  await expect(page.getByText('10 of 10 minutes today', { exact: true })).toBeVisible();

  await seed(page, { log: { [-1]: 600, 0: 1300 } });
  await expect(page.locator('.mood-badge')).toHaveText('Loved');

  await seed(page, { log: { [-4]: 900 } });
  await expect(page.locator('.mood-badge')).toHaveText('Ghost');
  await expect(page.getByRole('img', { name: /ghost/ })).toBeVisible();

  await seed(page, { log: { [-2]: 900 } });
  await expect(page.locator('.mood-badge')).toHaveText('Dirty');
});

test('goal changes and old over-goal days make a Mighty Wizard', async ({ page }) => {
  await onboard(page);
  const log: Record<number, number> = { [-1]: 600 };
  for (let i = 10; i < 36; i++) log[-i] = 900;
  await seed(page, { adoptedDaysAgo: 100, log });
  await expect(page.getByRole('heading', { name: 'Mighty Wizard Capitán' })).toBeVisible();
  await expect(page.getByText('Capitán is a Mighty Wizard!')).toBeVisible();
});

test('settings: goal, reminders blocked message, change pet', async ({ page }) => {
  await onboard(page);
  await seed(page, { adoptedDaysAgo: 100, log: {} }, '/settings');
  await page.getByRole('button', { name: '20 minutes' }).click();
  await expect(page.getByRole('button', { name: '20 minutes' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '8 pm' }).click();
  await expect(page.getByRole('button', { name: '8 pm' })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => {
    Object.defineProperty(window, 'Notification', {
      configurable: true,
      value: { permission: 'default', requestPermission: async () => 'denied' },
    });
  });
  await page.getByRole('button', { name: 'Pet reminders: Off' }).click();
  await expect(page.getByText(/Your phone blocked notifications/)).toBeVisible();
  await page.getByRole('button', { name: 'Change pet' }).click();
  await page.getByRole('button', { name: 'Change pet' }).last().click();
  await expect(page.getByRole('heading', { name: 'Choose your pet' })).toBeVisible();
});

test('practice time on flashcards is counted', async ({ page }) => {
  await page.clock.install({ time: NOON });
  await onboard(page);
  await seed(page, { adoptedDaysAgo: 100, log: {} }, '/flashcards/home');
  await page.getByRole('button', { name: 'I knew it, next' }).click();
  await page.clock.runFor(35_000);
  await expect
    .poll(async () =>
      page.evaluate(
        async () =>
          new Promise<number>((res) => {
            const r = indexedDB.open('phrase-coach', 1);
            r.onsuccess = () => {
              const g = r.result.transaction('settings').objectStore('settings').get('main');
              g.onsuccess = () => res(Object.values((g.result?.studyLog ?? {}) as Record<string, number>).reduce((a, b) => a + b, 0));
            };
          }),
      ),
    )
    .toBeGreaterThanOrEqual(25);
});
