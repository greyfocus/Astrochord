import { describe, expect, it } from 'vitest';
import { sameRef, sameRefs } from './refs';
import type { ChordRef } from './types';

const one: ChordRef = { degree: 1, borrowed: false, seventh: false };
const four: ChordRef = { degree: 4, borrowed: false, seventh: false };

describe('sameRef', () => {
  it('is true for equal values in different objects', () => {
    expect(sameRef(one, { ...one })).toBe(true);
  });

  it.each([
    ['degree', { ...one, degree: 2 }],
    ['borrowed', { ...one, borrowed: true }],
    ['seventh', { ...one, seventh: true }],
  ] as const)('is false when the %s differs', (_field, other) => {
    expect(sameRef(one, other)).toBe(false);
  });
});

describe('sameRefs', () => {
  it('is true for equal lists in the same order', () => {
    expect(sameRefs([one, four], [{ ...one }, { ...four }])).toBe(true);
    expect(sameRefs([], [])).toBe(true);
  });

  it('is false for another order, another length or another chord', () => {
    expect(sameRefs([one, four], [four, one])).toBe(false);
    expect(sameRefs([one], [one, four])).toBe(false);
    expect(sameRefs([one, four], [one])).toBe(false);
    expect(sameRefs([one], [{ ...one, seventh: true }])).toBe(false);
  });
});
