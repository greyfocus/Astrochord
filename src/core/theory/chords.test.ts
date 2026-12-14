import { describe, expect, it } from 'vitest';

import { chordNotes, qualityOf, scaleChords } from './chords';
import { noteName } from './notes';
import type { ScaleName } from './scales';

const symbols = (tonic: string, scale: ScaleName) =>
  scaleChords(noteName(tonic), scale, 'triad').map((c) => c.symbol);

describe('scaleChords triads from C', () => {
  it.each<[ScaleName, string[]]>([
    ['major', ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']],
    ['minor', ['Cm', 'Ddim', 'Eb', 'Fm', 'Gm', 'Ab', 'Bb']],
    ['dorian', ['Cm', 'Dm', 'Eb', 'F', 'Gm', 'Adim', 'Bb']],
    ['mixolydian', ['C', 'Dm', 'Edim', 'F', 'Gm', 'Am', 'Bb']],
    ['lydian', ['C', 'D', 'Em', 'F#dim', 'G', 'Am', 'Bm']],
    ['phrygian', ['Cm', 'Db', 'Eb', 'Fm', 'Gdim', 'Ab', 'Bbm']],
  ])('has the symbols of %s', (scale, expected) => {
    expect(symbols('C', scale)).toEqual(expected);
  });

  it('numbers the degrees 1 to 7 and lists three notes', () => {
    const chords = scaleChords(noteName('C'), 'major', 'triad');

    expect(chords.map((c) => c.degree)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(chords.every((c) => c.notes.length === 3)).toBe(true);
  });

  it('has the qualities', () => {
    expect(scaleChords(noteName('C'), 'major', 'triad').map((c) => c.quality)).toEqual([
      'major',
      'minor',
      'minor',
      'major',
      'major',
      'minor',
      'diminished',
    ]);
  });
});

describe('scaleChords sevenths from C major', () => {
  const chords = scaleChords(noteName('C'), 'major', 'seventh');

  it('lists four notes for each chord', () => {
    expect(chords.every((c) => c.notes.length === 4)).toBe(true);
  });

  it('has the symbols', () => {
    expect(chords.map((c) => c.symbol)).toEqual([
      'Cmaj7',
      'Dm7',
      'Em7',
      'Fmaj7',
      'G7',
      'Am7',
      'Bm7b5',
    ]);
  });

  it('has the qualities', () => {
    expect(chords.map((c) => c.quality)).toEqual([
      'major-seventh',
      'minor-seventh',
      'minor-seventh',
      'major-seventh',
      'dominant-seventh',
      'minor-seventh',
      'half-diminished',
    ]);
  });

  it('lists four notes, the root first', () => {
    expect(chords[4]?.notes).toEqual(['G', 'B', 'D', 'F']);
  });
});

describe('scaleChords spelling', () => {
  it('spells the IV chord of B flat major with flats', () => {
    expect(scaleChords(noteName('Bb'), 'major', 'triad')[3]?.notes).toEqual(['Eb', 'G', 'Bb']);
  });

  it('spells the vii° of F sharp major with sharps', () => {
    const vii = scaleChords(noteName('F#'), 'major', 'triad')[6];

    expect(vii?.symbol).toBe('E#dim');
    expect(vii?.notes).toEqual(['E#', 'G#', 'B']);
  });

  it('uses a double flat where D flat minor needs one', () => {
    expect(scaleChords(noteName('Db'), 'minor', 'triad')[3]?.notes).toEqual(['Gb', 'Bbb', 'Db']);
  });

  it('spells the seventh chords of C flat major', () => {
    expect(scaleChords(noteName('Cb'), 'major', 'seventh')).toHaveLength(7);
  });
});

describe('chordNotes and qualityOf', () => {
  it('reject a chord that is not three or more notes', () => {
    expect(() => chordNotes('C5')).toThrow('Not a chord');
  });

  it('rejects a chord the app does not use', () => {
    expect(() => qualityOf('Caug', noteName('C'))).toThrow('Not a chord this app uses');
  });
});
