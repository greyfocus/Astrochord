import { describe, expect, it } from 'vitest';

import {
  DEFAULT_TEMPO,
  DEFAULT_METER,
  FASTEST_TEMPO,
  METERS,
  SLOWEST_TEMPO,
  TEMPO_STEP,
  beatLength,
  bpm,
  duration,
  position,
  seconds,
  secondsPerStep,
  step,
  stepCount,
  stepsPerBar,
} from '.';

describe('secondsPerStep', () => {
  it('divides a beat into four steps', () => {
    expect(secondsPerStep(bpm(96))).toBe(0.15625);
    expect(secondsPerStep(bpm(120))).toBe(0.125);
  });
});

describe('constants', () => {
  it('has the tempo step, default meter and default tempo', () => {
    expect(TEMPO_STEP).toBe(1);
    expect(DEFAULT_METER).toBe('4/4');
    expect(DEFAULT_TEMPO).toBe(96);
  });
});

describe('constructors', () => {
  it('accept valid values', () => {
    expect(step(0)).toBe(0);
    expect(stepCount(8)).toBe(8);
    expect(bpm(40)).toBe(40);
    expect(bpm(200)).toBe(200);
    expect(seconds(0.5)).toBe(0.5);
  });

  it('reject tempos outside 40 to 200', () => {
    expect(() => bpm(39)).toThrow(RangeError);
    expect(() => bpm(201)).toThrow(RangeError);
  });

  it('reject negative and fractional steps and counts', () => {
    expect(() => step(-1)).toThrow(RangeError);
    expect(() => step(1.5)).toThrow(RangeError);
    expect(() => stepCount(-1)).toThrow(RangeError);
    expect(() => stepCount(0.5)).toThrow(RangeError);
  });

  it('reject seconds that are not finite or are negative', () => {
    expect(() => seconds(NaN)).toThrow(RangeError);
    expect(() => seconds(Infinity)).toThrow(RangeError);
    expect(() => seconds(-1)).toThrow(RangeError);
  });
});

describe('meters', () => {
  it('lists the three meters', () => {
    expect(METERS).toEqual(['4/4', '3/4', '6/8']);
  });

  it('counts 16 steps in 4/4 and 12 in 3/4 and 6/8', () => {
    expect(METERS.map(stepsPerBar)).toEqual([16, 12, 12]);
  });
});

describe('tempo limits', () => {
  it('accept the slowest and fastest and reject one beyond', () => {
    expect(bpm(SLOWEST_TEMPO)).toBe(40);
    expect(bpm(FASTEST_TEMPO)).toBe(200);
    expect(() => bpm(SLOWEST_TEMPO - 1)).toThrow(RangeError);
    expect(() => bpm(FASTEST_TEMPO + 1)).toThrow(RangeError);
  });
});

describe('duration', () => {
  it.each([0.25, 1, 16])('accepts %s', (n) => {
    expect(duration(n)).toBe(n);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('rejects %s', (n) => {
    expect(() => duration(n)).toThrow(RangeError);
  });
});

describe('position', () => {
  it.each([0, 2.5])('accepts %s', (n) => {
    expect(position(n)).toBe(n);
  });

  it.each([-0.5, Number.NaN, Number.POSITIVE_INFINITY])('rejects %s', (n) => {
    expect(() => position(n)).toThrow(RangeError);
  });
});

describe('beatLength', () => {
  it.each([
    ['4/4', 4],
    ['3/4', 4],
    ['6/8', 6],
  ] as const)('is the steps of a beat in %s', (meter, steps) => {
    expect(beatLength(meter)).toBe(steps);
  });
});
