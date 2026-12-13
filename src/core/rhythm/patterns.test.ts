import { describe, expect, it } from 'vitest';

import { STEPS_PER_BAR } from '$core/time';

import { BLOCK_PATTERN } from '.';

describe('BLOCK_PATTERN', () => {
  it('is one held hit, struck on step 0 for the whole bar', () => {
    expect(BLOCK_PATTERN.name).toBe('Block');
    expect(BLOCK_PATTERN.hits).toEqual([{ step: 0, length: 16, velocity: 0.8 }]);
  });

  it('keeps every hit inside one bar', () => {
    for (const hit of BLOCK_PATTERN.hits) {
      expect(hit.step + hit.length).toBeLessThanOrEqual(STEPS_PER_BAR);
    }
  });
});
