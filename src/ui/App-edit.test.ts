import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { DEFAULT_METER, DEFAULT_TEMPO, secondsPerStep, stepsPerBar } from '$core/time';
import { START_DELAY } from '$playback/player';
import { G, C, pitchesOf } from '$playback/fake-engine';
import { memoryStore, setup, tapChord } from './app-fixtures';
import App from './App.svelte';

const BAR = secondsPerStep(DEFAULT_TEMPO) * stepsPerBar(DEFAULT_METER);

test('while playing, a tapped chord joins the loop in the next bar', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio, store: memoryStore() });

  await tapChord(screen, 'C · I');
  await screen.getByRole('button', { name: 'Play' }).click();
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
  s.tickThrough(0, 0.2);
  await tapChord(screen, 'G · V');
  await expect.element(screen.getByRole('listitem')).toHaveLength(2);
  await vi.waitFor(() => {
    expect(s.sounding(0.3)).toEqual(expect.arrayContaining([...pitchesOf(G)]));
  });
  s.tickThrough(0.2, START_DELAY + BAR + 0.1);

  const bar2 = START_DELAY + BAR + 0.05;

  expect(s.sounding(bar2)).toEqual(expect.arrayContaining([...pitchesOf(G)]));
  expect(s.sounding(bar2)).not.toEqual(expect.arrayContaining([...pitchesOf(C)]));
  await expect.element(screen.getByRole('listitem').nth(1)).toHaveAttribute('aria-current', 'true');
});

test('removing the sounding chord while playing lets the next take its place', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio, store: memoryStore() });

  await tapChord(screen, 'C · I');
  await tapChord(screen, 'F · IV');
  await tapChord(screen, 'G · V');
  await screen.getByRole('button', { name: 'Play' }).click();
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
  s.tickThrough(0, START_DELAY + BAR + 0.1);
  await expect.element(screen.getByRole('listitem').nth(1)).toHaveAttribute('aria-current', 'true');
  await screen.getByRole('button', { name: 'Remove F, chord 2' }).click();
  s.tickThrough(START_DELAY + BAR + 0.1, START_DELAY + BAR + 0.3);
  expect(s.sounding(START_DELAY + BAR + 0.3)).toEqual(expect.arrayContaining([...pitchesOf(G)]));
  await expect.element(screen.getByRole('listitem')).toHaveLength(2);
  await expect.element(screen.getByRole('listitem').nth(1)).toHaveAttribute('aria-current', 'true');
  await expect.element(screen.getByRole('listitem').nth(1)).toHaveTextContent('G · V ×');
});
