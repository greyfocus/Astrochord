import type { Random } from '$core/random';

import type { ArpMode } from './types';

/** The tones the Alberti pattern uses, counted from the lowest. */
const ALBERTI_TONES = 3;
const ALBERTI_PERIOD = 4;

/** How many tones the skip pattern jumps over. */
const SKIP_JUMP = 2;

type ModeFn = (count: number, slot: number, random: Random) => number;

function upDown(count: number, slot: number): number {
  const period = Math.max(1, 2 * count - 2);
  const place = slot % period;

  return place < count ? place : period - place;
}

function alberti(count: number, slot: number): number {
  const place = slot % ALBERTI_PERIOD;
  const tone = place % 2 === 0 ? place / 2 : ALBERTI_TONES - 1;

  return Math.min(tone, count - 1);
}

function pedal(count: number, slot: number): number {
  if (count === 1 || slot % 2 === 0) return 0;

  return 1 + (((slot - 1) / 2) % (count - 1));
}

function skip(count: number, slot: number): number {
  const pair = Math.floor(slot / 2);

  return (slot % 2 === 0 ? pair : pair + SKIP_JUMP) % count;
}

const MODES: Record<ArpMode, ModeFn> = {
  up: (count, slot) => slot % count,
  down: (count, slot) => count - 1 - (slot % count),
  'up-down': upDown,
  random: (count, _slot, random) => Math.floor(random() * count),
  alberti,
  pedal,
  skip,
};

/** The index of the tone a mode plays in a slot, counting the notes of a bar from 0. */
export function toneIndex(mode: ArpMode, count: number, slot: number, random: Random): number {
  return MODES[mode](count, slot, random);
}
