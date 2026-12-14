import { describe, expect, it } from 'vitest';

import { scaleChords } from './chords';
import { noteName } from './notes';
import { SCALE_NAMES } from './scales';
import type { ScaleName } from './scales';
import type { PitchClass } from './types';
import { PITCH_CLASSES, tonicOf } from './spelling';

const EXPECTED: Readonly<Record<ScaleName, readonly string[]>> = {
  major: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  minor: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'],
  dorian: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  phrygian: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'],
  lydian: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'],
  mixolydian: ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
};

describe('tonicOf', () => {
  it.each(SCALE_NAMES)('spells the 12 tonics of %s with the fewest accidentals', (scale) => {
    expect(PITCH_CLASSES.map((pc) => tonicOf(pc, scale))).toEqual(EXPECTED[scale]);
  });

  it('rejects a pitch class no note has', () => {
    expect(() => tonicOf(99 as PitchClass, 'major')).toThrow('No note name');
  });

  it('has twelve pitch classes', () => {
    expect(PITCH_CLASSES).toHaveLength(12);
  });
});

describe('the letters of every key', () => {
  const cases = SCALE_NAMES.flatMap((scale) =>
    PITCH_CLASSES.map((pc) => [scale, tonicOf(pc, scale)] as const),
  );

  it.each(cases)('uses seven different letters in %s from %s', (scale, tonic) => {
    const roots = scaleChords(noteName(tonic), scale, 'triad').map((c) => c.notes[0].charAt(0));

    expect(new Set(roots).size).toBe(7);
  });
});
