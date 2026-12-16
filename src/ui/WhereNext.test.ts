import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { palette, whereNext } from '$core/harmony';
import type { Chord } from '$core/harmony';
import { midi, noteName } from '$core/theory';
import type { VoicedNote } from '$core/voicing';
import type { ComponentProps } from 'svelte';
import Theme from './Theme.svelte';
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

test('each group titles its own list, and C is under Strong', async () => {
  const screen = await render(WhereNext, props());
  const strong = screen.getByRole('list', { name: 'Strong: tension resolving.' });

  await expect.element(strong.getByRole('button', { name: 'Add C · I after G · V' })).toBeVisible();
  await expect.element(screen.getByRole('list', { name: /^Smooth/ })).toBeVisible();
  expect(screen.getByRole('heading').elements()).toHaveLength(0);
});

const BLACK_FIRST = [note('C#', 73), note('A#', 70), note('F', 77)];
const BLACK_SECOND = [note('A#', 70), note('D#', 75), note('G', 79)];

test('black keys carry each pair role in colours the legend shares', async () => {
  await render(Theme);

  const pair = { caption: 'pair', voicings: [BLACK_FIRST, BLACK_SECOND] };
  const screen = await render(WhereNext, props({ pair }));
  const key = (pitch: number) =>
    screen.container.querySelector(`.black[data-pitch="${String(pitch)}"]`) as HTMLElement;
  const swatch = (role: string) =>
    getComputedStyle(screen.container.querySelector(`.swatch[data-role="${role}"]`) as HTMLElement);

  expect(key(70).dataset['pair']).toBe('stay');
  expect(key(73).dataset['pair']).toBe('leave');
  expect(key(75).dataset['pair']).toBe('arrive');
  expect(getComputedStyle(key(70)).backgroundColor).toBe(swatch('stay').backgroundColor);
  expect(getComputedStyle(key(75)).backgroundColor).toBe(swatch('arrive').backgroundColor);
  expect(getComputedStyle(key(70)).backgroundColor).not.toBe(
    getComputedStyle(key(75)).backgroundColor,
  );
  expect(getComputedStyle(key(73)).outlineColor).toBe(swatch('leave').borderColor);
  expect(getComputedStyle(key(73)).outlineColor).not.toBe(
    getComputedStyle(key(73)).backgroundColor,
  );
});
