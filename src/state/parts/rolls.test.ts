import { describe, expect, it } from 'vitest';
import { PATTERN_IDS } from '$core/rhythm';
import { SEED_LIMIT, seededRandom } from '$core/random';
import { VOICING_STYLES } from '$core/voicing';
import { DEFAULT_PARTS } from './parts';
import { rollArpSeed, rollChordPart } from './rolls';

const PAIR_COUNT = VOICING_STYLES.length * PATTERN_IDS.length;
const DRAWS_FEW = 100;
const DRAWS_MANY = 1000;

describe('rollChordPart', () => {
  it('never returns the current pair', () => {
    const random = seededRandom(1);

    for (let i = 0; i < DRAWS_FEW; i += 1) {
      const rolled = rollChordPart(DEFAULT_PARTS.chords, random);

      expect(rolled.voicing === 'close' && rolled.pattern === 'block').toBe(false);
    }
  });

  it('reaches every other pair', () => {
    const random = seededRandom(1);
    const seen = new Set<string>();

    for (let i = 0; i < DRAWS_MANY; i += 1) {
      const rolled = rollChordPart(DEFAULT_PARTS.chords, random);

      seen.add(`${String(rolled.voicing)}/${String(rolled.pattern)}`);
    }

    expect(seen.size).toBe(PAIR_COUNT - 1);
  });

  it('changes only the voicing and the pattern', () => {
    expect(Object.keys(rollChordPart(DEFAULT_PARTS.chords, seededRandom(2))).sort()).toEqual([
      'pattern',
      'voicing',
    ]);
  });

  it('gives the same roll for the same seed', () => {
    expect(rollChordPart(DEFAULT_PARTS.chords, seededRandom(3))).toEqual(
      rollChordPart(DEFAULT_PARTS.chords, seededRandom(3)),
    );
  });
});

describe('rollArpSeed', () => {
  it('gives an integer in range other than the current seed', () => {
    const random = seededRandom(1);

    for (let i = 0; i < DRAWS_FEW; i += 1) {
      const seed = rollArpSeed(1, random);

      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThan(SEED_LIMIT);
      expect(seed).not.toBe(1);
    }
  });

  it('keeps a draw below the current seed as it is', () => {
    expect(rollArpSeed(5, () => 0)).toBe(0);
  });

  it('skips the current seed even when the draw lands on it', () => {
    expect(rollArpSeed(0, () => 0)).not.toBe(0);
    expect(rollArpSeed(0, () => 0)).toBeLessThan(SEED_LIMIT);
  });
});
