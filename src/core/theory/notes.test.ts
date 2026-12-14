import { describe, expect, it } from 'vitest';

import { MIDI_RANGE, midi, noteName, pitchClass, pitchName } from './notes';

describe('noteName', () => {
  it.each(['C', 'Bb', 'F#', 'E#', 'F##'])('accepts %s', (text) => {
    expect(noteName(text)).toBe(text);
  });

  it.each(['H', 'C4', '', 'c', 'Fx'])('rejects %j', (text) => {
    expect(() => noteName(text)).toThrow(RangeError);
  });
});

describe('pitchClass', () => {
  it.each([
    ['C', 0],
    ['Bb', 10],
    ['E#', 5],
    ['Cb', 11],
  ])('%s is %i', (text, expected) => {
    expect(pitchClass(noteName(text))).toBe(expected);
  });
});

describe('midi', () => {
  it('accepts an integer from 0 to 127', () => {
    expect(midi(60)).toBe(60);
    expect(midi(0)).toBe(0);
    expect(midi(127)).toBe(127);
  });

  it.each([128, -1, 60.5, Number.NaN])('rejects %f', (n) => {
    expect(() => midi(n)).toThrow(RangeError);
  });
});

describe('pitchName', () => {
  it.each([
    ['C', 60, 'C3'],
    ['A', 69, 'A3'],
    ['C', 0, 'C-2'],
    ['Bb', 58, 'Bb2'],
    ['B#', 60, 'B#2'],
    ['Cb', 71, 'Cb4'],
    ['E#', 65, 'E#3'],
    ['Bbb', 57, 'Bbb2'],
  ])('spells %s at %i as %s', (name, pitch, spelled) => {
    expect(pitchName(noteName(name), midi(pitch))).toBe(spelled);
  });

  it('throws when the name is not the pitch', () => {
    expect(() => pitchName(noteName('C'), midi(61))).toThrow(RangeError);
  });
});

describe('MIDI_RANGE', () => {
  it('spans every MIDI key', () => {
    expect(MIDI_RANGE).toEqual({ low: 0, high: 127 });
    expect(() => midi(MIDI_RANGE.high + 1)).toThrow(RangeError);
  });
});
