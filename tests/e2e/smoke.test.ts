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
