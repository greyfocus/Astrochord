import { describe, expect, it } from 'vitest';

import { seededRandom } from './random';

const SAMPLE = 1000;

function draw(seed: number, count: number): number[] {
  const random = seededRandom(seed);

  return Array.from({ length: count }, () => random());
}

describe('seededRandom', () => {
  it('repeats for the same seed', () => {
    expect(draw(1, 100)).toEqual(draw(1, 100));
  });

  it('differs between seeds', () => {
    expect(draw(1, 1)[0]).not.toBe(draw(2, 1)[0]);
  });

  it('stays in [0, 1)', () => {
    for (const value of draw(1, SAMPLE)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('is spread evenly enough', () => {
    const values = draw(1, SAMPLE);
    const mean = values.reduce((sum, value) => sum + value, 0) / SAMPLE;

    expect(mean).toBeGreaterThan(0.45);
    expect(mean).toBeLessThan(0.55);
  });

  it('rejects a seed that is not an integer', () => {
    expect(() => seededRandom(1.5)).toThrow(RangeError);
  });
});
