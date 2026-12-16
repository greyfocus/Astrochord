import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import ProgressionTools from './ProgressionTools.svelte';

test('the dice button rolls, with its hint', async () => {
  const onroll = vi.fn();
  const screen = await render(ProgressionTools, { canUndo: false, onroll, onundo: vi.fn() });

  await expect
    .element(screen.getByText('Four chords that lead into each other and back home, at random.'))
    .toBeVisible();
  await screen.getByRole('button', { name: 'Roll a progression' }).click();
  expect(onroll).toHaveBeenCalledTimes(1);
});

test('the roll hint follows the roll button, then comes Undo', async () => {
  const screen = await render(ProgressionTools, {
    canUndo: true,
    onroll: vi.fn(),
    onundo: vi.fn(),
  });
  const parts = [...screen.container.querySelectorAll('.tools > *')].map((part) =>
    part.textContent.trim(),
  );

  expect(parts).toEqual([
    'Roll a progression',
    'Four chords that lead into each other and back home, at random.',
    'Undo',
  ]);
});

test('Undo shows only while it can bring something back', async () => {
  const onundo = vi.fn();
  const screen = await render(ProgressionTools, { canUndo: false, onroll: vi.fn(), onundo });
  const undo = () =>
    screen.getByRole('button', { name: 'Undo: bring back your previous progression' });

  await expect.element(undo()).not.toBeInTheDocument();
  await screen.rerender({ canUndo: true, onroll: vi.fn(), onundo });
  await undo().click();
  expect(onundo).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Roll a progression' }).element(),
  );
});
