import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import { noteName, pitchClass } from '$core/theory';
import NoteList from './NoteList.svelte';
import { studioOf } from './views-fixtures';

const lines = (container: Element) => [...container.querySelectorAll('li')];

test('lists each chord with its notes, lowest first, voice-led', async () => {
  const studio = studioOf([1, 4, 5]);
  const screen = await render(NoteList, {
    sequence: studio.sequence,
    chords: studio.chords,
    meter: studio.settings.meter,
    current: null,
  });

  expect(lines(screen.container).map((l) => l.textContent.trim())).toEqual([
    'C · I: C3 E3 G3',
    'F · IV: C3 F3 A3',
    'G · V: B2 D3 G3',
  ]);
  await expect.element(screen.getByText('Middle C is C3, as in Ableton Live.')).toBeVisible();
});

test('spells the notes of the key and marks the chord playing', async () => {
  const studio = studioOf([1], {}, { tonic: pitchClass(noteName('Bb')) });
  const screen = await render(NoteList, {
    sequence: studio.sequence,
    chords: studio.chords,
    meter: studio.settings.meter,
    current: 0,
  });

  expect(lines(screen.container)[0]?.textContent.trim()).toBe('B♭ · I: B♭3 D4 F4');
  expect(lines(screen.container)[0]?.getAttribute('aria-current')).toBe('true');
});
