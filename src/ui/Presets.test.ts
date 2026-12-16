import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { PRESETS } from '$core/presets';
import { pitchClass, noteName } from '$core/theory';
import Presets from './Presets.svelte';

const C = pitchClass(noteName('C'));

function props(onload = vi.fn(), scale: 'major' | 'minor' = 'major') {
  return { tonic: C, scale, onload };
}

const open = (screen: Awaited<ReturnType<typeof render>>) =>
  screen.getByText('Presets: start from a progression in a style').click();

test('the section starts closed and offers six styles, Pop chosen', async () => {
  const screen = await render(Presets, props());

  await expect
    .element(screen.getByText('Presets: start from a progression in a style'))
    .toBeVisible();
  expect(screen.container.querySelectorAll('details[open]')).toHaveLength(0);
  await open(screen);

  for (const label of ['Pop', 'Rock', 'Jazz', 'Soul/R&B', 'Lo-fi', 'EDM']) {
    await expect.element(screen.getByRole('button', { name: label, exact: true })).toBeVisible();
  }

  await expect
    .element(screen.getByRole('button', { name: 'Pop', exact: true }))
    .toHaveAttribute('aria-pressed', 'true');
  await expect
    .element(
      screen.getByText(
        'Loading a preset replaces your progression and sets its scale. The home note stays.',
      ),
    )
    .toBeVisible();
});

test('Pop lists five presets, the first Axis', async () => {
  const screen = await render(Presets, props());

  await open(screen);
  await expect
    .element(screen.getByRole('button', { name: 'Axis: I–V–vi–IV', exact: true }))
    .toBeVisible();
  expect(screen.container.querySelector('.presets button')?.textContent.trim()).toBe(
    'Axis: I–V–vi–IV',
  );
  expect(screen.container.querySelectorAll('.presets button:not([aria-pressed])')).toHaveLength(5);
});

test("a preset in another scale names it, and its note is its button's description", async () => {
  const screen = await render(Presets, props());

  await open(screen);
  await screen.getByRole('button', { name: 'Rock', exact: true }).click();

  const button = screen.getByRole('button', {
    name: 'Minor riff: i–♭VI–♭VII–i · Natural minor',
    exact: true,
  });

  await expect.element(button).toBeVisible();

  const note = PRESETS.find((preset) => preset.name === 'Minor riff')?.note ?? '';

  await expect.element(button).toHaveAccessibleDescription(note);
});

test('the numerals follow the current scale and a preset in it names no scale', async () => {
  const screen = await render(Presets, props(vi.fn(), 'minor'));

  await open(screen);
  await screen.getByRole('button', { name: 'Rock', exact: true }).click();
  await expect
    .element(screen.getByRole('button', { name: 'Minor riff: i–♭VI–♭VII–i', exact: true }))
    .toBeVisible();
});

test('pressing a preset hands it over', async () => {
  const onload = vi.fn();
  const screen = await render(Presets, props(onload));

  await open(screen);
  await screen.getByRole('button', { name: 'Rock', exact: true }).click();
  await screen
    .getByRole('button', { name: 'Minor riff: i–♭VI–♭VII–i · Natural minor', exact: true })
    .click();
  expect(onload).toHaveBeenCalledTimes(1);
  expect(onload.mock.calls[0]?.[0]).toBe(PRESETS.find((preset) => preset.name === 'Minor riff'));
});
