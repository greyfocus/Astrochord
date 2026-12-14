import { describe, expect, it } from 'vitest';

import { seededRandom } from '$core/random';
import { midi, noteName, scaleChords } from '$core/theory';
import type { Degree, MidiRange, ScaleChord } from '$core/theory';

import { arpeggiate } from './arpeggiate';
import { DEFAULT_ARP } from './types';
import type { ArpNote, ArpSettings } from './types';

function chordAt(root: string, kind: 'triad' | 'seventh', n: Degree): ScaleChord {
  const found = scaleChords(noteName(root), 'major', kind).find((x) => x.degree === n);

  if (found === undefined) throw new Error('No such chord');

  return found;
}

const range: MidiRange = { low: midi(48), high: midi(96) };
const c: ScaleChord = chordAt('C', 'triad', 1);

function play(
  settings: Partial<ArpSettings>,
  meter: '3/4' | '4/4' | '6/8' = '4/4',
): readonly ArpNote[] {
  return arpeggiate({
    chord: c,
    meter,
    settings: { ...DEFAULT_ARP, ...settings },
    range,
    random: seededRandom(5),
  });
}

describe('arpeggiate', () => {
  it('plays eight notes up at 1/8 with accents on the beats', () => {
    const notes = play({});

    expect(notes.map((n) => n.step)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
    expect(notes.map((n) => n.note.pitch)).toEqual([72, 76, 79, 72, 76, 79, 72, 76]);
    expect(notes.every((n) => n.length === 1)).toBe(true);
    expect(notes.map((n) => n.velocity)).toEqual([0.8, 0.7, 0.8, 0.7, 0.8, 0.7, 0.8, 0.7]);
  });

  it('plays sixteen short notes at 1/16', () => {
    const notes = play({ rate: '1/16', gate: 'short' });

    expect(notes).toHaveLength(16);
    expect(notes.every((n) => n.length === 0.25)).toBe(true);
  });

  it('plays four long notes at 1/4', () => {
    const notes = play({ rate: '1/4', gate: 'long' });

    expect(notes).toHaveLength(4);
    expect(notes.every((n) => n.length === 4)).toBe(true);
  });

  it('counts the beats of 6/8', () => {
    const quarters = play({ rate: '1/4' }, '6/8');

    expect(quarters.map((n) => n.step)).toEqual([0, 4, 8]);
    expect(quarters.map((n) => n.velocity)).toEqual([0.8, 0.7, 0.7]);

    const eighths = play({ rate: '1/8' }, '6/8');

    expect(eighths.map((n) => n.velocity === 0.8)).toEqual([
      true,
      false,
      false,
      true,
      false,
      false,
    ]);
  });

  it('counts the beats of 3/4', () => {
    const notes = play({}, '3/4');

    expect(notes.map((n) => n.step)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(notes.map((n) => n.velocity === 0.8)).toEqual([true, false, true, false, true, false]);
  });

  it('sends each slot to the tone its mode picks', () => {
    const notes = play({ mode: 'pedal' });

    expect(notes.map((n) => n.note.pitch)).toEqual([72, 76, 72, 79, 72, 76, 72, 79]);
  });

  it('repeats the same random notes for the same seed', () => {
    const tones = [72, 76, 79];
    const first = play({ mode: 'random' });

    expect(play({ mode: 'random' })).toEqual(first);
    expect(first.every((n) => tones.includes(n.note.pitch))).toBe(true);
  });

  it('picks the lowest tone when the generator gives 0', () => {
    const notes = arpeggiate({
      chord: c,
      meter: '4/4',
      settings: { ...DEFAULT_ARP, mode: 'random' },
      range,
      random: () => 0,
    });

    expect(notes.every((n) => n.note.pitch === 72)).toBe(true);
  });

  it('refuses a generator that leaves its range', () => {
    expect(() =>
      arpeggiate({
        chord: c,
        meter: '4/4',
        settings: { ...DEFAULT_ARP, mode: 'random' },
        range,
        random: () => 1,
      }),
    ).toThrow(RangeError);
  });
});
