import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import { position } from '$core/time';
import { DEFAULT_PARTS } from '$state/parts';
import PianoRoll from './PianoRoll.svelte';
import { studioOf } from './views-fixtures';

function props(studio: ReturnType<typeof studioOf>, at: number | null = null) {
  return {
    sequence: studio.sequence,
    meter: studio.settings.meter,
    position: at === null ? null : position(at),
  };
}

const withArp = { arp: { ...DEFAULT_PARTS.arp, on: true } };

test('draws one rectangle per event, the arpeggio ones narrower', async () => {
  const studio = studioOf([1, 5], withArp);
  const screen = await render(PianoRoll, props(studio));
  const rects = [...screen.container.querySelectorAll('rect[data-part]')];
  const width = (part: string) =>
    Number(rects.find((r) => r.getAttribute('data-part') === part)?.getAttribute('width'));

  expect(rects).toHaveLength(studio.sequence.events.length);
  expect(width('arp')).toBeLessThan(width('chords'));
});

test('is labelled with its bars and the span of its notes', async () => {
  const studio = studioOf([1, 4, 5]);
  const screen = await render(PianoRoll, props(studio));

  await expect
    .element(screen.getByRole('img', { name: 'Piano roll: 3 bars, notes from B2 to A3' }))
    .toBeVisible();
  await expect.element(screen.getByText('Chord part')).toBeVisible();
  await expect.element(screen.getByText('Arpeggiator')).toBeVisible();
});

test('draws the playhead a quarter across at position 8 of 32', async () => {
  const studio = studioOf([1, 5]);
  const stopped = await render(PianoRoll, props(studio));

  expect(stopped.container.querySelector('.playhead')).toBeNull();

  const screen = await render(PianoRoll, props(studio, 8));
  const svg = screen.container.querySelector('svg') as SVGElement;
  const line = screen.container.querySelector('.playhead') as SVGElement;
  const across =
    (line.getBoundingClientRect().left - svg.getBoundingClientRect().left) /
    svg.getBoundingClientRect().width;

  expect(across).toBeCloseTo(0.25, 1);
});

test('draws nothing for an empty loop', async () => {
  const studio = studioOf([]);
  const screen = await render(PianoRoll, props(studio));

  expect(screen.container.querySelectorAll('rect')).toHaveLength(0);
});

test('says one bar in the singular', async () => {
  const screen = await render(PianoRoll, props(studioOf([1])));

  await expect
    .element(screen.getByRole('img', { name: /^Piano roll: 1 bar, notes/ }))
    .toBeVisible();
});

test('draws notes that follow on at one pitch as separate, edged rectangles', async () => {
  const studio = studioOf([1, 4, 5], {
    chords: { ...DEFAULT_PARTS.chords, pattern: 'ballad' },
  });
  const screen = await render(PianoRoll, props(studio));
  const upper = [...screen.container.querySelectorAll('rect[data-part="chords"]')].filter(
    (r) => r.getAttribute('data-pitch') === String(studio.sequence.events[0]?.pitch),
  );
  const touching = upper.some((a, i) => {
    const b = upper[i + 1];

    return (
      b !== undefined &&
      Number(a.getAttribute('x')) + Number(a.getAttribute('width')) === Number(b.getAttribute('x'))
    );
  });

  expect(upper.length).toBeGreaterThan(1);
  expect(touching).toBe(true);

  for (const rect of screen.container.querySelectorAll('rect[data-part]')) {
    const style = getComputedStyle(rect);

    expect(style.stroke).not.toBe('none');
    expect(Number.parseFloat(style.strokeWidth)).toBeGreaterThanOrEqual(1);
  }
});
