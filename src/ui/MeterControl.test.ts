import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import MeterControl from './MeterControl.svelte';

test('marks the current meter pressed and explains it', async () => {
  const screen = await render(MeterControl, { meter: '4/4', onchange: vi.fn() });

  await expect.element(screen.getByRole('group', { name: 'Time signature' })).toBeVisible();
  await expect
    .element(screen.getByRole('button', { name: '4/4' }))
    .toHaveAttribute('aria-pressed', 'true');
  await expect
    .element(screen.getByRole('button', { name: '3/4' }))
    .toHaveAttribute('aria-pressed', 'false');
  await expect
    .element(
      screen.getByText(
        'Time signature: how beats group in a bar. 4/4 counts four, 3/4 three, like a waltz, and 6/8 two groups of three.',
      ),
    )
    .toBeVisible();
});

test('calls back with the pressed meter', async () => {
  const onchange = vi.fn();
  const screen = await render(MeterControl, { meter: '4/4', onchange });

  await screen.getByRole('button', { name: '3/4' }).click();
  expect(onchange).toHaveBeenCalledWith('3/4');
});
