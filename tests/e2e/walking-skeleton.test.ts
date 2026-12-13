import { expect, test, type Page } from '@playwright/test';
import { collectErrors, horizontalOverflow } from './helpers.ts';

const CHORD = /^[A-G][a-z]* · [IViv°]+$/;

async function countAudioContexts(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as {
      __contexts: number;
      __context: AudioContext;
      AudioContext: typeof AudioContext;
    };
    const Original = w.AudioContext;

    w.__contexts = 0;
    w.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        w.__contexts += 1;
        w.__context = this;
      }
    };
  });
}

function contextCount(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __contexts: number }).__contexts);
}

async function tap(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name, exact: true }).click();
}

async function addChords(page: Page, count: number): Promise<void> {
  for (let i = 0; i < count; i += 1) await tap(page, 'C · I');
}

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = collectErrors(page);
  await countAudioContexts(page);
  await page.goto('/');
});

test.afterEach(async ({ page }) => {
  await expect(page.getByText('Sound on.')).toBeVisible();
  expect(await contextCount(page)).toBe(1);
  expect(errors).toEqual([]);
});

test('taps chords, then loops and stops them', async ({ page }) => {
  await tap(page, 'C · I');
  await tap(page, 'F · IV');
  await tap(page, 'G · V');
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __context: AudioContext }).__context.state),
    )
    .toBe('running');

  const chips = page.getByRole('listitem');

  await expect(chips).toHaveCount(3);
  await expect(page.getByText('Sound on.')).toBeVisible();
  await tap(page, 'Play');
  await expect(chips.nth(0)).toHaveAttribute('aria-current', 'true', { timeout: 1000 });
  await expect(chips.nth(1)).toHaveAttribute('aria-current', 'true', { timeout: 4000 });
  await tap(page, 'Stop');
  await expect(page.locator('[aria-current="true"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
});

test('fills, removes and clears the progression', async ({ page }) => {
  const palette = page.getByRole('button', { name: CHORD });

  await addChords(page, 8);
  await expect(page.getByText('Eight chords is the most.')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(8);
  await expect(palette).toHaveCount(7);

  for (const button of await palette.all()) await expect(button).toBeDisabled();
  await page
    .getByRole('button', { name: /^Remove / })
    .first()
    .click();
  await expect(page.getByRole('listitem')).toHaveCount(7);
  await expect(page.getByText('Eight chords is the most.')).toHaveCount(0);

  for (const button of await palette.all()) await expect(button).toBeEnabled();
  await tap(page, 'Clear');
  await expect(page.getByText('Tap a chord to start.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeDisabled();
});

test('fits a narrow phone with eight chords', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await addChords(page, 8);

  await expect(page.getByRole('listitem')).toHaveCount(8);
  await expect(page.getByText('Eight chords is the most.')).toBeVisible();
  await expect(page.getByText('Sound on.')).toBeVisible();
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
});
