import { describe, expect, it } from 'vitest';

import { functionOf } from './function';
import type { ChordRef } from './types';

const DEGREES = [1, 2, 3, 4, 5, 6, 7] as const;

const diatonic = (degree: ChordRef['degree']): ChordRef => ({
  degree,
  borrowed: false,
  seventh: false,
});
const borrowed = (degree: ChordRef['degree']): ChordRef => ({
  degree,
  borrowed: true,
  seventh: false,
});

describe('functionOf', () => {
  it("treats a borrowed ref outside the borrowed row as the scale's own chord", () => {
    expect(functionOf(borrowed(7), 'mixolydian')).toBe('dominant');
  });

  it('follows the degree for diatonic chords', () => {
    expect(DEGREES.map((d) => functionOf(diatonic(d), 'major'))).toEqual([
      'tonic',
      'subdominant',
      'tonic',
      'subdominant',
      'dominant',
      'tonic',
      'dominant',
    ]);
  });

  it('makes the chords borrowed from minor subdominant from degree 4 up', () => {
    expect(([3, 4, 6, 7] as const).map((d) => functionOf(borrowed(d), 'major'))).toEqual([
      'tonic',
      'subdominant',
      'subdominant',
      'subdominant',
    ]);
  });

  it('follows the degree for chords borrowed from major', () => {
    expect(([1, 2, 4, 5] as const).map((d) => functionOf(borrowed(d), 'minor'))).toEqual([
      'tonic',
      'subdominant',
      'subdominant',
      'dominant',
    ]);
  });
});
