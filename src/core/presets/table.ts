import type { ChordRef } from '$core/harmony';
import type { Degree } from '$core/theory';

import { POP_ROCK_JAZZ } from './pop-rock-jazz';
import { SOUL_LOFI_EDM } from './soul-lofi-edm';
import type { PresetGroup } from './types';

const CHORD_TEXT = /^([1-7])(b?)$/;

/** Reads `'1 6b 7b 1'`: degrees 1 to 7 separated by spaces, `b` marking a borrowed chord. */
export function parseChords(text: string, seventh: boolean): readonly ChordRef[] {
  return text.split(' ').map((part) => {
    const match = CHORD_TEXT.exec(part);

    if (match === null) throw new RangeError(`Not a chord of the preset table: "${part}"`);

    return { degree: Number(match[1]) as Degree, borrowed: match[2] === 'b', seventh };
  });
}

export const PRESET_GROUPS: readonly PresetGroup[] = [...POP_ROCK_JAZZ, ...SOUL_LOFI_EDM];
