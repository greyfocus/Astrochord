import { expect, test } from '@playwright/test';
import { collectErrors, horizontalOverflow } from './helpers.ts';

test('shows the page cleanly', async ({ page }) => {
  const errors = collectErrors(page);

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Astrochord' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('loads no sound engine before the first tap, and loads it on the tap', async ({ page }) => {
  const chunks: string[] = [];

  page.on('request', (r) => {
    if (r.url().includes('synth-sounds')) chunks.push(r.url());
  });
  await page.goto('/');
  await expect(page.getByText('Sound starts with your first tap.')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(chunks).toEqual([]);
  await page.getByRole('button', { name: 'C · I', exact: true }).click();
  await expect(page.getByText('Sound on.')).toBeVisible();
  expect(chunks).toHaveLength(1);
});
