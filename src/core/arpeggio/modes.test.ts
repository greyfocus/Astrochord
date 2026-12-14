import { describe, expect, it } from 'vitest';

import { seededRandom } from '$core/random';

import { ARP_MODES } from './types';
import { toneIndex } from './modes';

function run(mode: (typeof ARP_MODES)[number], tones: number, slots: number): readonly number[] {
  const random = () => 0;

  return Array.from({ length: slots }, (_, slot) => toneIndex(mode, tones, slot, random));
}

describe('toneIndex', () => {
  it('goes up', () => {
    expect(run('up', 3, 8)).toEqual([0, 1, 2, 0, 1, 2, 0, 1]);
  });

  it('goes down', () => {
    expect(run('down', 3, 8)).toEqual([2, 1, 0, 2, 1, 0, 2, 1]);
  });

  it('goes up and down without repeating the ends', () => {
    expect(run('up-down', 3, 8)).toEqual([0, 1, 2, 1, 0, 1, 2, 1]);
    expect(run('up-down', 6, 12)).toEqual([0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0, 1]);
    expect(run('up-down', 1, 3)).toEqual([0, 0, 0]);
  });

  it('plays the Alberti pattern on the lowest three tones', () => {
    expect(run('alberti', 3, 8)).toEqual([0, 2, 1, 2, 0, 2, 1, 2]);
    expect(run('alberti', 6, 4)).toEqual([0, 2, 1, 2]);
  });

  it('plays the root between the other tones for pedal', () => {
    expect(run('pedal', 3, 8)).toEqual([0, 1, 0, 2, 0, 1, 0, 2]);
    expect(run('pedal', 4, 8)).toEqual([0, 1, 0, 2, 0, 3, 0, 1]);
    expect(run('pedal', 1, 4)).toEqual([0, 0, 0, 0]);
  });

  it('skips a tone for skip', () => {
    expect(run('skip', 3, 8)).toEqual([0, 2, 1, 0, 2, 1, 0, 2]);
    expect(run('skip', 6, 8)).toEqual([0, 2, 1, 3, 2, 4, 3, 5]);
  });

  it('draws from the generator for random', () => {
    expect(run('random', 3, 4)).toEqual([0, 0, 0, 0]);
    expect(toneIndex('random', 4, 0, () => 0.99)).toBe(3);

    const random = seededRandom(5);
    const drawn = Array.from({ length: 30 }, (_, slot) => toneIndex('random', 3, slot, random));

    expect(drawn.every((i) => i >= 0 && i < 3)).toBe(true);
    expect(new Set(drawn).size).toBeGreaterThan(1);
  });
});
