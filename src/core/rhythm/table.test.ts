import { describe, expect, it } from 'vitest';

import { METERS, stepsPerBar } from '$core/time';

import { PATTERN_IDS, pattern } from '.';

describe.each(PATTERN_IDS)('%s', (id) => {
  it.each(METERS)('fits one bar of %s, sorted by step', (meter) => {
    const { hits, meter: m, id: got, name } = pattern(id, meter);
    const bar = stepsPerBar(meter);

    expect(got).toBe(id);
    expect(m).toBe(meter);
    expect(name).toBe(pattern(id, '4/4').name);
    expect(name.length).toBeGreaterThan(0);
    expect(hits.length).toBeGreaterThan(0);

    for (const hit of hits) {
      expect(hit.step).toBeGreaterThanOrEqual(0);
      expect(hit.step + hit.length).toBeLessThanOrEqual(bar);
    }
  });
});

describe('hit order', () => {
  it.each(METERS)('is sorted by step in %s', (meter) => {
    for (const id of PATTERN_IDS) {
      const steps = pattern(id, meter).hits.map((h) => h.step);

      expect(steps).toEqual([...steps].sort((a, b) => a - b));
    }
  });
});
