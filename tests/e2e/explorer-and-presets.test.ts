import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  button,
  expectSoundOnOnce,
  expectTouchTargets,
  horizontalOverflow,
  MAX_CHORDS,
  NARROW,
  progressionChips,
  tap,
  watchPage,
} from './helpers.ts';

const PLAYING_WAIT = 2000;
const ROLLED_CHORDS = 4;

watchPage();

function disclosure(page: Page, summary: string | RegExp): Locator {
  return page.locator('details').filter({ has: page.locator('summary', { hasText: summary }) });
}

async function open(page: Page, summary: string | RegExp): Promise<Locator> {
  const details = disclosure(page, summary);

  await details.locator('summary').first().click();

  return details;
}

function scale(page: Page): Locator {
  return page.getByRole('combobox', { name: 'Scale', exact: true });
}

async function loadPreset(page: Page, style: string, name: string): Promise<void> {
  await open(page, 'Presets');
  await page
    .getByRole('group', { name: 'Style', exact: true })
    .getByRole('button', { name: style, exact: true })
    .click();
  await page.getByRole('button', { name: new RegExp(`^${name}:`) }).click();
}

async function addChords(page: Page, ...names: string[]): Promise<void> {
  for (const name of names) await tap(page, name);
}

test('loads a preset in its own scale and takes it back', async ({ page }) => {
  await page.goto('/');
  await addChords(page, 'C · I', 'F · IV');
  await loadPreset(page, 'Rock', 'Minor riff');
  await expect(progressionChips(page)).toHaveText(['Cm · i', 'A♭ · ♭VI', 'B♭ · ♭VII', 'Cm · i']);
  await expect(scale(page)).toHaveValue('Natural minor');
  await tap(page, 'Undo: bring back your previous progression');
  await expect(progressionChips(page)).toHaveText(['C · I', 'F · IV']);
  await expect(scale(page)).toHaveValue('Major');
});

test('rolls a progression and a voicing and pattern', async ({ page }) => {
  await page.goto('/');
  await tap(page, 'Roll a progression');
  await expect(progressionChips(page)).toHaveCount(ROLLED_CHORDS);
  await expect(progressionChips(page).first()).toHaveText('C · I');

  const chords = await open(page, 'Chord part');
  const summary = chords.locator('summary');
  const before = await summary.textContent();

  await tap(page, 'Roll voicing and pattern');
  await expect(summary).not.toHaveText(before ?? '');
});

test('replaces the progression while it plays', async ({ page }) => {
  await page.goto('/');
  await addChords(page, 'C · I', 'G · V');
  await tap(page, 'Play');
  await expectSoundOnOnce(page);
  await loadPreset(page, 'Pop', 'Axis');
  await expect(button(page, 'Stop')).toBeVisible();
  await expect(progressionChips(page)).toHaveCount(ROLLED_CHORDS);
  await expect(page.locator('.cell[aria-current="step"]').first()).toBeVisible({
    timeout: PLAYING_WAIT,
  });
  await expectSoundOnOnce(page);
});

test('explores where a chord can go and hears the pair', async ({ page }) => {
  await page.goto('/');
  await addChords(page, 'C · I', 'G · V');
  await open(page, 'Where next after G · V?');
  await tap(page, 'Hear the pair: G · V then C · I');
  await expectSoundOnOnce(page);
  await expect(page.locator('.pair .key[data-pair]').first()).toBeVisible();

  await tap(page, 'Play');
  await expect(button(page, 'Stop')).toBeVisible();
  await tap(page, 'Hear the pair: G · V then C · I');
  await expect(button(page, 'Play')).toBeVisible();

  await tap(page, 'Add C · I after G · V');
  await expect(progressionChips(page)).toHaveCount(3);
  await expect(progressionChips(page).last()).toHaveText('C · I');
});

test('shows how a chord is built', async ({ page }) => {
  await page.goto('/');
  await addChords(page, 'C · I', 'G · V');

  const built = await open(page, 'How G · V is built');

  for (const note of ['G', 'B', 'D'])
    await expect(
      built.getByRole('listitem').filter({ hasText: new RegExp(`^${note}:`) }),
    ).toHaveCount(1);
});

test('explains the progression', async ({ page }) => {
  await page.goto('/');
  await addChords(page, 'C · I', 'F · IV', 'G · V');

  const explain = await open(page, 'Explain my progression');

  await expect(
    explain.getByRole('listitem').filter({ hasText: 'Back to the start:' }),
  ).toBeVisible();
  await expect(explain.locator('ol > li')).toHaveCount(ROLLED_CHORDS);
});

test('keeps the rolled arpeggiator notes across a reload', async ({ page }) => {
  await page.goto('/');
  await tap(page, 'C · I');

  const arp = await open(page, 'Arpeggiator');

  await arp.getByRole('button', { name: 'Arpeggiator', exact: true }).click();
  await arp.getByRole('combobox', { name: 'Mode', exact: true }).selectOption({ label: 'Random' });
  await tap(page, 'Roll again');

  const squares = (): Promise<(string | null)[]> =>
    page
      .locator('figure')
      .filter({ hasText: 'Arpeggiator, bar 1 of 1' })
      .locator('.cell')
      .evaluateAll((cells) => cells.map((cell) => cell.textContent));
  const before = await squares();

  expect(before.length).toBeGreaterThan(0);
  await page.reload();
  expect(await squares()).toEqual(before);
});

test('starts with every new section closed', async ({ page }) => {
  await page.goto('/');
  await addChords(page, 'C · I', 'G · V');

  for (const summary of [
    'Presets',
    'How G · V is built',
    'Where next after G · V?',
    'Explain my progression',
  ])
    await expect(disclosure(page, summary).first()).not.toHaveAttribute('open', /.*/);
});

test('fits a narrow phone with every section open', async ({ page }) => {
  await page.setViewportSize(NARROW);
  await page.goto('/');
  await tap(page, 'Sevenths');

  for (let i = 0; i < MAX_CHORDS; i += 1) await tap(page, 'Cmaj7 · Imaj7');

  for (const summary of [
    'Presets',
    'How ',
    'Where next after',
    'Explain my progression',
    'Chord part',
    'Arpeggiator',
  ])
    await disclosure(page, summary).first().locator('summary').first().click();

  await page
    .getByRole('button', { name: /^Hear the pair/ })
    .first()
    .click();
  await expect(page.locator('.pair .key[data-pair]').first()).toBeVisible();
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  await expectTouchTargets(page);
});
