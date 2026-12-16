import { SEMITONES_PER_OCTAVE, pitchClass, scaleChords } from '$core/theory';
import type { NoteName, PitchClass } from '$core/theory';

import type { Chord, Key } from './types';

export type MoveGroup = 'strong' | 'smooth' | 'twist';

export const MOVE_GROUPS: readonly MoveGroup[] = ['strong', 'smooth', 'twist'];

export type MoveKind =
  'same' | 'borrowed' | 'deceptive' | 'home' | 'falling-fifth' | 'shared' | 'step' | 'leap';

export type Cadence = 'perfect' | 'plagal' | 'deceptive';

export interface Move {
  readonly from: Chord;
  readonly to: Chord;
  readonly group: MoveGroup | null;
  readonly kind: MoveKind;
  readonly cadence: Cadence | null;
  /** The notes of `to` that `from` has, in `to`'s order. */
  readonly kept: readonly NoteName[];
  /** The notes of `from` that `to` lacks. */
  readonly left: readonly NoteName[];
  /** The notes of `to` that `from` lacks. */
  readonly arrived: readonly NoteName[];
  /** The notes of `to` outside the key's scale. */
  readonly outside: readonly NoteName[];
}

/** A root that falls a fifth: seven semitones down, as pitch classes. */
const FALLING_FIFTH = 7;

/** Roots this many semitones apart or fewer are a step. */
const STEP_LIMIT = 2;

const SCALE_DEGREE_SIX = 6;
const SCALE_DEGREE_FIVE = 5;
const SCALE_DEGREE_FOUR = 4;

type Rule = readonly [(from: Chord, to: Chord) => boolean, MoveKind, MoveGroup | null];

const root = (chord: Chord): PitchClass => pitchClass(chord.notes[0]);

const classes = (chord: Chord): readonly PitchClass[] => chord.notes.map(pitchClass);

const isOwn = (chord: Chord, degree: number): boolean =>
  !chord.ref.borrowed && chord.degree === degree;

const isDominant = (chord: Chord): boolean =>
  chord.degree === SCALE_DEGREE_FIVE &&
  (chord.quality === 'major' || chord.quality === 'dominant-seventh');

const fallsFifth = (from: Chord, to: Chord): boolean =>
  (root(from) - root(to) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE === FALLING_FIFTH;

const isSame = (from: Chord, to: Chord): boolean => {
  const fromClasses = classes(from);
  const toClasses = classes(to);

  return (
    root(from) === root(to) &&
    fromClasses.length === toClasses.length &&
    toClasses.every((pc) => fromClasses.includes(pc))
  );
};

const shares = (from: Chord, to: Chord): boolean => {
  const fromClasses = classes(from);

  return classes(to).some((pc) => fromClasses.includes(pc));
};

const isStep = (from: Chord, to: Chord): boolean => {
  const apart = (root(to) - root(from) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;

  return Math.min(apart, SEMITONES_PER_OCTAVE - apart) <= STEP_LIMIT;
};

/** The first rule that matches wins. */
const RULES: readonly Rule[] = [
  [isSame, 'same', null],
  [(_from, to) => to.ref.borrowed, 'borrowed', 'twist'],
  [(from, to) => isDominant(from) && isOwn(to, SCALE_DEGREE_SIX), 'deceptive', 'twist'],
  [(from, to) => isOwn(to, 1) && from.harmonicFunction !== 'tonic', 'home', 'strong'],
  [fallsFifth, 'falling-fifth', 'strong'],
  [shares, 'shared', 'smooth'],
  [isStep, 'step', null],
];

const LEAP_RULE: Rule = [() => true, 'leap', null];

function cadenceOf(kind: MoveKind, from: Chord): Cadence | null {
  if (kind === 'deceptive') return 'deceptive';

  if (kind !== 'home') return null;

  if (isDominant(from)) return 'perfect';

  return from.degree === SCALE_DEGREE_FOUR ? 'plagal' : null;
}

/** The pitch classes of the key's own scale. */
export function scaleNotesOf(key: Key): readonly PitchClass[] {
  return scaleChords(key.tonic, key.scale, 'triad').map(({ notes }) => pitchClass(notes[0]));
}

/** Classifies a move with the key's scale notes already worked out. */
export function classify(scaleNotes: readonly PitchClass[], from: Chord, to: Chord): Move {
  const [, kind, group] = RULES.find(([test]) => test(from, to)) ?? LEAP_RULE;
  const fromClasses = classes(from);
  const toClasses = classes(to);

  return {
    from,
    to,
    group,
    kind,
    cadence: cadenceOf(kind, from),
    kept: to.notes.filter((_, i) => fromClasses.includes(toClasses[i] as PitchClass)),
    left: from.notes.filter((_, i) => !toClasses.includes(fromClasses[i] as PitchClass)),
    arrived: to.notes.filter((_, i) => !fromClasses.includes(toClasses[i] as PitchClass)),
    outside: to.notes.filter((_, i) => !scaleNotes.includes(toClasses[i] as PitchClass)),
  };
}

export function describeMove(key: Key, from: Chord, to: Chord): Move {
  return classify(scaleNotesOf(key), from, to);
}
