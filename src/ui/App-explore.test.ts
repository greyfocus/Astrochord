import { expect, test } from 'vitest';
import { PRESETS } from '$core/presets';
import { BACK_TO_START, EXPLAIN_SUMMARY } from './explorer-copy';
import { presetLine } from './preset-copy';
import { chip, memoryStore, progression, renderApp, setup, tapChord } from './app-fixtures';

const BASE = {
  version: 1,
  tonic: 0,
  scale: 'major',
  meter: '4/4',
  tempo: 96,
  chordKind: 'triad',
  progression: [
    { degree: 1, borrowed: false, seventh: false },
    { degree: 4, borrowed: false, seventh: false },
  ],
};

async function app(record: unknown = BASE) {
  const s = setup();
  const screen = await renderApp({ connectAudio: s.connectAudio, store: memoryStore(record) });

  return { s, screen };
}

const labels = (screen: Awaited<ReturnType<typeof app>>['screen']) =>
  [...progression(screen).elements()].map((item) => item.textContent.trim());

test('an empty progression shows only the explorer hint', async () => {
  const { screen } = await app({ ...BASE, progression: [] });

  await expect
    .element(screen.getByText('Add a chord to explore where it can go next.'))
    .toBeVisible();
  expect(screen.getByText(/is built$/).elements()).toHaveLength(0);
  expect(screen.getByText(/^Where next after/).elements()).toHaveLength(0);
});

test('the summaries name the selected chord, and the last one without a selection', async () => {
  const { screen } = await app();

  await expect.element(screen.getByText('How F · IV is built')).toBeVisible();
  await chip(screen, 'C · I, chord 1').click();
  await expect.element(screen.getByText('How C · I is built')).toBeVisible();
  await expect.element(screen.getByText('Where next after C · I?')).toBeVisible();
});

test('Add inserts the suggestion after the explored chord and selects it', async () => {
  const { screen } = await app();

  await chip(screen, 'F · IV, chord 2').click();
  await screen.getByText('Where next after F · IV?').click();
  await screen.getByRole('button', { name: 'Add C · I after F · IV' }).click();
  expect(labels(screen)).toEqual(['C · I', 'F · IV', 'C · I']);
  await expect.element(chip(screen, 'C · I, chord 3')).toHaveAttribute('aria-pressed', 'true');
  await expect.element(screen.getByText('Where next after C · I?')).toBeVisible();
});

test('Hear the pair stops the loop and the keyboard marks what plays', async () => {
  const { s, screen } = await app();

  await screen.getByRole('button', { name: 'Play' }).click();
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
  await screen.getByText('Where next after F · IV?').click();

  const before = s.engine.played.length;

  await screen.getByRole('button', { name: 'Hear the pair: F · IV then C · I' }).click();
  await expect.poll(() => s.engine.played.length).toBeGreaterThan(before);
  await expect.element(screen.getByRole('button', { name: 'Play' })).toBeVisible();
  expect(s.player.isPlaying()).toBe(false);

  const marked = [...screen.container.querySelectorAll('[data-pair]')].map((k) =>
    Number(k.getAttribute('data-pitch')),
  );
  const played = s.engine.played.slice(before).map((n) => n.pitch);

  expect(new Set(marked)).toEqual(new Set(played));
});

test('the pair clears when another chord is explored', async () => {
  const { screen } = await app();

  await screen.getByText('Where next after F · IV?').click();
  await screen.getByRole('button', { name: 'Hear the pair: F · IV then C · I' }).click();
  await expect.element(screen.getByText('F · IV to C · I')).toBeVisible();
  await chip(screen, 'C · I, chord 1').click();
  await expect.poll(() => screen.getByText('F · IV to C · I').elements()).toHaveLength(0);
});

test('Explain my progression follows the progression and a loaded preset', async () => {
  const { screen } = await app();
  const axis = PRESETS.find((p) => p.name === 'Axis');

  if (axis === undefined) throw new Error('no Axis preset');

  await expect.element(screen.getByText(EXPLAIN_SUMMARY)).toBeVisible();
  expect(screen.container.querySelectorAll('details[open]')).toHaveLength(0);
  await screen.getByText(EXPLAIN_SUMMARY).click();
  await expect.element(screen.getByText(BACK_TO_START)).toBeVisible();
  await screen.getByText('Presets: start from a progression in a style').click();
  await screen.getByRole('button', { name: 'Axis: I–V–vi–IV', exact: true }).click();
  const line = presetLine(axis);

  await expect.element(screen.getByText(line)).toBeVisible();
  await tapChord(screen, 'Am · vi');
  await expect.poll(() => screen.getByText(line).elements()).toHaveLength(0);
});
