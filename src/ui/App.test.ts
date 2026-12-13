import { render } from 'vitest-browser-svelte';
import { expect, test, vi } from 'vitest';
import { DEFAULT_TEMPO, STEPS_PER_BAR, secondsPerStep } from '$core/time';
import { START_DELAY } from '$playback/player';
import { Am, C, G, pitchesOf, rig as playbackRig, TEST_SOUND } from '$playback/fake-engine';
import type { AudioRig } from './audio-link.svelte.js';
import App from './App.svelte';

function setup() {
  const fake = playbackRig();
  const wake = vi.fn();
  const rig: AudioRig = { player: fake.player, sound: TEST_SOUND, wake };
  const connectAudio = vi.fn(() => Promise.resolve(rig));

  return { ...fake, wake, connectAudio };
}

async function tapChord(screen: Awaited<ReturnType<typeof render>>, label: string) {
  await screen.getByRole('button', { name: label }).click();
}

test('shows the name, the key and every chord', async () => {
  const screen = await render(App, { connectAudio: setup().connectAudio });

  await expect.element(screen.getByRole('heading', { level: 1, name: 'Astrochord' })).toBeVisible();
  await expect.element(screen.getByText('C major · 96 BPM')).toBeVisible();
  await expect
    .element(
      screen.getByText(
        "Roman numerals count the chord's step in the key: I is home; capitals are major, small letters minor, ° diminished.",
      ),
    )
    .toBeVisible();

  for (const label of [
    'C · I',
    'Dm · ii',
    'Em · iii',
    'F · IV',
    'G · V',
    'Am · vi',
    'Bdim · vii°',
  ]) {
    await expect.element(screen.getByRole('button', { name: label })).toBeVisible();
  }

  await expect
    .element(screen.getByText('Tap a chord to hear it and add it to your progression.'))
    .toBeVisible();
  await expect.element(screen.getByText('Sound starts with your first tap.')).toBeVisible();
  await expect.element(screen.getByText('Tap a chord to start.')).toBeVisible();
});

test('tapping a chord adds it, plays it and turns the sound on', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio });

  await expect.element(screen.getByText('Sound starts with your first tap.')).toBeVisible();
  await tapChord(screen, 'Am · vi');

  await expect.element(screen.getByText('Sound on.')).toBeVisible();
  await expect.element(screen.getByRole('listitem')).toHaveTextContent('Am · vi ×');
  expect(s.engine.played.map((n) => n.pitch).sort((a, b) => a - b)).toEqual(pitchesOf(Am));
});

test('eight chords fill the progression', async () => {
  const screen = await render(App, { connectAudio: setup().connectAudio });

  for (let i = 0; i < 8; i += 1) await tapChord(screen, 'C · I');

  await expect.element(screen.getByText('Eight chords is the most.')).toBeVisible();
  await expect.element(screen.getByRole('button', { name: 'G · V' })).toBeDisabled();
});

test('Play is disabled until there is a chord, then toggles with Stop', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio });

  await expect.element(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
  await tapChord(screen, 'C · I');
  await screen.getByRole('button', { name: 'Play' }).click();
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
  expect(s.player.isPlaying()).toBe(true);
  await screen.getByRole('button', { name: 'Stop' }).click();
  await expect.element(screen.getByRole('button', { name: 'Play' })).toBeVisible();
  expect(s.player.isPlaying()).toBe(false);
});

test('Remove deletes the right chip and Clear stops and empties', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio });

  await tapChord(screen, 'C · I');
  await tapChord(screen, 'F · IV');
  await tapChord(screen, 'G · V');
  await screen.getByRole('button', { name: 'Remove F, chord 2' }).click();
  await expect.element(screen.getByRole('listitem').nth(1)).toHaveTextContent('G · V ×');
  await screen.getByRole('button', { name: 'Play' }).click();
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
  await screen.getByRole('button', { name: 'Clear' }).click();
  await expect.element(screen.getByText('Tap a chord to start.')).toBeVisible();
  await expect.element(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
  expect(s.player.isPlaying()).toBe(false);
});

