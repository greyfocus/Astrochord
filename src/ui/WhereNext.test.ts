import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { palette, whereNext } from '$core/harmony';
import type { Chord } from '$core/harmony';
import { midi, noteName } from '$core/theory';
import type { VoicedNote } from '$core/voicing';
import type { ComponentProps } from 'svelte';
import { suggestionKey } from './pair.js';
import Theme from './Theme.svelte';
import WhereNext from './WhereNext.svelte';

const key = { tonic: noteName('C'), scale: 'major' } as const;
const { diatonic } = palette(key, 'triad');
const five = diatonic[4] as Chord;
const one = diatonic[0] as Chord;

const note = (name: string, pitch: number): VoicedNote => ({
  name: noteName(name),
  pitch: midi(pitch),
});
const G_CHORD = [note('G', 67), note('B', 71), note('D', 74)];
const C_CHORD = [note('C', 72), note('E', 76), note('G', 67)];

function props(overrides: Partial<ComponentProps<typeof WhereNext>> = {}) {
  return {
    key,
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
  const pair = {
    toKey: suggestionKey(one),
    caption: 'G · V to C · I',
    voicings: [G_CHORD, C_CHORD],
  };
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

test('the pair shows inside the suggestion that was heard, and nowhere else', async () => {
  const pair = {
    toKey: suggestionKey(one),
    caption: 'G · V to C · I',
    voicings: [G_CHORD, C_CHORD],
  };
  const screen = await render(WhereNext, props({ pair }));
  const items = [...screen.container.querySelectorAll('li')].filter((li) =>
    li.querySelector('.pair'),
  );

  expect(screen.container.querySelectorAll('.pair')).toHaveLength(1);
  expect(items).toHaveLength(1);
  expect(items[0]?.querySelector('button')?.getAttribute('aria-label')).toBe(
    'Add C · I after G · V',
  );
});

test('two lists in one page keep their own group ids', async () => {
  const first = await render(WhereNext, props());
  const second = await render(WhereNext, props());
  const ids = [first, second].flatMap((screen) =>
    [...screen.container.querySelectorAll('p.group')].map((p) => p.id),
  );

  expect(new Set(ids).size).toBe(ids.length);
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

const WHITE_KEY = '#f2f3f7';
const BLACK_KEY = '#11131a';
const MIN_NON_TEXT_CONTRAST = 3;
const HEX_DIGITS = 16;

function luminance(colour: string): number {
  const channels = (colour.match(/\d+(\.\d+)?/g) ?? []).slice(0, 3).map(Number);
  const [r = 0, g = 0, b = 0] = channels.map((c) => {
    const v = c / 255;

    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];

  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const hexToRgb = (hex: string): string =>
  `rgb(${[1, 3, 5].map((i) => String(parseInt(hex.slice(i, i + 2), HEX_DIGITS))).join(', ')})`;

const INK = '#11131a';
const keyCases = [
  {
    name: 'black',
    selector: '.black',
    keyColour: BLACK_KEY,
    pitches: [70, 73, 75],
    voicings: [BLACK_FIRST, BLACK_SECOND],
    ring: WHITE_KEY,
  },
  {
    name: 'white',
    selector: '.key:not(.black)',
    keyColour: WHITE_KEY,
    pitches: [67, 71, 72],
    voicings: [G_CHORD, C_CHORD],
    ring: INK,
  },
] as const;

test.each(keyCases)(
  '$name keys carry each pair role in readable colours the legend shares',
  async ({ selector, keyColour, pitches, voicings, ring }) => {
    const [stayPitch, leavePitch, arrivePitch] = pitches;

    await render(Theme);

    const pair = { toKey: suggestionKey(one), caption: 'pair', voicings };
    const screen = await render(WhereNext, props({ pair }));
    const keyOf = (pitch: number) =>
      screen.container.querySelector(`${selector}[data-pitch="${String(pitch)}"]`) as HTMLElement;
    const swatch = (role: string) =>
      getComputedStyle(
        screen.container.querySelector(`.swatch[data-role="${role}"]`) as HTMLElement,
      );
    const keyRgb = hexToRgb(keyColour);
    const stay = getComputedStyle(keyOf(stayPitch));
    const leave = getComputedStyle(keyOf(leavePitch));
    const arrive = getComputedStyle(keyOf(arrivePitch));

    expect(pitches.map((pitch) => keyOf(pitch).dataset['pair'])).toEqual([
      'stay',
      'leave',
      'arrive',
    ]);
    expect(stay.backgroundColor).toBe(swatch('stay').backgroundColor);
    expect(arrive.backgroundColor).toBe(swatch('arrive').backgroundColor);
    expect(stay.backgroundColor).not.toBe(arrive.backgroundColor);
    expect(stay.outlineColor).toBe(hexToRgb(ring));
    expect(leave.outlineColor).toBe(swatch('leave').borderColor);
    expect(arrive.outlineStyle).toBe('none');
    expect(stay.outlineStyle).toBe('solid');
    expect(leave.outlineStyle).toBe('solid');
    expect(leave.backgroundColor).toBe(keyRgb);
    expect(contrast(stay.backgroundColor, keyRgb)).toBeGreaterThanOrEqual(MIN_NON_TEXT_CONTRAST);
    expect(contrast(arrive.backgroundColor, keyRgb)).toBeGreaterThanOrEqual(MIN_NON_TEXT_CONTRAST);
    expect(contrast(leave.outlineColor, keyRgb)).toBeGreaterThanOrEqual(MIN_NON_TEXT_CONTRAST);
    expect(contrast(stay.outlineColor, stay.backgroundColor)).toBeGreaterThanOrEqual(
      MIN_NON_TEXT_CONTRAST,
    );
    expect(contrast(stay.outlineColor, keyRgb)).toBeGreaterThanOrEqual(MIN_NON_TEXT_CONTRAST);
  },
);

test('the legend swatch for Stays keeps the light ring on the page', async () => {
  await render(Theme);

  const pair = { toKey: suggestionKey(one), caption: 'pair', voicings: [G_CHORD, C_CHORD] };
  const screen = await render(WhereNext, props({ pair }));
  const swatch = getComputedStyle(
    screen.container.querySelector('.swatch[data-role="stay"]') as HTMLElement,
  );

  expect(swatch.borderColor).toBe(hexToRgb(WHITE_KEY));
});
