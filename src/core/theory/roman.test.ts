import { describe, expect, it } from 'vitest';

import { scaleChords } from './chords';
import { noteName } from './notes';
import type { ScaleName } from './scales';
import type { ChordKind } from './types';

const romans = (tonic: string, scale: ScaleName, kind: ChordKind) =>
  scaleChords(noteName(tonic), scale, kind).map((c) => c.roman);

describe('Roman numerals', () => {
  it.each<[ScaleName, ChordKind, string[]]>([
    ['major', 'triad', ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']],
    ['major', 'seventh', ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7']],
    ['minor', 'triad', ['i', 'ii°', '♭III', 'iv', 'v', '♭VI', '♭VII']],
    ['dorian', 'triad', ['i', 'ii', '♭III', 'IV', 'v', 'vi°', '♭VII']],
    ['lydian', 'triad', ['I', 'II', 'iii', '♯iv°', 'V', 'vi', 'vii']],
    ['phrygian', 'triad', ['i', '♭II', '♭III', 'iv', 'v°', '♭VI', '♭vii']],
    ['minor', 'seventh', ['i7', 'iiø7', '♭IIImaj7', 'iv7', 'v7', '♭VImaj7', '♭VII7']],
  ])('from C in %s as %s', (scale, kind, expected) => {
    expect(romans('C', scale, kind)).toEqual(expected);
  });

  it('compares across the octave boundary: C flat in D flat minor is ♭VII', () => {
    const vii = scaleChords(noteName('Db'), 'minor', 'triad')[6];

    expect(vii?.symbol).toBe('Cb');
    expect(vii?.roman).toBe('♭VII');
  });

  it('compares across the octave boundary: B sharp in F sharp lydian is ♯iv°', () => {
    const iv = scaleChords(noteName('F#'), 'lydian', 'triad')[3];

    expect(iv?.symbol).toBe('B#dim');
    expect(iv?.roman).toBe('♯iv°');
  });
});
