import { describe, expect, it } from 'vitest';

import { PITCH_CLASSES, SCALE_NAMES, midi, noteName, scaleChords, tonicOf } from '$core/theory';
import type { ChordKind, Degree, MidiRange, ScaleChord, ScaleName } from '$core/theory';

import { VOICING_STYLES, voiceProgression } from '.';
import { movement, nearest, noNextVoicing } from './lead';
import type { RawNote } from './close';
import type { VoicingStyle } from '.';

const wide: MidiRange = { low: midi(36), high: midi(96) };
const OCTAVE = 12;

function chordsOf(
  tonic: string,
  scale: ScaleName,
  kind: ChordKind,
  degrees: readonly Degree[],
): readonly ScaleChord[] {
  const all = scaleChords(noteName(tonic), scale, kind);

  return degrees.map((d) => {
    const found = all.find((c) => c.degree === d);

    if (found === undefined) throw new Error(`No chord on degree ${String(d)}`);

    return found;
  });
}

function pitches(
  chords: readonly ScaleChord[],
  style: VoicingStyle,
  voiceLeading: boolean,
  range: MidiRange = wide,
): readonly (readonly number[])[] {
  return voiceProgression(chords, { style, voiceLeading, range }).map((v) => v.map((n) => n.pitch));
}

const cMajor = (kind: ChordKind, degrees: readonly Degree[]): readonly ScaleChord[] =>
  chordsOf('C', 'major', kind, degrees);

describe('voiceProgression without voice leading', () => {
  it('voices close with the root in octave 3', () => {
    expect(pitches(cMajor('triad', [1, 4, 5]), 'close', false)).toEqual([
      [60, 64, 67],
      [65, 69, 72],
      [67, 71, 74],
    ]);
  });

  it('raises the second-lowest note for open', () => {
    expect(pitches(cMajor('triad', [1]), 'open', false)).toEqual([[60, 67, 76]]);
    expect(pitches(cMajor('seventh', [1]), 'open', false)).toEqual([[60, 67, 71, 76]]);
  });

  it('puts the root alone an octave below for spread', () => {
    expect(pitches(cMajor('triad', [1]), 'spread', false)).toEqual([[48, 60, 64, 67]]);
    expect(pitches(cMajor('seventh', [1]), 'spread', false)).toEqual([[48, 60, 64, 67, 71]]);
  });
});

describe('voiceProgression with voice leading', () => {
  it('moves close voicings as little as possible', () => {
    expect(pitches(cMajor('triad', [1, 4, 5, 1]), 'close', true)).toEqual([
      [60, 64, 67],
      [60, 65, 69],
      [59, 62, 67],
      [60, 64, 67],
    ]);
  });

  it('lets a triad follow a seventh chord', () => {
    const chords = [...cMajor('triad', [1]), ...cMajor('seventh', [5])];

    expect(pitches(chords, 'close', true)).toEqual([
      [60, 64, 67],
      [59, 62, 65, 67],
    ]);
  });

  it('keeps open and spread voicings together', () => {
    expect(pitches(cMajor('triad', [1, 4]), 'open', true)).toEqual([
      [60, 67, 76],
      [60, 69, 77],
    ]);
    expect(pitches(cMajor('triad', [1, 4]), 'spread', true)).toEqual([
      [48, 60, 64, 67],
      [41, 60, 65, 69],
    ]);
  });

  it('spells notes after the key', () => {
    const [vii] = chordsOf('F#', 'major', 'triad', [7]);
    const [voicing] = voiceProgression([vii as ScaleChord], {
      style: 'close',
      voiceLeading: true,
      range: wide,
    });

    expect(voicing?.map((n) => n.name)).toEqual(['E#', 'G#', 'B']);
    expect(voicing?.map((n) => n.pitch)).toEqual([65, 68, 71]);
  });

  it('voices the first chord the same whatever follows', () => {
    const first = (rest: readonly Degree[]) => pitches(cMajor('triad', rest), 'close', true)[0];

    expect(first([1, 4, 5])).toEqual(first([1, 6, 4]));
  });

  it('throws when a later chord has no voicing in the range', () => {
    const tight = { low: midi(60), high: midi(67) };

    expect(() => pitches(cMajor('triad', [1, 4]), 'close', true, tight)).toThrow(RangeError);
  });

  it('names the range, and the drift only when a voicing fits the range', () => {
    const range = { low: midi(60), high: midi(67) };

    expect(noNextVoicing('F', range, false).message).toBe('No voicing of F fits 60 to 67');
    expect(noNextVoicing('F', range, true).message).toBe(
      'No voicing of F fits 60 to 67 within an octave of the first',
    );
    expect(() => pitches(cMajor('triad', [1, 4]), 'close', true, range)).toThrow(
      'No voicing of F fits 60 to 67',
    );
  });

  it('voices an empty progression as nothing', () => {
    expect(pitches([], 'close', true)).toEqual([]);
  });

  it('throws when the range is too narrow', () => {
    const narrow = { low: midi(60), high: midi(62) };

    for (const style of VOICING_STYLES) {
      expect(() => pitches(cMajor('triad', [1, 4]), style, true, narrow)).toThrow(RangeError);
    }
  });
});

