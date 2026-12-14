import { render } from 'vitest-browser-svelte';
import type { ComponentProps } from 'svelte';
import { expect, test, vi } from 'vitest';
import { palette } from '$core/harmony';
import { noteName } from '$core/theory';
import ProgressionStrip from './ProgressionStrip.svelte';

const triads = palette({ tonic: noteName('C'), scale: 'major' }, 'triad').diatonic;

function triad(degree: number) {
  const found = triads.find((t) => t.degree === degree);

  if (found === undefined) throw new RangeError(`No chord ${String(degree)}`);

  return found;
}

const one = triad(1);
const four = triad(4);

function props(
  overrides: Partial<ComponentProps<typeof ProgressionStrip>> = {},
): ComponentProps<typeof ProgressionStrip> {
  return {
    chords: [one, four],
    current: null,
    full: false,
    onremove: vi.fn(),
    onclear: vi.fn(),
    ...overrides,
  };
}

test('shows the empty text and no Clear without chords', async () => {
  const screen = await render(ProgressionStrip, props({ chords: [] }));

  await expect.element(screen.getByRole('heading', { name: 'Your progression' })).toBeVisible();
  await expect.element(screen.getByText('Tap a chord to start.')).toBeVisible();
  await expect.element(screen.getByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
});

test('shows a chip per chord and marks the current one', async () => {
  const screen = await render(ProgressionStrip, props({ current: 1 }));

  await expect.element(screen.getByText('C · I')).toBeVisible();
  await expect.element(screen.getByRole('listitem').nth(1)).toHaveAttribute('aria-current', 'true');
  await expect.element(screen.getByRole('listitem').nth(0)).not.toHaveAttribute('aria-current');
});

test('reports removing and clearing', async () => {
  const onremove = vi.fn();
  const onclear = vi.fn();
  const screen = await render(ProgressionStrip, props({ onremove, onclear }));

  await screen.getByRole('button', { name: 'Remove F, chord 2' }).click();
  await screen.getByRole('button', { name: 'Clear' }).click();

  expect(onremove).toHaveBeenCalledWith(1);
  expect(onclear).toHaveBeenCalledOnce();
});

test('says when the progression is full', async () => {
  const screen = await render(ProgressionStrip, props({ full: true }));

  await expect.element(screen.getByText('Eight chords is the most.')).toBeVisible();
});
