import { describe, expect, it } from 'vitest';

import { resolveChord } from '$core/harmony';
import { noteName } from '$core/theory';
import type { ScaleName } from '$core/theory';

import { PRESETS, matchPreset, presetsOf } from './presets';
import type { Preset } from './presets';

const preset = (id: string): Preset => {
  const found = PRESETS.find((p) => p.id === id);

  if (found === undefined) throw new Error(`No preset ${id}`);

  return found;
};

const key = (scale: ScaleName) => ({ tonic: noteName('C'), scale });

const numeralsInC = (id: string) => {
  const { scale, chords } = preset(id);

  return chords.map((ref) => resolveChord(key(scale), ref).roman);
};

describe('presets resolved', () => {
  it.each([
    ['axis', 'I V vi IV'],
    ['minor-two-five-one', 'iiø7 V7 i7'],
    ['borrowed-climb', 'I ♭VI ♭VII I'],
    ['back-door', 'IVmaj7 ♭VII7 Imaj7'],
    ['dark', 'i ♭II'],
    ['float', 'Imaj7 II7'],
    ['gospel', 'I IV iv I'],
    ['neo-soul-walk', 'IVmaj7 iii7 ii7 Imaj7'],
  ])('gives %s the numerals %s', (id, numerals) => {
    expect(numeralsInC(id).join(' ')).toBe(numerals);
  });
});

describe('presetsOf', () => {
  it('lists the five jazz presets in order', () => {
    expect(presetsOf('jazz').map((p) => p.id)).toEqual([
      'two-five-one',
      'turnaround',
      'minor-two-five-one',
      'circle',
      'modal-vamp',
    ]);
  });
});

describe('matchPreset', () => {
  const axis = preset('axis');

  it('finds a preset by its scale and chords', () => {
    expect(matchPreset('major', axis.chords)).toBe(axis);
  });

  it('finds nothing in another scale', () => {
    expect(matchPreset('minor', axis.chords)).toBeNull();
  });

  it('finds nothing for the same chords in another order', () => {
    expect(matchPreset('major', [...axis.chords].reverse())).toBeNull();
  });

  it('finds nothing for a different length or kind', () => {
    expect(matchPreset('major', axis.chords.slice(1))).toBeNull();
    expect(
      matchPreset(
        'major',
        axis.chords.map((ref) => ({ ...ref, seventh: true })),
      ),
    ).toBeNull();
  });
});
