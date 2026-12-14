import { vi } from 'vitest';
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