test('a failing connect still lets the progression grow', async () => {
  const connectAudio = vi.fn(() => Promise.reject(new Error('no audio')));
  const screen = await render(App, { connectAudio });

  await tapChord(screen, 'C · I');
  await screen.getByRole('button', { name: 'Play' }).click();

  await expect
    .element(screen.getByText("Sound couldn't start. You can still build a progression."))
    .toBeVisible();
  await expect.element(screen.getByRole('listitem')).toHaveTextContent('C · I ×');
  await expect.element(screen.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('every tap after the first wakes the rig once', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio });

  await tapChord(screen, 'C · I');
  await expect.element(screen.getByText('Sound on.')).toBeVisible();
  expect(s.wake).not.toHaveBeenCalled();
  await tapChord(screen, 'F · IV');
  expect(s.wake).toHaveBeenCalledTimes(1);
  await screen.getByRole('button', { name: 'Play' }).click();
  expect(s.wake).toHaveBeenCalledTimes(2);
  expect(s.connectAudio).toHaveBeenCalledOnce();
});

test('while playing, a tapped chord previews after the sequence is swapped', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio });

  await tapChord(screen, 'C · I');
  await screen.getByRole('button', { name: 'Play' }).click();
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
  await tapChord(screen, 'G · V');
  await vi.waitFor(() => {
    expect(s.sounding(0.06)).toEqual(expect.arrayContaining([...pitchesOf(G)]));
  });
  expect(s.sounding(0.06)).toEqual(expect.arrayContaining([...pitchesOf(C)]));
});

test('taps before the rig resolves add chords but preview only the last', async () => {
  const s = setup();
  let open: (rig: AudioRig) => void = () => undefined;
  const rig: AudioRig = { player: s.player, sound: TEST_SOUND, wake: s.wake };
  const connectAudio = vi.fn(() => new Promise<AudioRig>((resolve) => (open = resolve)));
  const screen = await render(App, { connectAudio });

  await tapChord(screen, 'C · I');
  await tapChord(screen, 'F · IV');
  await tapChord(screen, 'G · V');
  await expect.element(screen.getByRole('listitem')).toHaveLength(3);
  expect(s.engine.played).toHaveLength(0);
  await expect.element(screen.getByText('Starting sound…')).toBeVisible();
  open(rig);
  await expect.element(screen.getByText('Sound on.')).toBeVisible();
  await vi.waitFor(() => {
    expect(s.engine.played.map((n) => n.pitch).sort((a, b) => a - b)).toEqual(pitchesOf(G));
  });
});

test('removing the last chord while playing puts the button back on Play', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio });

  await tapChord(screen, 'C · I');
  await screen.getByRole('button', { name: 'Play' }).click();
  await expect.element(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
  await screen.getByRole('button', { name: 'Remove C, chord 1' }).click();
  await expect.element(screen.getByRole('button', { name: 'Play' })).toBeVisible();
  expect(s.player.isPlaying()).toBe(false);
});

test('the chip under the playhead is marked while playing', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio });

  await tapChord(screen, 'C · I');
  await tapChord(screen, 'F · IV');
  await screen.getByRole('button', { name: 'Play' }).click();
  s.at(0.2);
  await expect.element(screen.getByRole('listitem').nth(0)).toHaveAttribute('aria-current', 'true');
  s.at(START_DELAY + secondsPerStep(DEFAULT_TEMPO) * STEPS_PER_BAR + 0.01);
  await expect.element(screen.getByRole('listitem').nth(1)).toHaveAttribute('aria-current', 'true');
});

test('Stop removes the highlight', async () => {
  const s = setup();
  const screen = await render(App, { connectAudio: s.connectAudio });

  await tapChord(screen, 'C · I');
  await screen.getByRole('button', { name: 'Play' }).click();
  s.at(0.2);
  await expect.element(screen.getByRole('listitem')).toHaveAttribute('aria-current', 'true');
  await screen.getByRole('button', { name: 'Stop' }).click();
  await expect.element(screen.getByRole('listitem')).not.toHaveAttribute('aria-current');
});

test('Play stays on Play when the sound is not loaded', async () => {
  const fake = playbackRig({ loaded: false });
  const rig: AudioRig = { player: fake.player, sound: TEST_SOUND, wake: vi.fn() };
  const screen = await render(App, { connectAudio: () => Promise.resolve(rig) });

  await tapChord(screen, 'C · I');
  await expect.element(screen.getByText('Sound on.')).toBeVisible();
  const play = vi.spyOn(fake.player, 'play');

  await screen.getByRole('button', { name: 'Play' }).click();
  await vi.waitFor(() => {
    expect(play).toHaveReturnedWith('not-loaded');
  });
  await expect.element(screen.getByRole('button', { name: 'Play' })).toBeVisible();
  expect(fake.player.isPlaying()).toBe(false);
});
