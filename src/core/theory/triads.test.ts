import { describe, expect, it } from 'vitest';

import { noteName } from './notes';
import { majorTriads, qualityOf, triadNotes } from './triads';

const triads = (tonic: string) => majorTriads(noteName(tonic));

describe('majorTriads in C major', () => {
  const c = triads('C');

  it('has the seven chord symbols', () => {
    expect(c.map((t) => t.symbol)).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
  });

  it('has the Roman numerals', () => {
    expect(c.map((t) => t.roman)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
  });

  it('has the qualities', () => {
    expect(c.map((t) => t.quality)).toEqual([
      'major',
      'minor',
      'minor',
      'major',
      'major',
      'minor',
      'diminished',
    ]);
  });

  it('numbers the degrees 1 to 7', () => {
    expect(c.map((t) => t.degree)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('lists the root first', () => {
    expect(c[4]?.notes).toEqual(['G', 'B', 'D']);
  });
});

describe('majorTriads in B flat major', () => {
  const bb = triads('Bb');

  it('has the seven chord symbols', () => {
    expect(bb.map((t) => t.symbol)).toEqual(['Bb', 'Cm', 'Dm', 'Eb', 'F', 'Gm', 'Adim']);
  });

  it('spells the IV chord with flats', () => {
    expect(bb[3]?.notes).toEqual(['Eb', 'G', 'Bb']);
  });
});

describe('majorTriads in F sharp major', () => {
  it('spells the diminished vii° with sharps', () => {
    const vii = triads('F#')[6];

    expect(vii?.symbol).toBe('E#dim');
    expect(vii?.notes).toEqual(['E#', 'G#', 'B']);
  });
});

describe('majorTriads in every major key', () => {
  const keys = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb'];

  it.each(keys)('gives seven well-formed triads in %s', (tonic) => {
    const result = triads(tonic);

    expect(result).toHaveLength(7);
    expect(result.map((t) => t.degree)).toEqual([1, 2, 3, 4, 5, 6, 7]);

    for (const t of result) {
      expect(['major', 'minor', 'diminished']).toContain(t.quality);
      expect(t.notes).toHaveLength(3);
    }
  });
});

describe('qualityOf', () => {
  it('rejects a quality that is not a triad quality', () => {
    expect(() => qualityOf('Augmented')).toThrow('Not a triad quality');
  });
});

describe('triadNotes', () => {
  it('rejects a chord that is not three notes', () => {
    expect(() => triadNotes(['C', 'E'])).toThrow('Not a triad');
    expect(() => triadNotes(['C', 'E', 'G', 'B'])).toThrow('Not a triad');
  });
});
