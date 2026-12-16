import { expect, test } from 'vitest';
import { STORAGE_KEY } from '$state/saved';
import { chip, memoryStore, progression, renderApp, setup } from './app-fixtures';
import type { Screen } from './app-fixtures';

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
  const store = memoryStore(record);
  const s = setup();
  const screen = await renderApp({ connectAudio: s.connectAudio, store });

  return { s, screen, store };
}

const openPresets = (screen: Screen) =>
  screen.getByText('Presets: start from a progression in a style').click();
const labels = (screen: Screen) =>
  [...progression(screen).elements()].map((item) => item.textContent.trim());

test('loading Axis replaces the progression', async () => {
  const { screen } = await app();

  await openPresets(screen);
  await screen.getByRole('button', { name: 'Axis: I–V–vi–IV', exact: true }).click();
  expect(labels(screen)).toEqual(['C · I', 'G · V', 'Am · vi', 'F · IV']);
});

test('loading Minor riff sets the scale and keeps the home note; Undo takes it back, once', async () => {
  const { screen } = await app();

  await openPresets(screen);
  await screen.getByRole('button', { name: 'Rock', exact: true }).click();
  await screen
    .getByRole('button', { name: 'Minor riff: i–♭VI–♭VII–i · Natural minor', exact: true })
    .click();
  expect(labels(screen)).toEqual(['Cm · i', 'A♭ · ♭VI', 'B♭ · ♭VII', 'Cm · i']);
  await expect.element(screen.getByText(/^C natural minor/)).toBeVisible();

  const undo = screen.getByRole('button', { name: 'Undo: bring back your previous progression' });

  await undo.click();
  expect(labels(screen)).toEqual(['C · I', 'F · IV']);
  await expect.element(screen.getByText(/^C major/)).toBeVisible();
  await expect.element(undo).not.toBeInTheDocument();
});

test('after Clear, Undo brings back the chords and the selection', async () => {
  const { screen } = await app();

  await chip(screen, 'F · IV, chord 2').click();
  await screen.getByRole('button', { name: 'Clear', exact: true }).click();
  expect(labels(screen)).toEqual([]);
  await screen.getByRole('button', { name: 'Undo: bring back your previous progression' }).click();
  expect(labels(screen)).toEqual(['C · I', 'F · IV']);
  await expect.element(chip(screen, 'F · IV, chord 2')).toHaveAttribute('aria-pressed', 'true');
});

test('loading a preset while the loop plays keeps it playing on the new chips', async () => {
  const { screen } = await app();

  await screen.getByRole('button', { name: 'Play' }).click();
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();

  await openPresets(screen);
  await screen.getByRole('button', { name: 'Axis: I–V–vi–IV', exact: true }).click();
  expect(labels(screen)).toEqual(['C · I', 'G · V', 'Am · vi', 'F · IV']);
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
});

test('Roll a progression gives four chords from the tonic', async () => {
  const { screen } = await app();

  await screen.getByRole('button', { name: 'Roll a progression' }).click();
  expect(labels(screen)).toHaveLength(4);
  expect(labels(screen)[0]).toBe('C · I');
});

test('Roll voicing and pattern changes the chord part summary', async () => {
  const { screen } = await app();
  const summary = () => screen.getByText(/^Chord part:/).element().textContent;
  const before = summary();

  await screen.getByText(/^Chord part:/).click();
  await screen.getByRole('button', { name: 'Roll voicing and pattern' }).click();
  expect(summary()).not.toBe(before);
});

test('Roll again changes the random notes and the saved seed', async () => {
  const { screen, store } = await app({
    ...BASE,
    parts: { arp: { on: true, mode: 'random' } },
  });
  const seed = () =>
    (JSON.parse(store.getItem(STORAGE_KEY) ?? '{}') as { parts?: { arp?: { seed?: number } } })
      .parts?.arp?.seed;
  const grid = () => screen.container.textContent;

  await screen.getByText(/^Arpeggiator:/).click();

  const before = seed();
  const notes = grid();

  await screen.getByRole('button', { name: 'Roll again' }).click();
  expect(seed()).not.toBe(before);
  expect(grid()).not.toBe(notes);
});

test('Roll again shows only in Random mode', async () => {
  const { screen } = await app({ ...BASE, parts: { arp: { on: true, mode: 'up' } } });

  await screen.getByText(/^Arpeggiator:/).click();
  await expect.element(screen.getByRole('button', { name: 'Roll again' })).not.toBeInTheDocument();
});
