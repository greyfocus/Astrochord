import { describe, expect, it } from 'vitest';

import { METERS, stepsPerBar } from '$core/time';

import { BLOCK_VELOCITY, blockPattern } from '.';

describe('blockPattern', () => {
  it.each(METERS)('is one held hit for the whole bar in %s', (meter) => {
    const pattern = blockPattern(meter);

    expect(pattern.name).toBe('Block');
    expect(pattern.meter).toBe(meter);
    expect(pattern.hits).toEqual([{ step: 0, length: stepsPerBar(meter), velocity: 0.8 }]);
    expect(BLOCK_VELOCITY).toBe(0.8);
  });
});
