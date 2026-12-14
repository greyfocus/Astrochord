import { describe, expect, it } from 'vitest';

import { noteName } from '$core/theory';
import type { ChordKind, ScaleName } from '$core/theory';

import { borrowedDegrees, parallelScale } from './borrowed';
import { palette } from './palette';

const row = (tonic: string, scale: ScaleName, kind: ChordKind) =>
  palette({ tonic: noteName(tonic), scale }, kind).borrowed;
const symbols = (tonic: string, scale: ScaleName, kind: ChordKind) =>
  row(tonic, scale, kind).map((c) => c.symbol);

describe('borrowed chords from C, triads', () => {
  it.each<[ScaleName, string[]]>([
    ['major', ['Eb', 'Fm', 'Ab', 'Bb']],
    ['lydian', ['Eb', 'Fm', 'Ab', 'Bb']],
    ['mixolydian', ['Eb', 'Fm', 'Ab']],
    ['minor', ['C', 'Dm', 'F', 'G']],
    ['dorian', ['C', 'G']],
    ['phrygian', ['C', 'Dm', 'F', 'G']],
  ])('has the symbols of %s', (scale, expected) => {
    expect(symbols('C', scale, 'triad')).toEqual(expected);
  });

  it('gives the Roman numerals of the major row', () => {
    expect(row('C', 'major', 'triad').map((c) => c.roman)).toEqual(['♭III', 'iv', '♭VI', '♭VII']);
  });
});

describe('borrowed chords as sevenths', () => {
  it.each<[ScaleName, string[]]>([
    ['major', ['Ebmaj7', 'Fm7', 'Abmaj7', 'Bb7']],
    ['dorian', ['Cmaj7', 'G7']],
    ['mixolydian', ['Ebmaj7', 'Fm7', 'Abmaj7']],
  ])('has the symbols of %s', (scale, expected) => {
    expect(symbols('C', scale, 'seventh')).toEqual(expected);
  });
});

describe('borrowed chords in D flat major', () => {
  it('spells with double flats where theory needs them', () => {
    expect(symbols('Db', 'major', 'triad')).toEqual(['Fb', 'Gbm', 'Bbb', 'Cb']);
    expect(row('Db', 'major', 'triad').map((c) => c.roman)).toEqual(['♭III', 'iv', '♭VI', '♭VII']);
  });
});

describe('borrowed refs', () => {
  const scales: ScaleName[] = ['major', 'lydian', 'mixolydian', 'minor', 'dorian', 'phrygian'];
  const kinds: ChordKind[] = ['triad', 'seventh'];

  it.each(scales.flatMap((scale) => kinds.map((kind): [ScaleName, ChordKind] => [scale, kind])))(
    'marks every chord of %s as borrowed at its degree (%s)',
    (scale, kind) => {
      expect(row('C', scale, kind).map((c) => c.ref)).toEqual(
        borrowedDegrees(scale).map((degree) => ({
          degree,
          borrowed: true,
          seventh: kind === 'seventh',
        })),
      );
    },
  );
});

describe('borrowedDegrees and parallelScale', () => {
  it('lists the degrees of each scale', () => {
    expect(borrowedDegrees('dorian')).toEqual([1, 5]);
    expect(borrowedDegrees('mixolydian')).toEqual([3, 4, 6]);
  });

  it('names the parallel scale', () => {
    expect(parallelScale('lydian')).toBe('minor');
    expect(parallelScale('phrygian')).toBe('major');
  });
});
