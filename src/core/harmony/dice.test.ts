import { describe, expect, it } from 'vitest';

import { seededRandom } from '$core/random';
import { CHORD_KINDS, PITCH_CLASSES, SCALE_NAMES, tonicOf } from '$core/theory';
import type { ChordKind } from '$core/theory';

import { normaliseRef } from './borrowed';
import { randomProgression } from './dice';
import { describeMove } from './moves';
import type { Move } from './moves';
import { whereNext } from './next';
import { palette, resolveChord } from './palette';
import { key } from './test-chords';
import type { ChordRef, Key } from './types';

const SEEDS = [1, 2, 3];
const SAMPLE = 200;
const CHORDS_AFTER_FIRST = 3;
const BORROWED_FRACTION_LIMIT = 1 / 3;
const BORROWED_LIMIT = SAMPLE * CHORDS_AFTER_FIRST * BORROWED_FRACTION_LIMIT;
const MIN_DISTINCT = 5;

const idOf = (ref: ChordRef): string =>
  `${String(ref.degree)}${ref.borrowed ? 'b' : ''}${ref.seventh ? '7' : ''}`;

const isOwnTonic = (ref: ChordRef): boolean => ref.degree === 1 && !ref.borrowed;

const cases = SCALE_NAMES.flatMap((scale) => CHORD_KINDS.map((kind) => ({ scale, kind })));

function expectSensible(k: Key, kind: ChordKind, refs: readonly ChordRef[]): void {
  const chords = refs.map((ref) => resolveChord(k, ref));
  const [first, ...rest] = refs;

  expect(refs).toHaveLength(4);
  expect(first).toEqual({ degree: 1, borrowed: false, seventh: kind === 'seventh' });
  expect(refs.map((ref) => normaliseRef(k.scale, ref))).toEqual(refs);

  const into = (from: number, to: number): Move['group'] | undefined => {
    const [before, after] = [chords[from], chords[to]];

    return before === undefined || after === undefined
      ? undefined
      : describeMove(k, before, after).group;
  };

  rest.forEach((ref, i) => {
    expect(isOwnTonic(ref)).toBe(false);
    expect(idOf(ref)).not.toBe(idOf(refs[i] ?? ref));
    expect(into(i, i + 1)).toBeTruthy();
  });
  expect(into(3, 0)).toBe('strong');
}

describe('randomProgression', () => {
  it('gives the same progression for the same seed', () => {
    const k = key('C');

    expect(randomProgression(k, 'triad', seededRandom(7))).toEqual(
      randomProgression(k, 'triad', seededRandom(7)),
    );
  });

  it.each(cases)('stays sensible in every key: $scale $kind', ({ scale, kind }) => {
    for (const pc of PITCH_CLASSES) {
      const k = { tonic: tonicOf(pc, scale), scale };

      for (const seed of SEEDS)
        expectSensible(k, kind, randomProgression(k, kind, seededRandom(seed)));
    }
  });

  it('varies, and borrows in fewer than a third of the chords after the first', () => {
    const k = key('C');
    const rolls = Array.from({ length: SAMPLE }, (_, i) =>
      randomProgression(k, 'triad', seededRandom(i + 1)),
    );
    const borrowed = rolls.flatMap((refs) => refs.slice(1)).filter((ref) => ref.borrowed);

    expect(new Set(rolls.map((refs) => refs.map(idOf).join(' '))).size).toBeGreaterThanOrEqual(
      MIN_DISTINCT,
    );
    expect(borrowed.length).toBeGreaterThan(0);
    expect(borrowed.length).toBeLessThan(BORROWED_LIMIT);
  });
});

describe('the way home', () => {
  it.each(cases)('every chord has a strong suggestion home: $scale $kind', ({ scale, kind }) => {
    for (const pc of PITCH_CLASSES) {
      const k = { tonic: tonicOf(pc, scale), scale };
      const { diatonic, borrowed } = palette(k, kind);
      const all = [...diatonic, ...borrowed];
      const tonic = resolveChord(k, { degree: 1, borrowed: false, seventh: kind === 'seventh' });

      for (const from of all.filter((chord) => !isOwnTonic(chord.ref))) {
        const groups = whereNext(k, from, kind);
        const homeward = [...groups.strong, ...groups.smooth, ...groups.twist].filter(
          (move) => !isOwnTonic(move.to.ref) && describeMove(k, move.to, tonic).group === 'strong',
        );

        expect(homeward.length, `${k.tonic} ${scale} ${from.symbol}`).toBeGreaterThan(0);
      }
    }
  });
});
