import { mount } from 'svelte';
import { seconds } from '$core/time';
import type { ContextControls } from '$playback/audio-session';
import { controlContext, setPlaybackSession } from '$playback/audio-session';
import { Player, TICK_INTERVAL_MS, createIntervalTicker } from '$playback/player';
import App from '$ui/App.svelte';
import type { AudioRig, ConnectAudio } from '$ui/audio-link.svelte.js';

async function buildRig(context: AudioContext, controls: ContextControls): Promise<AudioRig> {
  const { createSynthEngine } = await import('$playback/synth-sounds');
  const engine = createSynthEngine({ context, output: context.destination });
  const sound = engine.sounds().find((s) => s.id === engine.defaultSound);

  if (sound === undefined) {
    throw new Error(`Missing sound: ${engine.defaultSound}`);
  }

  await engine.load(sound.id);

  const player = new Player({
    engine,
    clock: { now: () => seconds(context.currentTime) },
    ticker: createIntervalTicker(TICK_INTERVAL_MS),
  });

  return {
    player,
    sound,
    ...controls,
  };
}

const connectAudio: ConnectAudio = () => {
  setPlaybackSession(navigator);

  const context = new AudioContext({ latencyHint: 'interactive' });

  // The first resume is not awaited: one that stays pending or fails is retried on the next tap.
  return buildRig(context, controlContext(context));
};

const target = document.getElementById('app');

if (target === null) {
  throw new Error('Missing #app element');
}

function browserStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

mount(App, { target, props: { connectAudio, store: browserStore() } });
