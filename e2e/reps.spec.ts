import { expect, test, type Page } from '@playwright/test';

async function seed(page: Page, sessions: object[]) {
  await expect(page.getByText('Sets logged')).toBeVisible(); // the app has created its database
  await page.evaluate((rows) => new Promise<void>((res, rej) => {
    const r = indexedDB.open('repform-reps');
    r.onsuccess = () => { const tx = r.result.transaction('sessions', 'readwrite'); for (const s of rows) tx.objectStore('sessions').put(s); tx.oncomplete = () => { r.result.close(); res(); }; tx.onerror = () => rej(tx.error); };
    r.onerror = () => rej(r.error);
  }), sessions);
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

test('AI model loads from this site and runs on the live camera', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== 'localhost') external.push(r.url()); });
  await page.goto('/');
  await page.getByRole('button', { name: /Squat/ }).click();
  await expect(page.getByText('Stand side-on to the phone, 2–3 m away.')).toBeVisible();
  await page.getByRole('button', { name: '10', exact: true }).click();
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page).toHaveURL(/\/go\/squat\?target=10/);
  await expect(page.getByRole('status', { name: 'Rep count' })).toContainText('0 / 10');
  // The fake camera shows a test pattern, not a person, so a working pipeline asks the user to step into view.
  await expect(page.getByRole('alert')).toHaveText('Step back so your whole body is in view', { timeout: 90_000 });
  await expect(page.getByLabel(/Range of motion/)).toBeVisible();
  expect(external, 'no network calls outside this app').toEqual([]);
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText('Sets logged')).toBeVisible();
});

test('summary, history, share and delete', async ({ page }) => {
  await page.goto('/');
  const now = Date.now();
  await seed(page, [
    { id: 's1', exerciseId: 'squat', startedAt: now - 60_000, endedAt: now, date: today(), reps: 12, goodReps: 9, partials: 2, target: 12, durations: [1800, 1700, 2100, 1900], faults: { deeper: 2, 'chest-up': 3 } },
    { id: 's2', exerciseId: 'pushup', startedAt: now - 3_600_000, endedAt: now - 3_500_000, date: today(), reps: 20, goodReps: 20, partials: 0, target: null, durations: [1200], faults: {} },
  ]);
  await page.reload();
  await expect(page.getByText('Reps today')).toBeVisible();
  await expect(page.locator('text=32').first()).toBeVisible();
  await page.goto('/session/s1');
  await expect(page.getByText('64%')).toBeVisible(); // 9 good of 14 attempts
  await expect(page.getByText('Keep your chest up')).toBeVisible();
  await expect(page.getByText('Go deeper')).toBeVisible();
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Share result image' }).click();
  expect((await dl).suggestedFilename()).toBe('repform-reps-squat.png');
  await page.goto('/session/s2');
  await expect(page.getByText(/Clean set/)).toBeVisible();
  await page.goto('/history');
  await expect(page.getByText('best set 20')).toBeVisible();
  await page.getByRole('button', { name: 'Delete set' }).first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('button', { name: 'Delete set' })).toHaveCount(1);
});

test('settings persist; download page; no horizontal overflow', async ({ page }) => {
  await page.goto('/settings');
  const voice = page.getByRole('switch', { name: 'Count out loud' });
  await voice.click(); await page.reload();
  await expect(page.getByRole('switch', { name: 'Count out loud' })).toHaveAttribute('aria-checked', 'false');
  await page.goto('/download');
  await expect(page.getByRole('heading', { name: /Your phone counts/ })).toBeVisible();
  await expect(page.getByAltText(/QR code linking to/)).toBeVisible();
  for (const w of [320, 390, 1280]) {
    await page.setViewportSize({ width: w, height: 800 });
    for (const path of ['/', '/history', '/settings', '/download', '/go/curl']) {
      await page.goto(path);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over, `${path} at ${w}px`).toBeLessThanOrEqual(1);
    }
  }
});
