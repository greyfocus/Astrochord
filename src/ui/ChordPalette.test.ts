import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { noteName, scaleChords } from '$core/theory';
import ChordPalette from './ChordPalette.svelte';

const triads = scaleChords(noteName('C'), 'major', 'triad');

test('shows a button per chord, the hint and the instruction', async () => {
  const screen = await render(ChordPalette, { triads, disabled: false, onpick: vi.fn() });

  for (const label of [
    'C · I',
    'Dm · ii',
    'Em · iii',
    'F · IV',
    'G · V',
    'Am · vi',
    'Bdim · vii°',
  ]) {
    await expect.element(screen.getByRole('button', { name: label })).toBeVisible();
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
  const screen = await render(ChordPalette, { triads, disabled: false, onpick });

  await screen.getByRole('button', { name: 'Am · vi' }).click();

  expect(onpick).toHaveBeenCalledWith(triads[5]);
});

test('disables every button when asked', async () => {
  const screen = await render(ChordPalette, { triads, disabled: true, onpick: vi.fn() });

  await expect.element(screen.getByRole('button', { name: 'C · I' })).toBeDisabled();
});

test('follows a changed list of chords', async () => {
  const screen = await render(ChordPalette, { triads, disabled: false, onpick: vi.fn() });

  await screen.rerender({ triads: triads.slice(0, 2), disabled: false, onpick: vi.fn() });
  await expect.element(screen.getByRole('button', { name: 'F · IV' })).not.toBeInTheDocument();
  await screen.rerender({ triads: [], disabled: false, onpick: vi.fn() });
  await expect.element(screen.getByRole('button')).not.toBeInTheDocument();
});
