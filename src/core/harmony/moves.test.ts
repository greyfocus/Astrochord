import { describe, expect, it } from 'vitest';

import { noteName } from '$core/theory';
import type { ChordKind, ScaleName } from '$core/theory';

import { describeMove } from './moves';
import { palette } from './palette';
import type { Chord, Key } from './types';

const key = (tonic: string, scale: ScaleName = 'major'): Key => ({ tonic: noteName(tonic), scale });
const C_MAJOR = key('C');
const A_MINOR = key('A', 'minor');

function chordIn(k: Key, kind: ChordKind, symbol: string): Chord {
  const { diatonic, borrowed } = palette(k, kind);
  const found = [...diatonic, ...borrowed].find((chord) => chord.symbol === symbol);

  if (found === undefined) throw new Error(`No ${symbol} in the palette`);

  return found;
}

const move = (from: string, to: string, k: Key = C_MAJOR, kind: ChordKind = 'triad') =>
  describeMove(k, chordIn(k, kind, from), chordIn(k, kind, to));
const names = (notes: readonly string[]) => [...notes];

describe('describeMove: coming home and cadences', () => {
  it('names the perfect cadence G to C and the notes that move', () => {
    const m = move('G', 'C');

    expect([m.group, m.kind, m.cadence]).toEqual(['strong', 'home', 'perfect']);
    expect(names(m.kept)).toEqual(['G']);
    expect(names(m.left)).toEqual(['B', 'D']);
    expect(names(m.arrived)).toEqual(['C', 'E']);
    expect(names(m.outside)).toEqual([]);
  });

  it('keeps two notes from G7 to Cmaj7', () => {
    const m = move('G7', 'Cmaj7', C_MAJOR, 'seventh');

    expect(m.cadence).toBe('perfect');
    expect(names(m.kept)).toEqual(['G', 'B']);
    expect(names(m.left)).toEqual(['D', 'F']);
    expect(names(m.arrived)).toEqual(['C', 'E']);
  });

  it('names the plagal cadence from F and from borrowed Fm', () => {
    expect([move('F', 'C').kind, move('F', 'C').cadence]).toEqual(['home', 'plagal']);
    expect([move('Fm', 'C').kind, move('Fm', 'C').cadence]).toEqual(['home', 'plagal']);
  });

  it('comes home from borrowed Bb with no cadence and nothing kept', () => {
    const m = move('Bb', 'C');

    expect([m.group, m.kind, m.cadence]).toEqual(['strong', 'home', null]);
    expect(names(m.kept)).toEqual([]);
  });

  it('comes home in a minor key through a borrowed dominant', () => {
    const m = move('E', 'Am', A_MINOR);

    expect([m.group, m.kind, m.cadence]).toEqual(['strong', 'home', 'perfect']);
    expect(names(m.outside)).toEqual([]);
    expect(names(move('Am', 'E', A_MINOR).outside)).toEqual(['G#']);
  });
});

describe('describeMove: twists, falling fifths and shared notes', () => {
  it('calls G to Am the deceptive cadence', () => {
    const m = move('G', 'Am');

    expect([m.group, m.kind, m.cadence]).toEqual(['twist', 'deceptive', 'deceptive']);
  });

  it('calls a borrowed chord a twist and lists the notes outside the key', () => {
    const fm = move('C', 'Fm');

    expect([fm.group, fm.kind, fm.cadence]).toEqual(['twist', 'borrowed', null]);
    expect(names(fm.outside)).toEqual(['Ab']);
    expect(names(move('C', 'Eb').outside)).toEqual(['Eb', 'Bb']);
  });

  it('calls a root falling a fifth strong', () => {
    const m = move('C', 'F');

    expect([m.group, m.kind, m.cadence]).toEqual(['strong', 'falling-fifth', null]);
  });

  it('calls chords sharing a note smooth', () => {
    const m = move('C', 'Am');

    expect([m.group, m.kind]).toEqual(['smooth', 'shared']);
    expect(names(m.kept)).toEqual(['C', 'E']);
  });

  it('leaves out steps and leaps', () => {
    expect([move('C', 'Dm').group, move('C', 'Dm').kind]).toEqual([null, 'step']);
    expect([move('C', 'Bdim').group, move('C', 'Bdim').kind]).toEqual([null, 'step']);
    expect([move('Bb', 'Em').group, move('Bb', 'Em').kind]).toEqual([null, 'leap']);
  });

  it('knows the same chord', () => {
    const m = move('C', 'C');

    expect([m.group, m.kind]).toEqual([null, 'same']);
  });
});
