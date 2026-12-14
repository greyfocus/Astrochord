import { describe, expect, it } from 'vitest';

import {
  CHORD_KINDS,
  PITCH_CLASSES,
  SCALE_NAMES,
  displayName,
  noteName,
  tonicOf,
} from '$core/theory';
import type { ScaleName } from '$core/theory';

import { normaliseRef } from './borrowed';
import { palette, resolveChord } from './palette';
import type { ChordRef } from './types';

const key = (tonic: string, scale: ScaleName) => ({ tonic: noteName(tonic), scale });
const ref = (degree: ChordRef['degree'], borrowed: boolean): ChordRef => ({
  degree,
  borrowed,
  seventh: false,
});

describe('palette', () => {
  it('lists the diatonic triads with their functions', () => {
    const { diatonic } = palette(key('C', 'major'), 'triad');

    expect(diatonic.map((c) => c.symbol)).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
    expect(diatonic.map((c) => c.harmonicFunction)).toEqual([
      'tonic',
      'subdominant',
      'tonic',
      'subdominant',
      'dominant',
      'tonic',
      'dominant',
    ]);
    expect(diatonic.every((c) => !c.ref.borrowed && !c.ref.seventh)).toBe(true);
  });

  it('marks sevenths in refs', () => {
    const { diatonic, borrowed } = palette(key('C', 'major'), 'seventh');

    expect([...diatonic, ...borrowed].every((c) => c.ref.seventh)).toBe(true);
    expect(borrowed.map((c) => c.symbol)).toEqual(['Ebmaj7', 'Fm7', 'Abmaj7', 'Bb7']);
    expect(borrowed.map((c) => c.harmonicFunction)).toEqual([
      'tonic',
      'subdominant',
      'subdominant',
      'subdominant',
    ]);
  });
});

describe('resolveChord', () => {
  it('reads a borrowed ref the scale already has as its own chord', () => {
    const chord = resolveChord(key('C', 'dorian'), ref(2, true));

    expect(chord.symbol).toBe('Dm');
    expect(chord.ref.borrowed).toBe(false);
  });

  it('reads the degree in the scale itself when the ref is not borrowed there', () => {
    const chord = resolveChord(key('C', 'minor'), ref(6, true));

    expect(chord.symbol).toBe('Ab');
    expect(chord.ref.borrowed).toBe(false);
  });

  it('reads a diatonic degree in the key', () => {
    expect(resolveChord(key('Bb', 'major'), ref(6, false)).symbol).toBe('Gm');
    expect(resolveChord(key('Bb', 'minor'), ref(6, false)).symbol).toBe('Gb');
  });

  it('reads a borrowed degree in the parallel scale', () => {
    expect(resolveChord(key('C', 'major'), ref(6, true)).symbol).toBe('Ab');
  });
});

describe('resolveChord with an invalid degree', () => {
  it('throws', () => {
    const invalid = { degree: 8, borrowed: false, seventh: false } as unknown as ChordRef;

    expect(() => resolveChord(key('C', 'major'), invalid)).toThrow('No chord at degree 8');
  });
});

describe('normaliseRef', () => {
  it('unborrows a degree outside the borrowed row', () => {
    expect(normaliseRef('minor', ref(6, true))).toEqual(ref(6, false));
  });

  it('returns the same object otherwise', () => {
    const borrowed = ref(5, true);

    expect(normaliseRef('minor', borrowed)).toBe(borrowed);
    const own = ref(6, false);

    expect(normaliseRef('minor', own)).toBe(own);
  });
});

function everyChord() {
  return SCALE_NAMES.flatMap((scale) =>
    PITCH_CLASSES.flatMap((pc) =>
      CHORD_KINDS.flatMap((kind) => {
        const { diatonic, borrowed } = palette({ tonic: tonicOf(pc, scale), scale }, kind);

        return [...diatonic, ...borrowed];
      }),
    ),
  );
}

describe('palette spelling', () => {
  it('shows no plain b or # in any symbol or Roman numeral', () => {
    for (const chord of everyChord()) {
      expect(displayName(chord.symbol), chord.symbol).not.toMatch(/[b#]/);
      expect(displayName(chord.roman), chord.roman).not.toMatch(/[b#]/);
    }
  });
});
