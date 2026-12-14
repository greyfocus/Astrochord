import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import { memoryStore, setup, tapChord } from './app-fixtures';
import App from './App.svelte';

const TONIC = 'rgb(94, 201, 143)';
const DOMINANT = 'rgb(240, 122, 122)';

test('chords and legend swatches take their colour from the function', async () => {
  const screen = await render(App, { connectAudio: setup().connectAudio, store: memoryStore() });
  const border = (label: string) =>
    getComputedStyle(screen.getByRole('button', { name: label, exact: true }).element())
      .borderLeftColor;

  await tapChord(screen, 'C · I');
  expect(border('C · I')).toBe(TONIC);
  expect(border('G · V')).toBe(DOMINANT);
  expect(border('C · I, chord 1')).toBe(TONIC);

  const swatches = [...screen.container.querySelectorAll('.swatch')];

  expect(getComputedStyle(swatches[0] as Element).backgroundColor).toBe(TONIC);
  expect(getComputedStyle(swatches[2] as Element).backgroundColor).toBe(DOMINANT);
});
