import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import App from './App.svelte';

test('App shows the name and the tagline', async () => {
  const screen = await render(App);

  await expect.element(screen.getByRole('heading', { level: 1, name: 'Astrochord' })).toBeVisible();
  await expect
    .element(screen.getByText('Chord progressions to play with. Coming soon.'))
    .toBeVisible();
});
