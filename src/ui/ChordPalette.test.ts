import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { palette } from '$core/harmony';
import { noteName } from '$core/theory';
import ChordPalette from './ChordPalette.svelte';

const triads = palette({ tonic: noteName('C'), scale: 'major' }, 'triad').diatonic;

test('shows a button per chord, the hint and the instruction', async () => {
  const screen = await render(ChordPalette, { chords: triads, disabled: false, onpick: vi.fn() });

  for (const label of [
    'C · I',
    'Dm · ii',
    'Em · iii',
    'F · IV',
    'G · V',
    'Am · vi',
    'Bdim · vii°',
  ]) {
    await expect.element(screen.getByRole('button', { name: label, exact: true })).toBeVisible();
  }

  await expect
    .element(
      screen.getByText(
        "Roman numerals count the chord's step in the key: I is home; capitals are major, small letters minor, ° diminished.",
      ),
    )
    .toBeVisible();
  await expect
    .element(screen.getByText('Tap a chord to hear it and add it to your progression.'))
    .toBeVisible();
});

test('calls back with the tapped chord', async () => {
  const onpick = vi.fn();
  const screen = await render(ChordPalette, { chords: triads, disabled: false, onpick });

  await screen.getByRole('button', { name: 'Am · vi', exact: true }).click();

  expect(onpick).toHaveBeenCalledWith(triads[5]);
});

test('disables every button when asked', async () => {
  const screen = await render(ChordPalette, { chords: triads, disabled: true, onpick: vi.fn() });

  await expect.element(screen.getByRole('button', { name: 'C · I', exact: true })).toBeDisabled();
});

test('follows a changed list of chords', async () => {
  const screen = await render(ChordPalette, { chords: triads, disabled: false, onpick: vi.fn() });

  await screen.rerender({ chords: triads.slice(0, 2), disabled: false, onpick: vi.fn() });
  await expect
    .element(screen.getByRole('button', { name: 'F · IV', exact: true }))
    .not.toBeInTheDocument();
  await screen.rerender({ chords: [], disabled: false, onpick: vi.fn() });
  await expect.element(screen.getByRole('button')).not.toBeInTheDocument();
});
