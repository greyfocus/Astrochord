import { pick, weightedPick } from '$core/random';
import type { Random } from '$core/random';
import type { ChordKind } from '$core/theory';

import { MOVE_GROUPS, classify, scaleNotesOf } from './moves';
import type { Move, MoveGroup } from './moves';
import { palette, resolveChord } from './palette';
import type { Chord, ChordRef, Key } from './types';

/** How many chords a rolled progression has. */
const PROGRESSION_LENGTH = 4;

/** How likely each group of suggestions is to be drawn, when it has a chord. */
const GROUP_WEIGHTS: Readonly<Record<MoveGroup, number>> = { strong: 4, smooth: 2, twist: 1 };

/** What every draw of one roll shares: worked out once, since the palette is slow to build. */
interface Roll {
  readonly scaleNotes: ReturnType<typeof scaleNotesOf>;
  readonly chords: readonly Chord[];
  readonly tonic: Chord;
  readonly random: Random;
}

const sameChord = (a: Chord, b: Chord): boolean =>
  a.ref.degree === b.ref.degree && a.ref.borrowed === b.ref.borrowed;

/** The suggestions after a chord, never the tonic chord, that pass the test. */
function choices(roll: Roll, from: Chord, accept: (move: Move) => boolean): readonly Move[] {
  return roll.chords
    .filter((chord) => !sameChord(chord, from) && !sameChord(chord, roll.tonic))
    .map((chord) => classify(roll.scaleNotes, from, chord))
    .filter((move) => move.group !== null && accept(move));
}

/** A group first, weighted, among those with a chord; then a chord of it, each equally likely. */
function draw(roll: Roll, from: Chord, accept: (move: Move) => boolean): Chord {
  const moves = choices(roll, from, accept);
  const groups = MOVE_GROUPS.filter((group) => moves.some((move) => move.group === group));
  const group = weightedPick(roll.random, groups, (g) => GROUP_WEIGHTS[g]);

  return pick(
    roll.random,
    moves.filter((move) => move.group === group),
  ).to;
}

/** Four chords from the tonic chord, following the suggestions, ending where the loop closes home. */
export function randomProgression(key: Key, kind: ChordKind, random: Random): readonly ChordRef[] {
  const { diatonic, borrowed } = palette(key, kind);
  const tonic = resolveChord(key, { degree: 1, borrowed: false, seventh: kind === 'seventh' });
  const roll: Roll = {
    scaleNotes: scaleNotesOf(key),
    chords: [...diatonic, ...borrowed],
    tonic,
    random,
  };
  const homeward = (move: Move): boolean =>
    classify(roll.scaleNotes, move.to, tonic).group === 'strong';
  const progression = [tonic];

  for (let i = 1; i < PROGRESSION_LENGTH; i += 1) {
    const from = progression[i - 1] as Chord;

    progression.push(draw(roll, from, i === PROGRESSION_LENGTH - 1 ? homeward : () => true));
  }

  return progression.map((chord) => chord.ref);
}
