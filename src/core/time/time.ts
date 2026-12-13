import type { Brand } from '$core/brand';

/** A position in a bar: an integer 0 or more, counted in sixteenth notes. */
export type Step = Brand<number, 'Step'>;

/** A length in steps: an integer 0 or more. */
export type StepCount = Brand<number, 'StepCount'>;

/** Tempo in beats per minute, 40 to 200. */
export type Bpm = Brand<number, 'Bpm'>;

/** A time in seconds: finite, 0 or more. */
export type Seconds = Brand<number, 'Seconds'>;

function checkCount(n: number, what: string): void {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`Not a ${what} (integer, 0 or more): ${String(n)}`);
  }
}

export function step(n: number): Step {
  checkCount(n, 'step');

  return n as Step;
}

export function stepCount(n: number): StepCount {
  checkCount(n, 'step count');

  return n as StepCount;
}

const SLOWEST_TEMPO = 40;

const FASTEST_TEMPO = 200;

export function bpm(n: number): Bpm {
  if (!Number.isFinite(n) || n < SLOWEST_TEMPO || n > FASTEST_TEMPO) {
    throw new RangeError(
      `Not a tempo (${String(SLOWEST_TEMPO)} to ${String(FASTEST_TEMPO)} BPM): ${String(n)}`,
    );
  }

  return n as Bpm;
}

export function seconds(n: number): Seconds {
  if (!Number.isFinite(n) || n < 0) {
    throw new RangeError(`Not a time in seconds (finite, 0 or more): ${String(n)}`);
  }

  return n as Seconds;
}

export const STEPS_PER_BEAT = stepCount(4);

export const STEPS_PER_BAR = stepCount(16);

export const DEFAULT_TEMPO = bpm(96);

const SECONDS_PER_MINUTE = 60;

export function secondsPerStep(tempo: Bpm): Seconds {
  return seconds(SECONDS_PER_MINUTE / tempo / STEPS_PER_BEAT);
}

/** Milliseconds in a second, for timers that count in milliseconds. */
export const MS_PER_SECOND = 1000;
