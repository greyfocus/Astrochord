import { render } from 'vitest-browser-svelte';
import { expect, test } from 'vitest';
import { SAVE_VERSION, STORAGE_KEY } from '$state/saved';
import { memoryStore, setup } from './app-fixtures';
import App from './App.svelte';

const RECORD = {
  version: SAVE_VERSION,
  tonic: 10,
  scale: 'minor',
  meter: '3/4',
  tempo: 120,
  chordKind: 'triad',
  progression: [
    { degree: 1, borrowed: false, seventh: false },
    { degree: 5, borrowed: false, seventh: false },
  ],
};

test('opens with the saved key, tempo, meter and chords', async () => {
  const store = memoryStore(RECORD);
  const screen = await render(App, { connectAudio: setup().connectAudio, store });

  await expect.element(screen.getByText('B♭ natural minor · 120 BPM · 3/4')).toBeVisible();
  await expect.element(screen.getByRole('listitem')).toHaveLength(2);
  await expect.element(screen.getByRole('listitem').nth(0)).toHaveTextContent('B♭m · i');
});

test('changing the tempo writes the store', async () => {
  const store = memoryStore(RECORD);
  const screen = await render(App, { connectAudio: setup().connectAudio, store });
  const slider = screen.getByRole('slider', { name: 'Tempo' }).element() as HTMLInputElement;

  slider.value = '100';
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  slider.dispatchEvent(new Event('change', { bubbles: true }));
  await expect.element(screen.getByText('B♭ natural minor · 100 BPM · 3/4')).toBeVisible();
  expect(JSON.parse(store.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({ tempo: 100 });
});

test('changing key, scale and meter updates the header', async () => {
  const screen = await render(App, { connectAudio: setup().connectAudio, store: null });

  await screen.getByRole('combobox', { name: 'Key', exact: true }).selectOptions('E♭');
  await screen.getByRole('combobox', { name: 'Scale', exact: true }).selectOptions('Lydian');
  await screen.getByRole('button', { name: '6/8' }).click();
  await expect.element(screen.getByText('E♭ lydian · 96 BPM · 6/8')).toBeVisible();
});

test('works without a store', async () => {
  const screen = await render(App, { connectAudio: setup().connectAudio, store: null });

  await expect.element(screen.getByText('C major · 96 BPM · 4/4')).toBeVisible();
});
