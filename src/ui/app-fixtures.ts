import { expect, vi } from 'vitest';
import type { SoundCatalogue } from '$core/arrangement';
import { noteName, scaleChords } from '$core/theory';
import type { Degree, Midi } from '$core/theory';
import { DEFAULT_METER, DEFAULT_TEMPO, secondsPerStep, stepsPerBar } from '$core/time';
import { voiceProgression } from '$core/voicing';
import type { VoicedChord } from '$core/voicing';
import { START_DELAY } from '$playback/player';
import { DEFAULT_STATE, STORAGE_KEY } from '$state/saved';
import type { KeyValueStore } from '$state/saved';
import { TEST_SOUND, TEST_SOUND_2, rig as playbackRig } from '$playback/fake-engine';
import { render } from 'vitest-browser-svelte';
import type { AudioRig, ConnectAudio } from './audio-link.svelte.js';
import App from './App.svelte';
import { AudioLink } from './audio-link.svelte.js';
import { Conductor } from './conductor.svelte.js';
import { Studio } from './studio.svelte.js';

/** The test catalogue: the chord part's sound is also the fallback, the arpeggiator has its own. */
export const TEST_CATALOGUE: SoundCatalogue = {
  sounds: [TEST_SOUND, TEST_SOUND_2],
  defaults: { chords: TEST_SOUND.id, arp: TEST_SOUND_2.id },
  fallback: TEST_SOUND.id,
};

/** A wake that reports an alive context. */
export function aliveWake() {
  return vi.fn(() => Promise.resolve(true));
}

export function rigOf(fake: Pick<AudioRig, 'player' | 'engine'>, wake = aliveWake()): AudioRig {
  return {
    player: fake.player,
    engine: fake.engine,
    wake,
    close: vi.fn(),
    running: () => true,
    onRunningChange: () => undefined,
  };
}

export function setup() {
  const fake = playbackRig();
  const wake = aliveWake();
  const rig = rigOf(fake, wake);
  const connectAudio = vi.fn(() => Promise.resolve(rig));

  return { ...fake, wake, connectAudio };
}

export async function tapChord(screen: Screen, label: string): Promise<void> {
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

/** Renders the page with the test catalogue. */
export function renderApp(props: { connectAudio: ConnectAudio; store: KeyValueStore | null }) {
  return render(App, { catalogue: TEST_CATALOGUE, ...props });
}

export const BAR = secondsPerStep(DEFAULT_TEMPO) * stepsPerBar(DEFAULT_METER);
const INTO_BAR = 0.05;

export const IN_BAR_2 = START_DELAY + BAR + INTO_BAR;

export const chip = (screen: Screen, name: string) =>
  screen.getByRole('button', { name, exact: true });

/** The sorted pitches of a chord voiced close on its own: a loop's first chord as the page plays it (a first voicing never depends on voice leading). */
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

/** The sorted pitches of chord `index` of the progression, voice-led as the page plays it. */
export function ledPitches(chords: readonly VoicedChord[], index: number): Midi[] {
  const voicing = voiceProgression(chords, {
    style: 'close',
    voiceLeading: true,
    range: TEST_SOUND.range,
  })[index];

  if (voicing === undefined) throw new Error('no chord');

  return voicing.map((n) => n.pitch).sort((x, y) => x - y);
}

/** The C major triads with these degrees, in order. */
export function triads(...degrees: Degree[]): VoicedChord[] {
  const all = scaleChords(noteName('C'), 'major', 'triad');

  return degrees.map((degree) => {
    const found = all.find((c) => c.degree === degree);

    if (found === undefined) throw new RangeError(`No triad on degree ${String(degree)}`);

    return found;
  });
}

/** A conductor over a two-chord studio, already playing. */
export async function playing() {
  const s = setup();
  const studio = new Studio(
    {
      ...DEFAULT_STATE,
      progression: [
        { degree: 1, borrowed: false, seventh: false },
        { degree: 5, borrowed: false, seventh: false },
      ],
    },
    vi.fn(),
    TEST_CATALOGUE,
  );
  const conductor = new Conductor(new AudioLink(s.connectAudio), studio);

  conductor.toggle();
  await vi.waitFor(() => {
    expect(s.player.isPlaying()).toBe(true);
  });

  return { s, studio, conductor };
}

/** Lets every pending microtask and timer-free continuation run. */
export const settle = () => new Promise((resolve) => setTimeout(resolve));

/** The chips of the progression, apart from the lists of the views below it. */
export const progression = (screen: Screen) =>
  screen.getByLabelText('Your progression').getByRole('listitem');
