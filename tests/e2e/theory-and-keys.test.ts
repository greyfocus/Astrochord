import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  contextCount,
  countAudioContexts,
  horizontalOverflow,
  tap,
} from './helpers.ts';

const MAX_CHORDS = 8; // the state module's cap; a unit test pins it
const STORAGE_KEY = 'astrochord';
const NARROW = { width: 320, height: 640 };
const TOUCH_TARGET = 44;

interface Box {
  tag: string;
  name: string;
  width: number;
  height: number;
}

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = collectErrors(page);
  await countAudioContexts(page);
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

async function expectSoundOnOnce(page: Page): Promise<void> {
  await expect(page.getByText('Sound on.')).toBeVisible();
  expect(await contextCount(page)).toBe(1);
}

function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

// The select inside the label with this text (the label's own name includes its options).
function picker(page: Page, label: 'Key' | 'Scale') {
  return page.locator('label').filter({ hasText: label }).locator('select');
}

async function choose(page: Page, label: 'Key' | 'Scale', option: string): Promise<void> {
  await picker(page, label).selectOption({ label: option });
}

async function setTempo(page: Page, tempo: number): Promise<void> {
  await page.getByRole('slider').fill(String(tempo));
}

test('picks a key and a scale', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Key', 'B♭');
  await expect(button(page, 'B♭ · I')).toBeVisible();
  await expect(button(page, 'E♭ · IV')).toBeVisible();
  await choose(page, 'Scale', 'Natural minor');
  await expect(picker(page, 'Key').getByRole('option', { name: 'G♯' })).toHaveCount(1);
  await expect(button(page, 'B♭m · i')).toBeVisible();
  await expect(button(page, 'B♭ · I')).toBeVisible();
  expect(await contextCount(page)).toBe(0);
});

test('plays sevenths and borrowed chords', async ({ page }) => {
  await page.goto('/');
  await tap(page, 'Sevenths');
  await tap(page, 'G7 · V7');
  await tap(page, 'Fm7 · iv7');
  await expect(button(page, 'G7 · V7, chord 1')).toBeVisible();
  await expect(button(page, 'Fm7 · iv7, chord 2')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expectSoundOnOnce(page);
});

test('follows the meter and the tempo', async ({ page }) => {
  await page.goto('/');
  await tap(page, '3/4');
  await tap(page, 'C · I');
  await tap(page, 'F · IV');
  await tap(page, 'Play');

  const chips = page.getByRole('listitem');

  await expect(chips.nth(0)).toHaveAttribute('aria-current', 'true', { timeout: 1000 });
  await expect(chips.nth(1)).toHaveAttribute('aria-current', 'true', { timeout: 3000 });
  await setTempo(page, 120);
  await expect(page.locator('p.key')).toContainText('120 BPM');
  await expectSoundOnOnce(page);
});

test('reorders the progression', async ({ page }) => {
  await page.goto('/');
  await tap(page, 'C · I');
  await tap(page, 'F · IV');
  await tap(page, 'G · V');
  await tap(page, 'G · V, chord 3');
  await tap(page, 'Move G · V earlier');
  await tap(page, 'Move G · V earlier');
  await expect(page.getByRole('listitem')).toHaveText([/^\s*G · V\s*$/, /C · I/, /F · IV/]);
  await expectSoundOnOnce(page);
});

test('finds everything again on the next visit', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Key', 'B♭');
  await choose(page, 'Scale', 'Natural minor');
  await tap(page, '6/8');
  await setTempo(page, 120);
  await tap(page, 'Sevenths');
  await tap(page, 'B♭m7 · i7');
  await tap(page, 'G♭maj7 · ♭VImaj7');
  await expectSoundOnOnce(page);

  await countAudioContexts(page);
  await page.reload();
  await expect(picker(page, 'Key')).toHaveValue('B♭');
  await expect(picker(page, 'Scale')).toHaveValue('Natural minor');
  await expect(button(page, '6/8')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('p.key')).toContainText('120 BPM');
  await expect(button(page, 'Sevenths')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expect(button(page, 'B♭m7 · i7, chord 1')).toBeVisible();
  await expect(button(page, 'G♭maj7 · ♭VImaj7, chord 2')).toBeVisible();
  expect(await contextCount(page)).toBe(0);
});

test('opens on the defaults when the save is broken', async ({ page }) => {
  await page.addInitScript((key) => {
    window.localStorage.setItem(key, '{oops');
  }, STORAGE_KEY);
  await page.goto('/');
  await expect(page.locator('p.key')).toContainText('C major');
  await expect(button(page, 'C · I')).toBeVisible();
  await expect(page.getByText('Tap a chord to start.')).toBeVisible();
});

test('fits a narrow phone with sevenths, eight chords and borrowed chords', async ({ page }) => {
  await page.setViewportSize(NARROW);
  await page.goto('/');
  await tap(page, 'Sevenths');

  for (let i = 0; i < MAX_CHORDS; i += 1) await tap(page, 'Cmaj7 · Imaj7');
  await tap(page, 'Cmaj7 · Imaj7, chord 1');
  await expect(page.getByRole('listitem')).toHaveCount(MAX_CHORDS);
  await expect(page.getByText('Borrowed chords')).toBeVisible();
  await expectSoundOnOnce(page);
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

  const boxes = await page
    .locator('button, select, input[type="range"]')
    .evaluateAll((elements): Box[] =>
      elements.map((el) => {
        const { width, height } = el.getBoundingClientRect();

        return {
          tag: el.tagName,
          name: el.getAttribute('aria-label') ?? el.textContent.trim(),
          width,
          height,
        };
      }),
    );

  for (const box of boxes) {
    expect(box.height, `${box.name} height`).toBeGreaterThanOrEqual(TOUCH_TARGET);

    if (box.tag === 'BUTTON')
      expect(box.width, `${box.name} width`).toBeGreaterThanOrEqual(TOUCH_TARGET);
  }
});
