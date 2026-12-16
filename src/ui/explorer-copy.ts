import type { Key, Move, MoveGroup } from '$core/harmony';
import { displayName, parallelScale, scaleChords } from '$core/theory';
import type { ChordKind, ChordQuality, IntervalName, NoteName } from '$core/theory';

import type { PairRole } from './keys.js';
import { SCALE_LABELS } from './scale-copy.js';

export const QUALITY_TEXT: Readonly<Record<ChordQuality, string>> = {
  major: 'Major chord: a root, a major third and a perfect fifth.',
  minor: 'Minor chord: a root, a minor third and a perfect fifth.',
  diminished: 'Diminished chord: a root, a minor third and a diminished fifth.',
  'major-seventh': 'Major seventh chord: a major chord with a major seventh on top.',
  'minor-seventh': 'Minor seventh chord: a minor chord with a minor seventh on top.',
  'dominant-seventh': 'Dominant seventh chord: a major chord with a minor seventh on top.',
  'half-diminished': 'Half-diminished chord: a diminished chord with a minor seventh on top.',
};

/** The root in words, with its one-line hint (ADR 0012). */
export const ROOT_TEXT = 'the root, the note the chord is named after.';

/** Each other interval in words, with its one-line hint (ADR 0012). */
export const INTERVAL_TEXT: Readonly<
  Record<Exclude<IntervalName, 'root'>, { name: string; hint: string }>
> = {
  'minor-third': { name: 'minor third', hint: 'Gives a minor chord its darker sound.' },
  'major-third': { name: 'major third', hint: 'Gives a major chord its bright sound.' },
  'diminished-fifth': { name: 'diminished fifth', hint: 'Tense and unstable.' },
  'perfect-fifth': { name: 'perfect fifth', hint: 'Solid and open.' },
  'minor-seventh': { name: 'minor seventh', hint: 'Adds a bluesy pull.' },
  'major-seventh': { name: 'major seventh', hint: 'Adds a dreamy shimmer.' },
};

export const WHERE_NEXT_HINT =
  'Chords that sound good after this one. Add one to put it next in your progression.';

export const GROUP_TEXT: Readonly<Record<MoveGroup, string>> = {
  strong: 'Strong: tension resolving.',
  smooth: 'Smooth: shared notes, little movement.',
  twist: 'Twist: a surprise, or a borrowed colour.',
};

/** A group's bare name, where its sentence would be too long. */
/** The explanation's disclosure title. */
export const EXPLAIN_SUMMARY = 'Explain my progression';

/** The label of the explanation's last item, the move back to the first chord. */
export const BACK_TO_START = 'Back to the start:';

export const GROUP_NAMES: Readonly<Record<MoveGroup, string>> = {
  strong: 'Strong',
  smooth: 'Smooth',
  twist: 'Twist',
};

export const NO_SUGGESTIONS = 'None from here.';

export const NOTHING_TO_EXPLORE = 'Add a chord to explore where it can go next.';

/** What each key does between two chords, in words. */
export const PAIR_ROLE_TITLES: Readonly<Record<PairRole, string>> = {
  stay: 'Stays',
  leave: 'Moves away',
  arrive: 'Arrives',
};

const list = (notes: readonly NoteName[]): string => {
  const names = notes.map((note) => displayName(note));
  const last = names[names.length - 1];

  return names.length === 1 ? (last ?? '') : `${names.slice(0, -1).join(', ')} and ${last ?? ''}`;
};

const rootOf = (chord: Move['from']): string => displayName(chord.notes[0]);

const keyName = (key: Key): string =>
  `${displayName(key.tonic)} ${SCALE_LABELS[key.scale].toLowerCase()}`;

function borrowedLead(key: Key, move: Move): string {
  const parallel = parallelScale(key.scale);
  const parent = `${displayName(key.tonic)} ${parallel}`;
  const verb = move.outside.length === 1 ? 'is' : 'are';

  return `Borrowed from ${parent}: ${list(move.outside)} ${verb} not in ${keyName(key)}, for a ${parallel === 'major' ? 'brighter' : 'darker'} colour.`;
}

function deceptiveLead(key: Key, kind: ChordKind, move: Move): string {
  const [tonicChord] = scaleChords(key.tonic, key.scale, kind);
  const expected = tonicChord === undefined ? '' : displayName(tonicChord.symbol);

  return `Deceptive cadence: the ear expects ${expected}, and ${displayName(move.to.symbol)} arrives instead.`;
}

function homeLead(key: Key, move: Move): string {
  if (move.cadence === 'perfect') return 'Perfect cadence: the strongest way home.';

  if (move.cadence === 'plagal') return 'Plagal cadence: the soft \u201Camen\u201D way home.';

  return `Comes home to ${displayName(key.tonic)}.`;
}

/** The sentence that opens a reason: what kind of move it is. */
function lead(key: Key, kind: ChordKind, move: Move): string {
  const roots = `from ${rootOf(move.from)} to ${rootOf(move.to)}`;

  switch (move.kind) {
    case 'falling-fifth':
      return `The root falls a fifth, ${roots}: the strongest pull between chords.`;
    case 'home':
      return homeLead(key, move);
    case 'deceptive':
      return deceptiveLead(key, kind, move);
    case 'borrowed':
      return borrowedLead(key, move);
    case 'shared':
      return 'Little movement:';
    case 'step':
      return `The root moves a step, ${roots}.`;
    case 'leap':
      return `The root leaps ${roots}.`;
    case 'same':
      return 'The same chord again.';
  }
}

/** Which notes stay, which move where, which are added or drop out. */
function changes(move: Move): string {
  const { kept, left, arrived } = move;

  if (kept.length === 0) return `Every note moves: ${list(left)} to ${list(arrived)}.`;

  const stays = `${list(kept)} ${kept.length === 1 ? 'stays' : 'stay'}`;

  if (arrived.length === 0)
    return `${stays}; ${list(left)} ${left.length === 1 ? 'drops' : 'drop'} out.`;

  if (left.length === 0)
    return `${stays}; ${list(arrived)} ${arrived.length === 1 ? 'is' : 'are'} added.`;

  return `${stays}; ${list(left)} ${left.length === 1 ? 'moves' : 'move'} to ${list(arrived)}.`;
}

/** Why a move sounds the way it does, naming the notes involved. */
export function reasonOf(key: Key, kind: ChordKind, move: Move): string {
  const opening = lead(key, kind, move);

  return move.kind === 'same' ? opening : `${opening} ${changes(move)}`;
}
