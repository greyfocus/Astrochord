import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import { position } from '$core/time';
import { DEFAULT_PARTS } from '$state/parts';
import StepGrid from './StepGrid.svelte';
import { studioOf } from './views-fixtures';

const squares = (container: Element) => [...container.querySelectorAll('[data-kind]')];

function props(studio: ReturnType<typeof studioOf>, at: number | null = null, bar = 0) {
  return {
    sequence: studio.sequence,
    chords: studio.chords,
    part: 'chords' as const,
    bar,
    meter: studio.settings.meter,
    position: at === null ? null : position(at),
  };
}

test('a block chord is one start named for the chord, then held squares, in four beats', async () => {
  const screen = await render(StepGrid, props(studioOf([1])));
  const cells = squares(screen.container);

  expect(cells).toHaveLength(16);
  expect(screen.container.querySelectorAll('[role="listitem"]')).toHaveLength(4);
  expect(cells[0]?.getAttribute('data-kind')).toBe('start');
  expect(cells[0]?.textContent.trim()).toBe('C');
  expect(cells.slice(1).every((c) => c.getAttribute('data-kind') === 'held')).toBe(true);
  expect(screen.container.querySelector('button')).toBeNull();
  await expect.element(screen.getByText('Chord part, bar 1 of 1')).toBeVisible();
});

test('boom-chick names the bass note, then the notes above it', async () => {
  const studio = studioOf([1], { chords: { ...DEFAULT_PARTS.chords, pattern: 'boom-chick' } });
  const screen = await render(StepGrid, props(studio));
  const labels = squares(screen.container)
    .filter((c) => c.getAttribute('data-kind') === 'start')
    .map((c) => c.textContent.trim());

  expect(labels.slice(0, 2)).toEqual(['C3', 'E3 G3']);
  expect(squares(screen.container).some((c) => c.getAttribute('data-accent') === 'true')).toBe(
    true,
  );
});

test('6/8 has two beats of six squares', async () => {
  const studio = studioOf([1], {}, { meter: '6/8' });
  const screen = await render(StepGrid, props(studio));

  expect(squares(screen.container)).toHaveLength(12);
  expect(screen.container.querySelectorAll('[role="listitem"]')).toHaveLength(2);
});

test('the square at the position is the current step, and only in the shown bar', async () => {
  const studio = studioOf([1, 5]);
  const here = await render(StepGrid, props(studio, 2.5));
  const current = here.container.querySelectorAll('[aria-current="step"]');

  expect(current).toHaveLength(1);
  expect(squares(here.container)[2]).toBe(current[0]);

  const elsewhere = await render(StepGrid, props(studio, 18, 0));

  expect(elsewhere.container.querySelectorAll('[aria-current="step"]')).toHaveLength(0);
});

test('captions the arpeggiator and names its notes', async () => {
  const studio = studioOf([1, 5], { arp: { ...DEFAULT_PARTS.arp, on: true } });
  const screen = await render(StepGrid, { ...props(studio, null, 1), part: 'arp' as const });

  await expect.element(screen.getByText('Arpeggiator, bar 2 of 2')).toBeVisible();
  expect(squares(screen.container)[0]?.textContent.trim()).toMatch(/^[A-G][♯♭]?\d$/);
});
