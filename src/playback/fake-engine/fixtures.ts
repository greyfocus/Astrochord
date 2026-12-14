import { arrangePreview, arrangeProgression } from '$core/arrangement';
import type { Sequence } from '$core/arrangement';
import { noteName, scaleChords } from '$core/theory';
import type { Degree, Midi, ScaleChord } from '$core/theory';
import { DEFAULT_METER, MS_PER_SECOND, seconds } from '$core/time';
import type { Meter } from '$core/time';
import { voiceProgression } from '$core/voicing';
import type { VoicedNote } from '$core/voicing';
import { Player, TICK_INTERVAL_MS } from '$playback/player';

import { ManualClock, ManualTicker, TEST_SOUND } from './doubles';
import { FakeSoundEngine } from './fake-engine';

const byDegree = Object.fromEntries(
  scaleChords(noteName('C'), 'major', 'triad').map((triad) => [triad.degree, triad]),
) as Record<Degree, ScaleChord>;

function chordOf(degree: Degree): ScaleChord {
  return byDegree[degree];
}

/** The chords voiced as the page voices them for now: close, without voice leading. */
function voiced(chords: readonly ScaleChord[]): readonly (readonly VoicedNote[])[] {
  return voiceProgression(chords, {
    style: 'close',
    voiceLeading: false,
    range: TEST_SOUND.range,
  });
}

/** A loop of one block chord per bar, in the given meter. */
export function loopIn(meter: Meter, ...degrees: Degree[]): Sequence {
  const chords = degrees.map(chordOf);

  return arrangeProgression({
    chords,
    voicings: voiced(chords),
    meter,
    chordPart: { sound: TEST_SOUND, pattern: 'block' },
    arp: null,
  });
}

export function loop(...degrees: Degree[]): Sequence {
  return loopIn(DEFAULT_METER, ...degrees);
}

export function tap(degree: Degree): Sequence {
  return arrangePreview({
    notes: voiced([chordOf(degree)]).flat(),
    sound: TEST_SOUND,
    meter: DEFAULT_METER,
  });
}

export function pitchesOf(degree: Degree): readonly Midi[] {
  return tap(degree)
    .events.map((e) => e.pitch)
    .sort((a, b) => a - b);
}

const TICK_SECONDS = TICK_INTERVAL_MS / MS_PER_SECOND;

export const C = 1;
export const G = 5;
export const Am = 6;

export function rig(options: { loaded?: boolean } = {}) {
  const engine = new FakeSoundEngine([TEST_SOUND], options);
  const clock = new ManualClock();
  const ticker = new ManualTicker();
  const player = new Player({ engine, clock, ticker });

  function at(time: number): void {
    clock.time = seconds(time);
  }

  function tickAt(time: number): void {
    at(time);
    ticker.tick();
  }

  /** Ticks every tick interval from `from` to `to`, as the interval ticker would. */
  function tickThrough(from: number, to: number): void {
    const count = Math.round((to - from) / TICK_SECONDS);

    for (let i = 0; i <= count; i += 1) tickAt(from + i * TICK_SECONDS);
  }

  function sounding(time: number): readonly Midi[] {
    return engine.soundingAt(seconds(time));
  }

  return { engine, ticker, player, at, tickAt, tickThrough, sounding };
}
