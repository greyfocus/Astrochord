import type { ChordRef } from '$core/harmony';
import type { Degree, ScaleName } from '$core/theory';

import { GROUPS_FIRST } from './groups-first';
import { GROUPS_SECOND } from './groups-second';
import type { PresetStyle } from './presets';

/** One preset: id, name, scale, chords in the table's notation, note, and a seventh flag that overrides its group's. */
export type PresetRow = readonly [
  id: string,
  name: string,
  scale: ScaleName,
  chords: string,
  note: string,
  seventh?: boolean,
];

export interface PresetGroup {
  readonly style: PresetStyle;
  readonly seventh: boolean;
  readonly rows: readonly PresetRow[];
}

const CHORD_TEXT = /^([1-7])(b?)$/;

/** Reads `'1 6b 7b 1'`: degrees 1 to 7 separated by spaces, `b` marking a borrowed chord. */
export function parseChords(text: string, seventh: boolean): readonly ChordRef[] {
  return text.split(' ').map((part) => {
    const match = CHORD_TEXT.exec(part);

    if (match === null) throw new RangeError(`Not a chord of the preset table: "${part}"`);

    return { degree: Number(match[1]) as Degree, borrowed: match[2] === 'b', seventh };
  });
}

export const PRESET_GROUPS: readonly PresetGroup[] = [...GROUPS_FIRST, ...GROUPS_SECOND];
