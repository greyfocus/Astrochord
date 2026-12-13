import { expect, test, vi } from 'vitest';
import { TEST_SOUND, rig as playbackRig } from '$playback/fake-engine';
import { AudioLink } from './audio-link.svelte.js';
import type { AudioRig } from './audio-link.svelte.js';

function makeRig() {
  const wake = vi.fn();
  const rig: AudioRig = { player: playbackRig().player, sound: TEST_SOUND, wake };

  return { rig, wake };
}

test('get calls connect before it returns', () => {
  const connect = vi.fn(() => new Promise<AudioRig>(() => undefined));
  const link = new AudioLink(connect);

  void link.get();

  expect(connect).toHaveBeenCalledOnce();
  expect(link.status).toBe('starting');
});

test('two gets connect once', async () => {
  const connect = vi.fn(() => Promise.resolve(makeRig().rig));
  const link = new AudioLink(connect);

  await Promise.all([link.get(), link.get()]);

  expect(connect).toHaveBeenCalledOnce();
  expect(link.status).toBe('on');
});

test('a rejecting connect fails the link and resolves null', async () => {
  const connect = vi.fn(() => Promise.reject(new Error('no audio')));
  const link = new AudioLink(connect);

  await expect(link.get()).resolves.toBeNull();
  expect(link.status).toBe('failed');
  await expect(link.get()).resolves.toBeNull();
  expect(connect).toHaveBeenCalledOnce();
});

test('a throwing connect fails the link too', async () => {
  const link = new AudioLink(() => {
    throw new Error('no AudioContext');
  });

  await expect(link.get()).resolves.toBeNull();
  expect(link.status).toBe('failed');
});

test('once connected, each get wakes the rig once, synchronously', async () => {
  const { rig, wake } = makeRig();
  const link = new AudioLink(() => Promise.resolve(rig));

  await link.get();

  expect(link.rig).toBe(rig);
  expect(wake).not.toHaveBeenCalled();

  const next = link.get();

  expect(wake).toHaveBeenCalledTimes(1);
  await expect(next).resolves.toBe(rig);
  void link.get();
  expect(wake).toHaveBeenCalledTimes(2);
});
