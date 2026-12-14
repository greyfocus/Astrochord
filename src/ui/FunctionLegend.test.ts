import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import FunctionLegend from './FunctionLegend.svelte';

test('explains the three harmonic functions', async () => {
  const screen = await render(FunctionLegend);

  await expect.element(screen.getByText('Tonic: home, stable and resolved.')).toBeVisible();
  await expect.element(screen.getByText('Subdominant: moving away from home.')).toBeVisible();
  await expect
    .element(screen.getByText('Dominant: tension that wants to resolve home.'))
    .toBeVisible();
});

test('each swatch is filled with its function colour', async () => {
  document.documentElement.style.setProperty('--tonic', 'rgb(94, 201, 143)');
  document.documentElement.style.setProperty('--subdominant', 'rgb(232, 194, 90)');
  document.documentElement.style.setProperty('--dominant', 'rgb(240, 122, 122)');

  const screen = await render(FunctionLegend);
  const swatches = [...screen.container.querySelectorAll('.swatch')];

  expect(swatches.map((s) => s.getAttribute('data-function'))).toEqual([
    'tonic',
    'subdominant',
    'dominant',
  ]);
  expect(swatches.map((s) => getComputedStyle(s).backgroundColor)).toEqual([
    'rgb(94, 201, 143)',
    'rgb(232, 194, 90)',
    'rgb(240, 122, 122)',
  ]);
});
