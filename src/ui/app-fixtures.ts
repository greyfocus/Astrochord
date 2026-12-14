import { vi } from 'vitest';
import type { Midi } from '$core/theory';
import { DEFAULT_METER, DEFAULT_TEMPO, secondsPerStep, stepsPerBar } from '$core/time';
import { voiceProgression } from '$core/voicing';
import type { VoicedChord } from '$core/voicing';
import { START_DELAY } from '$playback/player';
import { STORAGE_KEY } from '$state/saved';
import type { KeyValueStore } from '$state/saved';
import { TEST_SOUND, rig as playbackRig } from '$playback/fake-engine';
import type { render } from 'vitest-browser-svelte';
import type { AudioRig } from './audio-link.svelte.js';

export function rigOf(player: AudioRig['player'], wake = vi.fn()): AudioRig {
  return {
    player,
    sound: TEST_SOUND,
    wake,
    running: () => true,
    onRunningChange: () => undefined,
  };
}

export function setup() {
  const fake = playbackRig();
  const wake = vi.fn();
  const rig = rigOf(fake.player, wake);
  const connectAudio = vi.fn(() => Promise.resolve(rig));

  return { ...fake, wake, connectAudio };
}

export async function tapChord(
  screen: Awaited<ReturnType<typeof render>>,
  label: string,
): Promise<void> {
  await screen.getByRole('button', { name: label, exact: true }).click();
}

/** An in-memory store, so no test touches the real `localStorage`. */
export function memoryStore(record?: unknown): KeyValueStore {
  const items = new Map<string, string>();

  if (record !== undefined) items.set(STORAGE_KEY, JSON.stringify(record));

  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

export type Screen = Awaited<ReturnType<typeof render>>;

export const BAR = secondsPerStep(DEFAULT_TEMPO) * stepsPerBar(DEFAULT_METER);
const INTO_BAR = 0.05;

export const IN_BAR_2 = START_DELAY + BAR + INTO_BAR;

export const chip = (screen: Screen, name: string) =>
  screen.getByRole('button', { name, exact: true });

/** The sorted pitches of a chord voiced close, without voice leading, as the page plays it. */
export function chordPitches(chord: VoicedChord | undefined): Midi[] {
  if (chord === undefined) throw new Error('no chord');

  const voicing = voiceProgression([chord], {
    style: 'close',
    voiceLeading: false,
    range: TEST_SOUND.range,
  });

  return voicing
    .flat()
    .map((n) => n.pitch)
    .sort((x, y) => x - y);
}
