import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { palette, whereNext } from '$core/harmony';
import type { Chord } from '$core/harmony';
import { soundId } from '$core/sound';
import { midi, noteName } from '$core/theory';
import type { VoicedNote } from '$core/voicing';
import type { ComponentProps } from 'svelte';
import Explorer from './Explorer.svelte';

type Props = ComponentProps<typeof Explorer>;

const key = { tonic: noteName('C'), scale: 'major' } as const;
const { diatonic } = palette(key, 'triad');
const five = diatonic[4] as Chord;
const four = diatonic[3] as Chord;
const CAPTION = 'G · V to C · I';

const note = (name: string, pitch: number): VoicedNote => ({
  name: noteName(name),
  pitch: midi(pitch),
});
const voicings = [
  [note('G', 67), note('B', 71), note('D', 74)],
  [note('C', 72), note('E', 76), note('G', 67)],
];

function props(overrides: Partial<Props> = {}): Props {
  return {
    key,
    kind: 'triad',
    sound: soundId('piano'),
    explored: five,
    exploredIndex: 1,
    next: whereNext(key, five, 'triad'),
    builtVoicing: voicings[0] ?? [],
    full: false,
    onadd: vi.fn(),
    onhear: vi.fn(() => voicings),
    ...overrides,
  };
}

async function hearThePair(screen: Awaited<ReturnType<typeof render>>): Promise<void> {
  await screen.getByText('Where next after G · V?').click();
  await screen.getByRole('button', { name: 'Hear the pair: G · V then C · I' }).click();
}

const changes: [string, Partial<Props>][] = [
  ['the key tonic', { key: { tonic: noteName('D'), scale: 'major' } }],
  ['the key scale', { key: { tonic: noteName('C'), scale: 'minor' } }],
  ['the chord kind', { kind: 'seventh' }],
  ['the sound', { sound: soundId('other') }],
  ['the explored chord', { explored: four, next: whereNext(key, four, 'triad') }],
  ['the explored index', { exploredIndex: 0 }],
];

test.each(changes)('the heard pair clears when %s changes', async (_name, change) => {
  const screen = await render(Explorer, props());

  await hearThePair(screen);
  await expect.element(screen.getByText(CAPTION)).toBeVisible();
  await screen.rerender(props(change));
  await expect.poll(() => screen.getByText(CAPTION).elements()).toHaveLength(0);
});

test('the cleared pair stays gone when the change is undone', async () => {
  const screen = await render(Explorer, props());

  await hearThePair(screen);
  await screen.rerender(props({ sound: soundId('other') }));
  await expect.poll(() => screen.getByText(CAPTION).elements()).toHaveLength(0);
  await screen.rerender(props());
  await expect.poll(() => screen.getByText(CAPTION).elements()).toHaveLength(0);
});

test('the pair shows under the suggestion that was heard', async () => {
  const screen = await render(Explorer, props());

  await hearThePair(screen);

  const item = screen
    .getByRole('button', { name: 'Hear the pair: G · V then C · I' })
    .element()
    .closest('li');

  expect(item?.querySelector('.pair')?.textContent).toContain(CAPTION);
  expect(screen.container.querySelectorAll('.pair')).toHaveLength(1);
});

test('the heard pair stays while nothing it depends on changes', async () => {
  const screen = await render(Explorer, props());

  await hearThePair(screen);
  await screen.rerender(props({ full: true }));
  await expect.element(screen.getByText(CAPTION)).toBeVisible();
});

test('no chord to explore shows the hint only', async () => {
  const screen = await render(Explorer, props({ explored: null, exploredIndex: null }));

  await expect
    .element(screen.getByText('Add a chord to explore where it can go next.'))
    .toBeVisible();
  expect(screen.container.querySelectorAll('details')).toHaveLength(0);
});
