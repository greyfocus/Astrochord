import { velocity } from '$core/sound';
import { beatLength, step, stepCount, stepsPerBar } from '$core/time';
import type { Meter, Step } from '$core/time';

import type { Hit, HitVoices, PatternId } from './patterns';

/** A pattern's display name and its hits in each meter. */
export interface PatternRow {
  readonly name: string;
  readonly hits: Readonly<Record<Meter, readonly Hit[]>>;
}

const ALL: HitVoices = 'all';
const BASS: HitVoices = 'bass';
const UPPER: HitVoices = 'upper';

/** How hard the block pattern strikes; the tapped-chord preview strikes the same. */
export const BLOCK_VELOCITY = velocity(0.8);

const PULSE_ACCENT = velocity(0.8);
const PULSE_SOFT = velocity(0.6);
const TWO_STEPS = stepCount(2);

interface Spot {
  readonly step: Step;
}

/** The template struck at each of these steps. */
function at(hit: Omit<Hit, 'step'>, spots: readonly Spot[]): readonly Hit[] {
  return spots.map((spot) => ({ ...hit, step: spot.step }));
}

function byStep(...groups: (readonly Hit[])[]): readonly Hit[] {
  return groups.flat().sort((a, b) => a.step - b.step);
}

function block(meter: Meter): readonly Hit[] {
  return [{ step: step(0), length: stepsPerBar(meter), velocity: BLOCK_VELOCITY, voices: ALL }];
}

/** Every second step plays the whole voicing; each beat's first step is accented. */
function pulse(meter: Meter): readonly Hit[] {
  const beat = beatLength(meter);
  const count = stepsPerBar(meter) / 2;

  return Array.from({ length: count }, (_, n) => {
    const start = n * 2;

    return {
      step: step(start),
      length: TWO_STEPS,
      velocity: start % beat === 0 ? PULSE_ACCENT : PULSE_SOFT,
      voices: ALL,
    };
  });
}

const STAB: Omit<Hit, 'step'> = { length: stepCount(1), velocity: velocity(0.75), voices: ALL };

/** Short stabs of the whole voicing, off the beat. */
const STABS: Readonly<Record<Meter, readonly Hit[]>> = {
  '4/4': at(STAB, [{ step: step(2) }, { step: step(6) }, { step: step(10) }, { step: step(14) }]),
  '3/4': at(STAB, [{ step: step(2) }, { step: step(6) }, { step: step(10) }]),
  '6/8': at(STAB, [{ step: step(2) }, { step: step(4) }, { step: step(8) }, { step: step(10) }]),
};

const BOOM: Omit<Hit, 'step'> = { length: stepCount(4), velocity: velocity(0.85), voices: BASS };
const BOOM_SHORT: Omit<Hit, 'step'> = { ...BOOM, length: TWO_STEPS };
const CHICK: Omit<Hit, 'step'> = { length: TWO_STEPS, velocity: velocity(0.65), voices: UPPER };

const BOOM_CHICK: Readonly<Record<Meter, readonly Hit[]>> = {
  '4/4': byStep(
    at(BOOM, [{ step: step(0) }, { step: step(8) }]),
    at(CHICK, [{ step: step(4) }, { step: step(12) }]),
  ),
  '3/4': byStep(at(BOOM, [{ step: step(0) }]), at(CHICK, [{ step: step(4) }, { step: step(8) }])),
  '6/8': byStep(
    at(BOOM_SHORT, [{ step: step(0) }, { step: step(6) }]),
    at(CHICK, [{ step: step(2) }, { step: step(4) }, { step: step(8) }, { step: step(10) }]),
  ),
};

const BROKEN_VELOCITY = velocity(0.7);

/** One note of the voicing every second step, from the lowest up. */
function broken(meter: Meter): readonly Hit[] {
  const count = stepsPerBar(meter) / 2;

  return Array.from({ length: count }, (_, n) => ({
    step: step(n * 2),
    length: TWO_STEPS,
    velocity: BROKEN_VELOCITY,
    voices: { index: n },
  }));
}

const BALLAD_BASS_VELOCITY = velocity(0.8);
const BALLAD_PAD_VELOCITY = velocity(0.65);
const BALLAD_LIFT = velocity(0.5);
const BALLAD_FALL = velocity(0.6);
const BALLAD_FALL_SIX_EIGHT = velocity(0.55);

function bassHeld(meter: Meter): Hit {
  return {
    step: step(0),
    length: stepsPerBar(meter),
    velocity: BALLAD_BASS_VELOCITY,
    voices: BASS,
  };
}

const PAD: Hit = {
  step: step(0),
  length: stepCount(6),
  velocity: BALLAD_PAD_VELOCITY,
  voices: UPPER,
};

/** The bass held all bar, with the upper notes in a slow rise and fall. */
const BALLAD: Readonly<Record<Meter, readonly Hit[]>> = {
  '4/4': [
    bassHeld('4/4'),
    PAD,
    { ...PAD, step: step(6), length: TWO_STEPS, velocity: BALLAD_LIFT },
    { ...PAD, step: step(8), length: stepCount(8), velocity: BALLAD_FALL },
  ],
  '3/4': [
    bassHeld('3/4'),
    { ...PAD, length: stepCount(8) },
    { ...PAD, step: step(8), length: stepCount(4), velocity: BALLAD_LIFT },
  ],
  '6/8': [bassHeld('6/8'), PAD, { ...PAD, step: step(6), velocity: BALLAD_FALL_SIX_EIGHT }],
};

function everyMeter(
  make: (meter: Meter) => readonly Hit[],
): Readonly<Record<Meter, readonly Hit[]>> {
  return { '4/4': make('4/4'), '3/4': make('3/4'), '6/8': make('6/8') };
}

export const PATTERN_TABLE: Readonly<Record<PatternId, PatternRow>> = {
  block: { name: 'Block', hits: everyMeter(block) },
  pulse: { name: 'Pulse', hits: everyMeter(pulse) },
  stabs: { name: 'Offbeat stabs', hits: STABS },
  'boom-chick': { name: 'Boom-chick', hits: BOOM_CHICK },
  broken: { name: 'Broken chord', hits: everyMeter(broken) },
  ballad: { name: 'Ballad', hits: BALLAD },
};
