import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { noteName, pitchClass } from '$core/theory';
import KeyControls from './KeyControls.svelte';

const C = pitchClass(noteName('C'));
const MAJOR = 'C, D♭, D, E♭, E, F, F♯, G, A♭, A, B♭, B';
const MINOR = 'C, C♯, D, E♭, E, F, F♯, G, G♯, A, B♭, B';

function optionTexts(screen: Awaited<ReturnType<typeof render>>): string {
  const select = screen
    .getByRole('combobox', { name: 'Key', exact: true })
    .element() as HTMLSelectElement;

  return Array.from(select.options, (o) => o.text).join(', ');
}

test('lists the twelve keys spelled for the scale', async () => {
  const screen = await render(KeyControls, {
    tonic: C,
    scale: 'major',
    ontonic: vi.fn(),
    onscale: vi.fn(),
  });

  expect(optionTexts(screen)).toBe(MAJOR);
  await screen.rerender({ tonic: C, scale: 'minor', ontonic: vi.fn(), onscale: vi.fn() });
  expect(optionTexts(screen)).toBe(MINOR);
  await expect
    .element(screen.getByText('Key: the home note the chords are built on.'))
    .toBeVisible();
});

test('calls back with the chosen pitch class and scale', async () => {
  const ontonic = vi.fn();
  const onscale = vi.fn();
  const screen = await render(KeyControls, { tonic: C, scale: 'major', ontonic, onscale });

  await screen.getByRole('combobox', { name: 'Key', exact: true }).selectOptions('B♭');
  expect(ontonic).toHaveBeenCalledWith(10);
  await screen.getByRole('combobox', { name: 'Scale', exact: true }).selectOptions('Dorian');
  expect(onscale).toHaveBeenCalledWith('dorian');
});

test('shows the hint of the chosen scale', async () => {
  const props = { tonic: C, ontonic: vi.fn(), onscale: vi.fn() };
  const screen = await render(KeyControls, { ...props, scale: 'major' });

  await expect.element(screen.getByText('Major: bright and settled.')).toBeVisible();
  await screen.rerender({ ...props, scale: 'phrygian' });
  await expect
    .element(screen.getByText('Phrygian: minor, with a dark, tense second.'))
    .toBeVisible();
});

test('follows a key and scale set from outside', async () => {
  const props = { ontonic: vi.fn(), onscale: vi.fn() };
  const screen = await render(KeyControls, { ...props, tonic: C, scale: 'major' });

  await screen.rerender({ ...props, tonic: pitchClass(noteName('G')), scale: 'lydian' });
  await expect
    .element(screen.getByRole('combobox', { name: 'Key', exact: true }))
    .toHaveDisplayValue('G');
  await expect
    .element(screen.getByRole('combobox', { name: 'Scale', exact: true }))
    .toHaveDisplayValue('Lydian');
});

test('keeps the current choice when nothing is selected', async () => {
  const ontonic = vi.fn();
  const onscale = vi.fn();
  const screen = await render(KeyControls, { tonic: C, scale: 'major', ontonic, onscale });

  for (const name of ['Key', 'Scale']) {
    const select = screen
      .getByRole('combobox', { name, exact: true })
      .element() as HTMLSelectElement;

    select.selectedIndex = -1;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  expect(ontonic).toHaveBeenCalledWith(C);
  expect(onscale).toHaveBeenCalledWith('major');
});
