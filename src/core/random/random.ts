/** A source of numbers from 0 (included) to 1 (excluded). */
export type Random = () => number;

const MULBERRY_INCREMENT = 0x6d2b79f5;
const MULBERRY_FIRST_SHIFT = 15;
const MULBERRY_SECOND_SHIFT = 7;
const MULBERRY_LAST_SHIFT = 14;
const MULBERRY_SECOND_MASK = 61;
const UINT32_RANGE = 4294967296;

/** Mulberry32: the same seed always gives the same numbers. */
export function seededRandom(seed: number): Random {
  if (!Number.isInteger(seed)) {
    throw new RangeError(`Not a seed (integer): ${String(seed)}`);
  }

  let state = seed >>> 0;

  return () => {
    state = (state + MULBERRY_INCREMENT) >>> 0;
    let t = state;

    t = Math.imul(t ^ (t >>> MULBERRY_FIRST_SHIFT), t | 1);
    t ^= t + Math.imul(t ^ (t >>> MULBERRY_SECOND_SHIFT), t | MULBERRY_SECOND_MASK);

    return ((t ^ (t >>> MULBERRY_LAST_SHIFT)) >>> 0) / UINT32_RANGE;
  };
}
