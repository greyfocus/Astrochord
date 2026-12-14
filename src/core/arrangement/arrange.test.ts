import { describe, expect, it } from 'vitest';

import { blockPattern } from '$core/rhythm';
import type { Pattern } from '$core/rhythm';
import { midi, noteName, scaleChords } from '$core/theory';
import type { Degree, ScaleChord } from '$core/theory';
import { soundId, velocity } from '$core/sound';
import type { SoundInfo } from '$core/sound';
import { step, stepCount } from '$core/time';

import { arrangePreview, arrangeProgression, previewLength } from '.';

const triads = scaleChords(noteName('C'), 'major', 'triad');

function chordAt(list: readonly ScaleChord[], n: Degree): ScaleChord {
  const found = list.find((t) => t.degree === n);

  if (found === undefined) throw new Error(`No chord on degree ${String(n)}`);

  return found;
}

function degree(n: Degree): ScaleChord {
  return chordAt(triads, n);
}

function testSound(low: number, high: number): SoundInfo {
  return {
    id: soundId('test'),
    name: 'Test',
    range: { low: midi(low), high: midi(high) },
    articulations: ['sustain'],
    hasPedal: false,
    downloadBytes: 0,
    credit: null,
  };
}

const wide = testSound(36, 96);
const BLOCK = blockPattern('4/4');
const sevenths = scaleChords(noteName('C'), 'major', 'seventh');
const chords = [degree(1), degree(4), degree(5), degree(1)];

describe('arrangeProgression', () => {
  const sequence = arrangeProgression({ chords, sound: wide, pattern: BLOCK });

  it('gives one bar per chord, sorted by step then pitch', () => {
    expect(sequence.length).toBe(64);
    expect(sequence.events).toHaveLength(12);
    expect(sequence.events.map((e) => e.step)).toEqual([
      0, 0, 0, 16, 16, 16, 32, 32, 32, 48, 48, 48,
    ]);
    expect(sequence.events.slice(3, 6).map((e) => e.pitch)).toEqual([65, 69, 72]);
  });

  it('fills in length, velocity, articulation and sound', () => {
    for (const event of sequence.events) {
      expect(event.length).toBe(16);
      expect(event.velocity).toBe(0.8);
      expect(event.articulation).toBe('sustain');
      expect(event.sound).toBe('test');
    }
  });

  it('ends no event after the loop', () => {
    for (const event of sequence.events) {
      expect(event.step + event.length).toBeLessThanOrEqual(sequence.length);
    }
  });

  it('passes the sound range to the voicing', () => {
    const narrow = arrangeProgression({
      chords: [degree(4)],
      sound: testSound(36, 66),
      pattern: BLOCK,
    });

    expect(narrow.events.map((e) => e.pitch)).toEqual([53, 57, 60]);
  });

  it('gives nothing for an empty progression', () => {
    expect(arrangeProgression({ chords: [], sound: wide, pattern: BLOCK })).toEqual({
      events: [],
      length: 0,
    });
  });
});

describe('event order', () => {
  it('sorts events by step, then pitch, whatever the order of the hits', () => {
    const pattern: Pattern = {
      id: 'block',
      name: 'Backwards',
      meter: '4/4',
      hits: [
        { step: step(8), length: stepCount(4), velocity: velocity(0.8), voices: 'all' },
        { step: step(0), length: stepCount(4), velocity: velocity(0.8), voices: 'all' },
      ],
    };
    const { events } = arrangeProgression({ chords: [degree(1)], sound: wide, pattern });

    expect(events.map((e) => [e.step, e.pitch])).toEqual([
      [0, 60],
      [0, 64],
      [0, 67],
      [8, 60],
      [8, 64],
      [8, 67],
    ]);
  });
});

describe('arrangePreview', () => {
  it('plays the chord once for half a bar', () => {
    const sequence = arrangePreview({ chord: degree(6), sound: wide, meter: '4/4' });

    expect(previewLength('4/4')).toBe(8);
    expect(sequence.length).toBe(8);
    expect(sequence.events).toHaveLength(3);
    expect(sequence.events.map((e) => e.step)).toEqual([0, 0, 0]);
    expect(sequence.events.map((e) => e.length)).toEqual([8, 8, 8]);
    expect(sequence.events.map((e) => e.pitch)).toEqual([69, 72, 76]);
    expect(sequence.events.every((e) => e.velocity === 0.8)).toBe(true);
    expect(sequence.events.map((e) => e.articulation)).toEqual(['sustain', 'sustain', 'sustain']);
    expect(sequence.events.map((e) => e.sound)).toEqual(['test', 'test', 'test']);
  });

  it('voices the chord inside the sound range', () => {
    const sequence = arrangePreview({ chord: degree(4), sound: testSound(48, 64), meter: '4/4' });

    expect(sequence.events.map((e) => e.pitch)).toEqual([53, 57, 60]);
  });
});

describe('meters', () => {
  const progression = [degree(1), degree(4), degree(5)];

  it.each(['3/4', '6/8'] as const)('gives bars of 12 steps in %s', (meter) => {
    const sequence = arrangeProgression({
      chords: progression,
      sound: wide,
      pattern: blockPattern(meter),
    });

    expect(sequence.length).toBe(36);
    expect([...new Set(sequence.events.map((e) => e.step))]).toEqual([0, 12, 24]);
    expect(sequence.events.every((e) => e.length === 12)).toBe(true);
  });

  it('arranges sevenths, four events a bar', () => {
    const chords7 = [chordAt(sevenths, 1), chordAt(sevenths, 5)];
    const sequence = arrangeProgression({ chords: chords7, sound: wide, pattern: BLOCK });

    expect(sequence.events).toHaveLength(8);
    expect(sequence.events.filter((e) => e.step === 16)).toHaveLength(4);
    expect(sequence.events.filter((e) => e.step === 16).map((e) => e.pitch)).toEqual([
      67, 71, 74, 77,
    ]);
  });

  it('previews half a bar of the meter', () => {
    expect(previewLength('3/4')).toBe(6);
    expect(arrangePreview({ chord: degree(1), sound: wide, meter: '3/4' }).length).toBe(6);
  });
});
