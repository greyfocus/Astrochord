/** A source of numbers from 0 (included) to 1 (excluded). */
export type Random = () => number;

const MULBERRY_INCREMENT = 0x6d2b79f5;
const MULBERRY_FIRST_SHIFT = 15;
const MULBERRY_SECOND_SHIFT = 7;
const MULBERRY_LAST_SHIFT = 14;
const MULBERRY_SECOND_MASK = 61;

/** The number of seeds: the integers from 0 to 2³² − 1. */
export const SEED_LIMIT = 4294967296;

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

    return ((t ^ (t >>> MULBERRY_LAST_SHIFT)) >>> 0) / SEED_LIMIT;
  };
}

/** One of the items, each equally likely. */
export function pick<T>(random: Random, items: readonly T[]): T {
  return weightedPick(random, items, () => 1);
}

/** One of the items, drawn with a chance proportional to its weight. */
export function weightedPick<T>(
  random: Random,
  items: readonly T[],
  weight: (item: T) => number,
): T {
  const total = items.reduce((sum, item) => sum + weight(item), 0);

  if (items.length === 0 || total <= 0) {
    throw new RangeError('Nothing to pick from');
  }

  let remaining = random() * total;

  for (const item of items) {
    remaining -= weight(item);

    if (remaining < 0) return item;
  }

  return items[items.length - 1] as T;
}
