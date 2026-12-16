import { displayName, midi, pitchName } from '$core/theory';
import type { Midi, MidiRange } from '$core/theory';
import type { VoicedNote } from '$core/voicing';

import type { KeyMark, PairRole } from './keys.js';

/** The pair as the keyboard shows it: the voicings that were played, and the caption. */
export interface PairView {
  readonly caption: string;
  readonly voicings: readonly (readonly VoicedNote[])[];
}

const ROLE_TITLES: Readonly<Record<PairRole, string>> = {
  stay: 'Stays',
  leave: 'Moves away',
  arrive: 'Arrives',
};

/** The legend of the pair keyboard, in reading order. */
export const PAIR_LEGEND: readonly { role: PairRole; title: string }[] = (
  ['stay', 'leave', 'arrive'] as const
).map((role) => ({ role, title: ROLE_TITLES[role] }));

export interface PairKeys {
  readonly pitches: readonly Midi[];
  readonly marks: Readonly<Partial<Record<Midi, KeyMark>>>;
  readonly label: string;
}

/** The sorted notes without repeats. */
export function distinctNotes(notes: readonly VoicedNote[]): readonly VoicedNote[] {
  return notes
    .filter((note, i) => notes.findIndex((other) => other.pitch === note.pitch) === i)
    .sort((a, b) => a.pitch - b.pitch);
}

export const pitchLabel = (note: VoicedNote): string =>
  displayName(pitchName(note.name, note.pitch));

/** The keys of a note list, as a range. */
export function spanOf(pitches: readonly Midi[]): MidiRange {
  return { low: midi(Math.min(...pitches)), high: midi(Math.max(...pitches)) };
}

/** Which notes stay, leave and arrive between two voicings, as marks and as a spoken label. */
export function pairKeys([first = [], second = []]: PairView['voicings']): PairKeys {
  const inFirst = new Set(first.map((note) => note.pitch));
  const inSecond = new Set(second.map((note) => note.pitch));
  const all = distinctNotes([...first, ...second]);

  const roleOf = (note: VoicedNote): PairRole => {
    if (inFirst.has(note.pitch) && inSecond.has(note.pitch)) return 'stay';

    return inFirst.has(note.pitch) ? 'leave' : 'arrive';
  };

  const marks: Partial<Record<Midi, KeyMark>> = {};

  for (const note of all) marks[note.pitch] = { pair: roleOf(note) };

  const label = PAIR_LEGEND.map(({ role, title }) => {
    const names = all.filter((note) => roleOf(note) === role).map(pitchLabel);

    return names.length === 0 ? '' : `${title}: ${names.join(', ')}.`;
  })
    .filter((part) => part !== '')
    .join(' ');

  return { pitches: all.map((note) => note.pitch), marks, label };
}
