import { describe, expect, it } from 'vitest';

import { midi, noteName, pitchClass, scaleChords } from '$core/theory';
import type { Degree, Midi, MidiRange, ScaleChord } from '$core/theory';

import { closeVoicing, transposed } from '.';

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

function close(chord: ScaleChord, range: MidiRange): readonly Midi[] {
  return closeVoicing(chord, range).map((n) => n.pitch);
}

const wide = { low: midi(36), high: midi(96) };

describe('closeVoicing', () => {
  it('stacks the triad above C3 in a wide range', () => {
    expect(close(c, wide)).toEqual([60, 64, 67]);
    expect(close(am, wide)).toEqual([69, 72, 76]);
    expect(close(bdim, wide)).toEqual([71, 74, 77]);
  });

  it('is close position: ascending, root first, under an octave', () => {
    for (const triad of triads) {
      const pitches = close(triad, wide);

      expect(pitches).toHaveLength(3);
      expect(pitches).toEqual([...pitches].sort((x, y) => x - y));
      expect(Math.max(...pitches) - Math.min(...pitches)).toBeLessThan(12);
      expect(pitches.map((p) => p % 12)[0]).toBe(pitchClass(triad.notes[0]));
    }
  });

  it('stays at C3 when the chord also fits an octave lower', () => {
    expect(close(c, { low: midi(36), high: midi(79) })).toEqual([60, 64, 67]);
  });

  it('moves down an octave when the top note is too high', () => {
    expect(close(c, { low: midi(36), high: midi(66) })).toEqual([48, 52, 55]);
  });

  it('moves up when the bottom note is too low', () => {
    expect(close(c, { low: midi(72), high: midi(100) })).toEqual([72, 76, 79]);
  });

  it('keeps the spelling of the chord', () => {
    expect(closeVoicing(c, wide).map((n) => n.name)).toEqual(['C', 'E', 'G']);
  });

  it('throws when no octave fits', () => {
    expect(() => close(c, { low: midi(60), high: midi(64) })).toThrow(RangeError);
  });
});

describe('closeVoicing of sevenths', () => {
  it('stacks four notes', () => {
    expect(close(chordAt(sevenths, 1), wide)).toEqual([60, 64, 67, 71]);
  });

  it('lowers a seventh chord to fit a narrow range', () => {
    expect(close(chordAt(sevenths, 5), { low: midi(36), high: midi(66) })).toEqual([
      55, 59, 62, 65,
    ]);
  });
});

describe('transposed', () => {
  it('moves the notes by whole octaves, keeping their names', () => {
    const notes = [{ name: noteName('C'), pitch: midi(60) }];

    expect(transposed(notes, 1)).toEqual([{ name: 'C', pitch: 72 }]);
    expect(transposed(notes, -2)).toEqual([{ name: 'C', pitch: 36 }]);
  });
});
