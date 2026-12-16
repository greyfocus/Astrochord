import { describe, expect, it } from 'vitest';

import { scaleChords } from './chords';
import { noteName, pitchClass, SEMITONES_PER_OCTAVE } from './notes';
import { SCALE_NAMES } from './scales';
import { PITCH_CLASSES, tonicOf } from './spelling';
import { chordTones } from './tones';
import { CHORD_KINDS } from './types';
import type { ChordKind, ScaleChord } from './types';

const tonesOf = (degree: number, kind: ChordKind) => {
  const chord = scaleChords(noteName('C'), 'major', kind)[degree - 1];

  if (chord === undefined) throw new Error('No such chord');

  return chordTones(chord).map(({ note, interval, semitones }) => [note, interval, semitones]);
};

describe('chordTones', () => {
  it('builds C from a root, a major third and a perfect fifth', () => {
    expect(tonesOf(1, 'triad')).toEqual([
      ['C', 'root', 0],
      ['E', 'major-third', 4],
      ['G', 'perfect-fifth', 7],
    ]);
  });

  it('builds Bdim with a minor third and a diminished fifth', () => {
    expect(tonesOf(7, 'triad')).toEqual([
      ['B', 'root', 0],
      ['D', 'minor-third', 3],
      ['F', 'diminished-fifth', 6],
    ]);
  });

  it('adds a minor seventh to G7', () => {
    expect(tonesOf(5, 'seventh').at(-1)).toEqual(['F', 'minor-seventh', 10]);
  });

  it('adds a major seventh to Cmaj7', () => {
    expect(tonesOf(1, 'seventh').at(-1)).toEqual(['B', 'major-seventh', 11]);
  });

  it('builds Bm7b5 from a minor third, a diminished fifth and a minor seventh', () => {
    expect(tonesOf(7, 'seventh').map(([note, interval]) => [note, interval])).toEqual([
      ['B', 'root'],
      ['D', 'minor-third'],
      ['F', 'diminished-fifth'],
      ['A', 'minor-seventh'],
    ]);
  });

  it('refuses a chord with more notes than its quality has intervals', () => {
    const [triad] = scaleChords(noteName('C'), 'major', 'triad');

    if (triad === undefined) throw new Error('No chord');

    const crowded = { ...triad, notes: [...triad.notes, noteName('B')] } as ScaleChord;

    expect(() => chordTones(crowded)).toThrow('3 intervals, not 4 notes');
  });

  it('refuses a chord with fewer notes than its quality has intervals', () => {
    const [seventh] = scaleChords(noteName('C'), 'major', 'seventh');

    if (seventh === undefined) throw new Error('No chord');

    const short = { ...seventh, notes: seventh.notes.slice(0, 3) } as unknown as ScaleChord;

    expect(() => chordTones(short)).toThrow('4 intervals, not 3 notes');
  });

  it.each(SCALE_NAMES.flatMap((scale) => CHORD_KINDS.map((kind) => [scale, kind] as const)))(
    'matches every chord of %s in every tonic, as %ss',
    (scale, kind) => {
      for (const pc of PITCH_CLASSES) {
        for (const chord of scaleChords(tonicOf(pc, scale), scale, kind)) {
          const root = pitchClass(chord.notes[0]);
          const tones = chordTones(chord);

          expect(tones.map((tone) => tone.note)).toEqual(chord.notes);
          expect(tones.map((tone) => tone.semitones)).toEqual(
            chord.notes.map(
              (note) => (pitchClass(note) - root + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE,
            ),
          );
        }
      }
    },
  );
});
