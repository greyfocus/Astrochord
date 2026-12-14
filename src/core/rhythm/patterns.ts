import { velocity } from '$core/sound';
import type { Velocity } from '$core/sound';
import { step, stepsPerBar } from '$core/time';
import type { Meter, Step, StepCount } from '$core/time';

/** One note-on within a bar: when it starts, how long it lasts and how hard. */
export interface Hit {
  readonly step: Step;
  readonly length: StepCount;
  readonly velocity: Velocity;
}

/** A bar's rhythm in one meter. Every hit lies inside one bar of that meter. */
export interface Pattern {
  readonly name: string;
  readonly meter: Meter;
  readonly hits: readonly Hit[];
}

export const BLOCK_VELOCITY = velocity(0.8);

/** One held chord per bar: struck on the first step, held for the whole bar. */
export function blockPattern(meter: Meter): Pattern {
  return {
    name: 'Block',
    meter,
    hits: [{ step: step(0), length: stepsPerBar(meter), velocity: BLOCK_VELOCITY }],
  };
}
