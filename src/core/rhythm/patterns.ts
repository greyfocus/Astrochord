import type { Velocity } from '$core/sound';
import type { Meter, Step, StepCount } from '$core/time';

import { PATTERN_TABLE } from './table';

/** Which notes of the voicing a hit plays: all, the lowest, all but the lowest, or one counted from the lowest (0), wrapping past the top. */
export type HitVoices = 'all' | 'bass' | 'upper' | { readonly index: number };

/** One note-on within a bar: when it starts, how long it lasts, how hard and which notes. */
export interface Hit {
  readonly step: Step;
  readonly length: StepCount;
  readonly velocity: Velocity;
  readonly voices: HitVoices;
}

export const PATTERN_IDS = ['block', 'pulse', 'stabs', 'boom-chick', 'broken', 'ballad'] as const;

export type PatternId = (typeof PATTERN_IDS)[number];

export const DEFAULT_PATTERN: PatternId = 'block';

/** A bar's rhythm in one meter. Every hit lies inside one bar of that meter. */
export interface Pattern {
  readonly id: PatternId;
  readonly name: string;
  readonly meter: Meter;
  readonly hits: readonly Hit[];
}

/** The curated pattern with this id, written for this meter. */
export function pattern(id: PatternId, meter: Meter): Pattern {
  const row = PATTERN_TABLE[id];

  return { id, name: row.name, meter, hits: row.hits[meter] };
}

/** One held chord per bar: struck on the first step, held for the whole bar. */
export function blockPattern(meter: Meter): Pattern {
  return pattern('block', meter);
}
