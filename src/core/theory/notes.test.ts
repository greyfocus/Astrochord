import { describe, expect, it } from 'vitest';

import { midi, noteName, pitchClass } from './notes';

describe('noteName', () => {
  it.each(['C', 'Bb', 'F#', 'E#', 'F##'])('accepts %s', (text) => {
    expect(noteName(text)).toBe(text);
  });

  it.each(['H', 'C4', '', 'c', 'Fx'])('rejects %j', (text) => {
    expect(() => noteName(text)).toThrow(RangeError);
  });
});

describe('pitchClass', () => {
  it.each([
    ['C', 0],
    ['Bb', 10],
    ['E#', 5],
    ['Cb', 11],
  ])('%s is %i', (text, expected) => {
    expect(pitchClass(noteName(text))).toBe(expected);
  });
});

describe('midi', () => {
  it('accepts an integer from 0 to 127', () => {
    expect(midi(60)).toBe(60);
    expect(midi(0)).toBe(0);
    expect(midi(127)).toBe(127);
  });

  it.each([128, -1, 60.5, Number.NaN])('rejects %f', (n) => {
    expect(() => midi(n)).toThrow(RangeError);
  });
});
