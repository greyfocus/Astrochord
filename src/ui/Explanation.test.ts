import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import { explainProgression, resolveChord } from '$core/harmony';
import type { ChordRef } from '$core/harmony';
import { PRESETS } from '$core/presets';
import { noteName } from '$core/theory';
import type { ComponentProps } from 'svelte';
import Explanation from './Explanation.svelte';
import { BACK_TO_START, EXPLAIN_SUMMARY } from './explorer-copy';

const key = { tonic: noteName('C'), scale: 'major' } as const;
const ref = (degree: ChordRef['degree'], seventh = false): ChordRef => ({
  degree,
  borrowed: false,
  seventh,
});

function props(
  refs: readonly ChordRef[],
  overrides: Partial<ComponentProps<typeof Explanation>> = {},
) {
  const chords = refs.map((r) => resolveChord(key, r));

  return {
    key,
    chords,
    explanation: explainProgression(key, chords),
    preset: null,
    ...overrides,
  } satisfies ComponentProps<typeof Explanation>;
}

const text = (locator: { element(): Element }) =>
  locator.element().textContent.replace(/\s+/g, ' ');

const open = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByText(EXPLAIN_SUMMARY).click();

test('explains C, Am, F, G chord by chord, with the way back after the list', async () => {
  const screen = await render(Explanation, props([ref(1), ref(6), ref(4), ref(5)]));

  expect(screen.container.querySelector('details')?.open).toBe(false);
  await open(screen);
  expect(screen.getByRole('listitem').elements()).toHaveLength(4);

  const second = screen.getByRole('listitem').nth(1);

  expect(text(second)).toContain('Am · vi');
  expect(text(second)).toContain('Tonic: home, stable and resolved.');
  expect(second.element().querySelector('.group')?.textContent).toBe('Smooth');
  expect(second.element().querySelector('.hint')?.textContent).toBe(
    'Little movement: C and E stay; G moves to A.',
  );

  const fourth = screen.getByRole('listitem').nth(3);

  expect(text(fourth)).toContain('The root moves a step, from F to G.');
  expect(text(fourth)).not.toContain('Strong');
  expect(text(fourth)).not.toContain('Smooth');
  expect(text(fourth)).not.toContain('Twist');

  const details = screen.container.querySelector('details') as HTMLElement;
  const back = [...details.querySelectorAll('p')].find((p) => p.textContent === BACK_TO_START);

  expect(back?.closest('li')).toBeNull();
  expect(back?.nextElementSibling?.textContent).toBe('Strong');
  expect(back?.nextElementSibling?.nextElementSibling?.textContent).toContain(
    'Perfect cadence: the strongest way home.',
  );
});

test('a preset heads the list with its style, name and note', async () => {
  const axis = PRESETS.find((p) => p.name === 'Axis');

  if (axis === undefined) throw new Error('no Axis preset');

  const screen = await render(Explanation, props(axis.chords, { preset: axis }));

  await open(screen);
  await expect.element(screen.getByText(`Pop · Axis: ${axis.note}`)).toBeVisible();
});

test('no preset line without a preset', async () => {
  const screen = await render(Explanation, props([ref(1), ref(4)]));

  await open(screen);
  expect(screen.getByText(/^Pop · /).elements()).toHaveLength(0);
});

test('one chord has one item and no way back', async () => {
  const screen = await render(Explanation, props([ref(1)]));

  await open(screen);
  expect(screen.getByRole('listitem').elements()).toHaveLength(1);
  expect(screen.getByText(BACK_TO_START).elements()).toHaveLength(0);
});

test('names the notes that stay and arrive with sevenths', async () => {
  const screen = await render(Explanation, props([ref(1), ref(6, true)]));

  await open(screen);
  expect(text(screen.getByRole('listitem').nth(1))).toContain('C, E and G stay; A is added.');
  expect(text(screen.getByText(/A drops out\./))).toContain('C, E and G stay; A drops out.');
});

test('shows nothing for an empty progression', async () => {
  const screen = await render(Explanation, props([]));

  expect(screen.getByText(EXPLAIN_SUMMARY).elements()).toHaveLength(0);
});
