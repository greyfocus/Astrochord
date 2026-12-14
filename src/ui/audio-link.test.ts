import { expect, test, vi } from 'vitest';
import { rig as playbackRig } from '$playback/fake-engine';
import { AudioLink } from './audio-link.svelte.js';
import type { AudioRig } from './audio-link.svelte.js';

function playbackRigParts() {
  const { player, engine } = playbackRig();

  return { player, engine };
}

function makeRig() {
  const wake = vi.fn();
  let running = true;
  let listener: (running: boolean) => void = () => undefined;
  const rig: AudioRig = {
    ...playbackRigParts(),
    wake,
    running: () => running,
    onRunningChange: (next) => {
      listener = next;
    },
  };

  return {
    rig,
    wake,
    setRunning: (next: boolean) => {
      running = next;
      listener(next);
    },
    startRunning: (next: boolean) => {
      running = next;
    },
  };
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

test('the status follows the context: on, paused, on again', async () => {
  const { rig, setRunning } = makeRig();
  const link = new AudioLink(() => Promise.resolve(rig));

  await link.get();
  expect(link.status).toBe('on');
  setRunning(false);
  expect(link.status).toBe('paused');
  setRunning(true);
  expect(link.status).toBe('on');
});

test('a context that is not running when the rig resolves stays starting until a report', async () => {
  const { rig, startRunning, setRunning } = makeRig();

  startRunning(false);

  const link = new AudioLink(() => Promise.resolve(rig));

  await link.get();

  expect(link.status).toBe('starting');
  setRunning(false);
  expect(link.status).toBe('paused');
});

test('a context that is not running at first can turn on with the first report', async () => {
  const { rig, startRunning, setRunning } = makeRig();

  startRunning(false);

  const link = new AudioLink(() => Promise.resolve(rig));

  await link.get();
  setRunning(true);

  expect(link.status).toBe('on');
});
