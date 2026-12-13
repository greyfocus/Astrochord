import { describe, expect, it } from 'vitest';

import { soundId, velocity } from '.';

describe('soundId', () => {
  it('accepts lowercase words joined by hyphens', () => {
    expect(soundId('electric-piano')).toBe('electric-piano');
  });

  it('rejects other text', () => {
    expect(() => soundId('Electric Piano')).toThrow(RangeError);
    expect(() => soundId('')).toThrow(RangeError);
    expect(() => soundId('1piano')).toThrow(RangeError);
  });
});

describe('velocity', () => {
  it('accepts 0 to 1', () => {
    expect(velocity(0)).toBe(0);
    expect(velocity(0.8)).toBe(0.8);
    expect(velocity(1)).toBe(1);
  });

  it('rejects values outside 0 to 1', () => {
    expect(() => velocity(1.1)).toThrow(RangeError);
    expect(() => velocity(-0.1)).toThrow(RangeError);
    expect(() => velocity(NaN)).toThrow(RangeError);
  });
});
