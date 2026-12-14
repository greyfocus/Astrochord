import { describe, expect, it } from 'vitest';

import { METERS, stepsPerBar } from '$core/time';
import type { Meter } from '$core/time';

import { DEFAULT_PATTERN, PATTERN_IDS, pattern, patternName } from '.';
import type { HitVoices, PatternId } from '.';

type Row = readonly [number, HitVoices, number, number];

function rows(id: PatternId, meter: Meter): Row[] {
  return pattern(id, meter).hits.map((h) => [h.step, h.voices, h.length, h.velocity]);
}

function broken(count: number): Row[] {
  return Array.from({ length: count }, (_, n): Row => [n * 2, { index: n }, 2, 0.7]);
}

function pulse(steps: number[], accents: number[]): Row[] {
  return steps.map((s): Row => [s, 'all', 2, accents.includes(s) ? 0.8 : 0.6]);
}

describe('pattern table', () => {
  it('lists the six ids in order, block by default', () => {
    expect(PATTERN_IDS).toEqual(['block', 'pulse', 'stabs', 'boom-chick', 'broken', 'ballad']);
    expect(DEFAULT_PATTERN).toBe('block');
  });

  it('names a pattern the same whatever the meter', () => {
    for (const id of PATTERN_IDS) {
      expect(patternName(id)).toBe(pattern(id, '3/4').name);
      expect(patternName(id)).toBe(pattern(id, '6/8').name);
    }
  });

  it('names the patterns', () => {
    expect(PATTERN_IDS.map((id) => pattern(id, '4/4').name)).toEqual([
      'Block',
      'Pulse',
      'Offbeat stabs',
      'Boom-chick',
      'Broken chord',
      'Ballad',
    ]);
  });

  it.each(METERS)('Block is one held hit in %s', (meter) => {
    expect(rows('block', meter)).toEqual([[0, 'all', stepsPerBar(meter), 0.8]]);
  });

  it('Pulse accents each beat', () => {
    expect(rows('pulse', '4/4')).toEqual(
      [0, 2, 4, 6, 8, 10, 12, 14].map((s): Row => [s, 'all', 2, s % 4 === 0 ? 0.8 : 0.6]),
    );
    expect(rows('pulse', '3/4')).toEqual(pulse([0, 2, 4, 6, 8, 10], [0, 4, 8]));
    expect(rows('pulse', '6/8')).toEqual(pulse([0, 2, 4, 6, 8, 10], [0, 6]));
  });

  it('Offbeat stabs hit between the beats', () => {
    const stab = (steps: number[]): Row[] => steps.map((s) => [s, 'all', 1, 0.75]);

    expect(rows('stabs', '4/4')).toEqual(stab([2, 6, 10, 14]));
    expect(rows('stabs', '3/4')).toEqual(stab([2, 6, 10]));
    expect(rows('stabs', '6/8')).toEqual(stab([2, 4, 8, 10]));
  });

  it('Boom-chick alternates the bass and the upper notes', () => {
    expect(rows('boom-chick', '4/4')).toEqual([
      [0, 'bass', 4, 0.85],
      [4, 'upper', 2, 0.65],
      [8, 'bass', 4, 0.85],
      [12, 'upper', 2, 0.65],
    ]);
    expect(rows('boom-chick', '3/4')).toEqual([
      [0, 'bass', 4, 0.85],
      [4, 'upper', 2, 0.65],
      [8, 'upper', 2, 0.65],
    ]);
    expect(rows('boom-chick', '6/8')).toEqual([
      [0, 'bass', 2, 0.85],
      [2, 'upper', 2, 0.65],
      [4, 'upper', 2, 0.65],
      [6, 'bass', 2, 0.85],
      [8, 'upper', 2, 0.65],
      [10, 'upper', 2, 0.65],
    ]);
  });

  it('Broken chord walks up the voicing', () => {
    expect(rows('broken', '4/4')).toEqual(broken(8));
    expect(rows('broken', '3/4')).toEqual(broken(6));
    expect(rows('broken', '6/8')).toEqual(broken(6));
  });

  it('Ballad holds the bass under a slow rise and fall', () => {
    expect(rows('ballad', '4/4')).toEqual([
      [0, 'bass', 16, 0.8],
      [0, 'upper', 6, 0.65],
      [6, 'upper', 2, 0.5],
      [8, 'upper', 8, 0.6],
    ]);
    expect(rows('ballad', '3/4')).toEqual([
      [0, 'bass', 12, 0.8],
      [0, 'upper', 8, 0.65],
      [8, 'upper', 4, 0.5],
    ]);
    expect(rows('ballad', '6/8')).toEqual([
      [0, 'bass', 12, 0.8],
      [0, 'upper', 6, 0.65],
      [6, 'upper', 6, 0.55],
    ]);
  });
});