const WALK: readonly Degree[] = [1, 4, 5, 6, 2, 7, 3, 1];
const CIRCLE: readonly Degree[] = [1, 4, 7, 3, 6, 2, 5, 1];
const RANGES: readonly MidiRange[] = [wide, { low: midi(48), high: midi(84) }];
const KINDS: readonly ChordKind[] = ['triad', 'seventh'];

function lowestUpper(voicing: readonly number[], style: VoicingStyle): number {
  return Math.min(...(style === 'spread' ? voicing.slice(1) : voicing));
}

const keys = SCALE_NAMES.flatMap((scale) => PITCH_CLASSES.map((pc) => [scale, pc] as const));
const WALKS = [WALK, [...CIRCLE, ...CIRCLE]];

interface Case {
  readonly chords: readonly ScaleChord[];
  readonly style: VoicingStyle;
  readonly label: string;
}

const cases: readonly Case[] = keys.flatMap(([scale, pc]) =>
  KINDS.flatMap((kind) =>
    VOICING_STYLES.flatMap((style) =>
      WALKS.map((degrees) => {
        const tonic = tonicOf(pc, scale);

        return {
          chords: chordsOf(tonic, scale, kind, degrees),
          style,
          label: `${tonic} ${scale} ${kind} ${style}`,
        };
      }),
    ),
  ),
);

function expectStable(
  voicings: readonly (readonly number[])[],
  style: VoicingStyle,
  range: MidiRange,
  label: string,
): void {
  const anchor = lowestUpper(voicings[0] ?? [], style);

  for (const voicing of voicings) {
    expect(Math.min(...voicing), label).toBeGreaterThanOrEqual(range.low);
    expect(Math.max(...voicing), label).toBeLessThanOrEqual(range.high);
    expect(Math.abs(lowestUpper(voicing, style) - anchor), label).toBeLessThanOrEqual(OCTAVE);
  }
}

describe('voiceProgression in every key', () => {
  it.each(RANGES.map((range) => [range.low, range] as const))(
    'stays in the range without voice leading (range from %i)',
    (_low, range) => {
      for (const { chords, style, label } of cases) {
        for (const voicing of pitches(chords, style, false, range)) {
          expect(Math.min(...voicing), label).toBeGreaterThanOrEqual(range.low);
          expect(Math.max(...voicing), label).toBeLessThanOrEqual(range.high);
        }
      }
    },
  );

  it.each(RANGES.map((range) => [range.low, range] as const))(
    'stays in the range and does not drift (range from %i)',
    (_low, range) => {
      for (const { chords, style, label } of cases) {
        expectStable(pitches(chords, style, true, range), style, range, label);
      }
    },
  );
});

const note = (name: string, pitch: number): RawNote => ({ name: noteName(name), pitch });

describe('movement', () => {
  it('counts every note of either chord, so a seventh costs more than a triad', () => {
    const triad = [note('C', 60), note('E', 64), note('G', 67)];
    const seventh = [note('G', 55), note('B', 59), note('D', 62), note('F', 65)];

    expect(movement(triad, seventh)).toBe(movement(seventh, triad));
    expect(movement(triad, seventh)).toBe(13);
  });
});

describe('nearest', () => {
  it('takes the lower voicing when two cost the same', () => {
    const previous = { notes: [note('C', 60)], upper: [note('C', 60)] };
    const below = { notes: [note('C', 55)], upper: [note('C', 55)] };
    const above = { notes: [note('C', 65)], upper: [note('C', 65)] };

    expect(nearest([above, below], previous)).toBe(below);
    expect(nearest([below, above], previous)).toBe(below);
  });

  it('breaks a spread tie on the upper notes, not the shared bass', () => {
    const previous = { notes: [note('C', 60)], upper: [note('C', 60)] };
    const bass = note('C', 48);
    const lower = { notes: [bass, note('C', 55)], upper: [note('C', 55)] };
    const higher = { notes: [bass, note('C', 65)], upper: [note('C', 65)] };

    expect(nearest([higher, lower], previous)).toBe(lower);
  });

  it('has nothing to choose from when there are no shapes', () => {
    expect(nearest([], { notes: [], upper: [] })).toBeUndefined();
  });
});
