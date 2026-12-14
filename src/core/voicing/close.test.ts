import { describe, expect, it } from 'vitest';

import { midi, noteName, pitchClass, scaleChords } from '$core/theory';
import type { Degree, Midi, ScaleChord } from '$core/theory';

import { closeVoicing } from '.';

const triads = scaleChords(noteName('C'), 'major', 'triad');
const sevenths = scaleChords(noteName('C'), 'major', 'seventh');

function chordAt(list: readonly ScaleChord[], n: Degree): ScaleChord {
  const found = list.find((t) => t.degree === n);

  if (found === undefined) throw new Error(`No chord on degree ${String(n)}`);

  return found;
}

const c = chordAt(triads, 1);
const am = chordAt(triads, 6);
const bdim = chordAt(triads, 7);
const wide = { low: midi(36), high: midi(96) };

describe('closeVoicing', () => {
  it('stacks the triad above C3 in a wide range', () => {
    expect(closeVoicing(c, wide)).toEqual([60, 64, 67]);
    expect(closeVoicing(am, wide)).toEqual([69, 72, 76]);
    expect(closeVoicing(bdim, wide)).toEqual([71, 74, 77]);
  });

  it('is close position: ascending, root first, under an octave', () => {
    for (const triad of triads) {
      const notes = closeVoicing(triad, wide);

      expect(notes).toHaveLength(3);

      const [first, second, third] = notes as readonly [Midi, Midi, Midi];

      expect(second).toBeGreaterThan(first);
      expect(third).toBeGreaterThan(second);
      expect(third - first).toBeLessThan(12);
      expect(first % 12).toBe(pitchClass(triad.notes[0]));
    }
  });

  it('stays at C3 when the chord also fits an octave lower', () => {
    expect(closeVoicing(c, { low: midi(36), high: midi(79) })).toEqual([60, 64, 67]);
  });

  it('moves down an octave when the top note is too high', () => {
    expect(closeVoicing(c, { low: midi(36), high: midi(66) })).toEqual([48, 52, 55]);
  });

  it('moves up when the bottom note is too low', () => {
    expect(closeVoicing(c, { low: midi(72), high: midi(100) })).toEqual([72, 76, 79]);
  });

  it('throws when no octave fits', () => {
    expect(() => closeVoicing(c, { low: midi(60), high: midi(64) })).toThrow(RangeError);
  });
});

describe('closeVoicing of sevenths', () => {
  it('stacks four notes', () => {
    expect(closeVoicing(chordAt(sevenths, 1), wide)).toEqual([60, 64, 67, 71]);
  });

  it('lowers a seventh chord to fit a narrow range', () => {
    expect(closeVoicing(chordAt(sevenths, 5), { low: midi(36), high: midi(66) })).toEqual([
      55, 59, 62, 65,
    ]);
  });
});
