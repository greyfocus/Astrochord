import { describe, expect, it } from 'vitest';

import {
  DEFAULT_TEMPO,
  STEPS_PER_BAR,
  STEPS_PER_BEAT,
  bpm,
  seconds,
  secondsPerStep,
  step,
  stepCount,
} from '.';

describe('secondsPerStep', () => {
  it('divides a beat into four steps', () => {
    expect(secondsPerStep(bpm(96))).toBe(0.15625);
    expect(secondsPerStep(bpm(120))).toBe(0.125);
  });
});

describe('constants', () => {
  it('has the fixed bar layout and default tempo', () => {
    expect(STEPS_PER_BEAT).toBe(4);
    expect(STEPS_PER_BAR).toBe(16);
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
