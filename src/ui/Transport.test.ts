import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import Transport from './Transport.svelte';

test('shows Play', async () => {
  const idle = await render(Transport, { playing: false, disabled: false, ontoggle: vi.fn() });

  await expect.element(idle.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('shows Stop while playing', async () => {
  const busy = await render(Transport, { playing: true, disabled: false, ontoggle: vi.fn() });

  await expect.element(busy.getByRole('button', { name: 'Stop' })).toBeVisible();
});

test('is disabled when asked', async () => {
  const off = await render(Transport, { playing: false, disabled: true, ontoggle: vi.fn() });

  await expect.element(off.getByRole('button', { name: 'Play' })).toBeDisabled();
});

test('calls back when tapped', async () => {
  const ontoggle = vi.fn();
  const on = await render(Transport, { playing: false, disabled: false, ontoggle });

  await on.getByRole('button', { name: 'Play' }).click();
  expect(ontoggle).toHaveBeenCalledOnce();
});
