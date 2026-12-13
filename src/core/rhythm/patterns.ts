import { velocity } from '$core/sound';
import type { Velocity } from '$core/sound';
import { step, stepCount, STEPS_PER_BAR } from '$core/time';
import type { Step, StepCount } from '$core/time';

/** One note-on within a bar: when it starts, how long it lasts and how hard. */
export interface Hit {
  readonly step: Step;
  readonly length: StepCount;
  readonly velocity: Velocity;
}

/** A bar's rhythm. Every hit lies inside one bar of 16 steps. */
export interface Pattern {
  readonly name: string;
  readonly hits: readonly Hit[];
}

/** One held chord per bar: struck on the first step, held for the whole bar. */
export const BLOCK_PATTERN: Pattern = {
  name: 'Block',
  hits: [{ step: step(0), length: stepCount(STEPS_PER_BAR), velocity: velocity(0.8) }],
};
