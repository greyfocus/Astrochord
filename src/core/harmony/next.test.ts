import { describe, expect, it } from 'vitest';

import { CHORD_KINDS, PITCH_CLASSES, SCALE_NAMES, tonicOf } from '$core/theory';
import type { ChordKind, NoteName } from '$core/theory';

import { MOVE_GROUPS } from './moves';
import type { Move } from './moves';
import { explainProgression, whereNext } from './next';
import { palette } from './palette';
import { chordIn, key } from './test-chords';
import type { Chord, Key } from './types';

function next(k: Key, kind: ChordKind, from: string) {
  const groups = whereNext(k, chordIn(k, kind, from), kind);

  return {
    strong: groups.strong.map((m) => m.to.symbol),
    smooth: groups.smooth.map((m) => m.to.symbol),
    twist: groups.twist.map((m) => m.to.symbol),
  };
}

describe('whereNext in C major', () => {
  it('suggests from C', () => {
    expect(next(key('C'), 'triad', 'C')).toEqual({
      strong: ['F'],
      smooth: ['Em', 'G', 'Am'],
      twist: ['Eb', 'Fm', 'Ab', 'Bb'],
    });
  });

  it('suggests from G', () => {
    expect(next(key('C'), 'triad', 'G')).toEqual({
      strong: ['C'],
      smooth: ['Dm', 'Em', 'Bdim'],
      twist: ['Am', 'Eb', 'Fm', 'Ab', 'Bb'],
    });
  });

  it('suggests from Dm', () => {
    const groups = next(key('C'), 'triad', 'Dm');

    expect(groups.strong).toEqual(['C', 'G']);
    expect(groups.smooth).toEqual(['F', 'Am', 'Bdim']);
  });

  it('suggests sevenths from Cmaj7', () => {
    expect(next(key('C'), 'seventh', 'Cmaj7')).toEqual({
      strong: ['Fmaj7'],
      smooth: ['Dm7', 'Em7', 'G7', 'Am7', 'Bm7b5'],
      twist: ['Ebmaj7', 'Fm7', 'Abmaj7', 'Bb7'],
    });
  });

  it('suggests in A minor from F', () => {
    expect(next(key('A', 'minor'), 'triad', 'F')).toEqual({
      strong: [],
      smooth: ['Am', 'Bdim', 'C', 'Dm'],
      twist: ['A', 'Bm', 'D', 'E'],
    });
  });
});

function expectSpelledAsChords(m: Move, label: string): void {
  const spelled = (notes: readonly NoteName[], chord: Chord) =>
    notes.filter((note) => chord.notes.includes(note));

  expect(spelled(m.left, m.from), label).toEqual(m.left);

  for (const notes of [m.kept, m.arrived, m.outside]) {
    expect(spelled(notes, m.to), label).toEqual(notes);
  }

  expect([...m.kept, ...m.arrived].sort(), label).toEqual([...m.to.notes].sort());
}

describe('whereNext in every key', () => {
  it.each(SCALE_NAMES.flatMap((scale) => CHORD_KINDS.map((kind) => ({ scale, kind }))))(
    'never repeats or lists the explored chord: $scale $kind',
    ({ scale, kind }) => {
      for (const pc of PITCH_CLASSES) {
        const k = { tonic: tonicOf(pc, scale), scale };
        const { diatonic, borrowed } = palette(k, kind);

        for (const from of [...diatonic, ...borrowed]) {
          const groups = whereNext(k, from, kind);
          const moves = MOVE_GROUPS.flatMap((group) => groups[group]);
          const ids = moves.map((m) => `${String(m.to.ref.degree)}${String(m.to.ref.borrowed)}`);

          expect(new Set(ids).size, from.symbol).toBe(ids.length);
          expect(ids).not.toContain(`${String(from.ref.degree)}${String(from.ref.borrowed)}`);

          for (const group of MOVE_GROUPS) {
            expect(
              groups[group].map((m) => m.group),
              from.symbol,
            ).toEqual(groups[group].map(() => group));
          }

          for (const m of moves) expectSpelledAsChords(m, from.symbol);
        }
      }
    },
  );
});

describe('spelling follows the chords', () => {
  it('spells a borrowed chord of D flat major with flats, as the chord does', () => {
    const k = key('Db');
    const m = whereNext(k, chordIn(k, 'triad', 'Db'), 'triad').twist.find(
      (t) => t.to.symbol === 'Fb',
    );

    expect(m?.to.notes).toEqual(['Fb', 'Ab', 'Cb']);
    expect(m?.outside).toEqual(['Fb', 'Cb']);
    expect(m?.kept).toEqual(['Ab']);
    expect(m?.arrived).toEqual(['Fb', 'Cb']);
  });
});

describe('explainProgression', () => {
  const k = key('C');
  const chords = ['C', 'Am', 'F', 'G'].map((symbol) => chordIn(k, 'triad', symbol));

  it('explains each move into a chord and the move back to the first', () => {
    const { into, back } = explainProgression(k, chords);

    expect(into.map((m) => m?.kind ?? null)).toEqual([null, 'shared', 'shared', 'step']);
    expect([back?.kind, back?.cadence]).toEqual(['home', 'perfect']);
    expect(back?.from.symbol).toBe('G');
  });

  it('has no move back with one chord, and nothing with none', () => {
    expect(explainProgression(k, chords.slice(0, 1))).toEqual({ into: [null], back: null });
    expect(explainProgression(k, [])).toEqual({ into: [], back: null });
  });
});
