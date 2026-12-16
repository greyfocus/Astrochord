import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { palette, whereNext } from '$core/harmony';
import type { Chord } from '$core/harmony';
import { midi, noteName } from '$core/theory';
import type { VoicedNote } from '$core/voicing';
import type { ComponentProps } from 'svelte';
import WhereNext from './WhereNext.svelte';

const key = { tonic: noteName('C'), scale: 'major' } as const;
const { diatonic } = palette(key, 'triad');
const five = diatonic[4] as Chord;

const note = (name: string, pitch: number): VoicedNote => ({
  name: noteName(name),
  pitch: midi(pitch),
});
const G_CHORD = [note('G', 67), note('B', 71), note('D', 74)];
const C_CHORD = [note('C', 72), note('E', 76), note('G', 67)];

function props(overrides: Partial<ComponentProps<typeof WhereNext>> = {}) {
  return {
    key,
    kind: 'triad',
    from: five,
    next: whereNext(key, five, 'triad'),
    full: false,
    pair: null,
    onadd: vi.fn(),
    onhear: vi.fn(),
    ...overrides,
  } satisfies ComponentProps<typeof WhereNext>;
}

test('shows the hint, the three groups and the reason for each suggestion', async () => {
  const screen = await render(WhereNext, props());

  for (const text of [
    'Chords that sound good after this one. Add one to put it next in your progression.',
    'Strong: tension resolving.',
    'Smooth: shared notes, little movement.',
    'Twist: a surprise, or a borrowed colour.',
    'Perfect cadence: the strongest way home. G stays; B and D move to C and E.',
  ]) {
    await expect.element(screen.getByText(text)).toBeVisible();
  }
});

test('Add sends the chord reference', async () => {
  const onadd = vi.fn();
  const screen = await render(WhereNext, props({ onadd }));

  await screen.getByRole('button', { name: 'Add C · I after G · V' }).click();
  expect(onadd).toHaveBeenCalledWith({ degree: 1, borrowed: false, seventh: false });
});

test('every Add is disabled when the progression is full', async () => {
  const screen = await render(WhereNext, props({ full: true }));
  const adds = screen.getByRole('button', { name: /^Add / }).elements();

  expect(adds.length).toBeGreaterThan(0);
  expect(adds.every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
});

test('Hear the pair sends the chord', async () => {
  const onhear = vi.fn();
  const screen = await render(WhereNext, props({ onhear }));

  await screen.getByRole('button', { name: 'Hear the pair: G · V then C · I' }).click();
  expect(onhear).toHaveBeenCalledOnce();
  expect(onhear).toHaveBeenCalledWith(expect.objectContaining({ symbol: 'C' }));
});

test('an empty group says so', async () => {
  const next = { strong: [], smooth: [], twist: [] };
  const screen = await render(WhereNext, props({ next }));

  expect(screen.getByText('None from here.').elements()).toHaveLength(3);
});

test('the pair keyboard marks the notes that stay, leave and arrive', async () => {
  const pair = { caption: 'G · V to C · I', voicings: [G_CHORD, C_CHORD] };
  const screen = await render(WhereNext, props({ pair }));
  const marked = (name: string) =>
    [...screen.container.querySelectorAll(`[data-pair="${name}"]`)].map((k) =>
      k.getAttribute('data-pitch'),
    );

  await expect.element(screen.getByText('G · V to C · I')).toBeVisible();
  await expect.element(screen.getByText('Stays', { exact: true })).toBeVisible();
  await expect.element(screen.getByText('Moves away', { exact: true })).toBeVisible();
  await expect.element(screen.getByText('Arrives', { exact: true })).toBeVisible();
  expect(marked('stay')).toEqual(['67']);
  expect(marked('leave')).toEqual(['71', '74']);
  expect(marked('arrive')).toEqual(['72', '76']);
  await expect
    .element(screen.getByRole('group', { name: 'Stays: G3. Moves away: B3, D4. Arrives: C4, E4.' }))
    .toBeVisible();
});
