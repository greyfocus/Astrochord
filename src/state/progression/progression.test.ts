import { describe, expect, it } from 'vitest';
import type { Degree } from '$core/theory';
import { addChord, isFull, MAX_CHORDS, removeChord, type Progression } from './progression';

const full: Progression = [1, 2, 3, 4, 5, 6, 7, 1];

describe('addChord', () => {
  it('appends without mutating its input', () => {
    const before: readonly Degree[] = Object.freeze([1, 4] as Degree[]);

    expect(addChord(before, 5)).toEqual([1, 4, 5]);
    expect(before).toEqual([1, 4]);
  });

  it('returns the same instance when the progression is full', () => {
    expect(addChord(full, 2)).toBe(full);
  });
});

describe('removeChord', () => {
  it('removes the chord at an index', () => {
    expect(removeChord([1, 4, 5], 1)).toEqual([1, 5]);
  });

  it('returns the same instance for an index out of range', () => {
    const p: Progression = [1, 4, 5];

    expect(removeChord(p, 9)).toBe(p);
    expect(removeChord(p, -1)).toBe(p);
    expect(removeChord(p, 3)).toBe(p);
    expect(removeChord(p, 1.5)).toBe(p);
  });
});

describe('isFull', () => {
  it('is true at the maximum and false below it', () => {
    expect(MAX_CHORDS).toBe(8);
    expect(isFull(full)).toBe(true);
    expect(isFull([1, 2, 3, 4, 5, 6, 7])).toBe(false);
    expect(isFull([])).toBe(false);
  });
});
