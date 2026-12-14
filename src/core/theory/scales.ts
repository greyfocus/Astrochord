import { transpose } from '@tonaljs/note';

import type { NoteName } from './types';

export type ScaleName = 'major' | 'minor' | 'dorian' | 'mixolydian' | 'lydian' | 'phrygian';

export const SCALE_NAMES: readonly ScaleName[] = [
  'major',
  'minor',
  'dorian',
  'mixolydian',
  'lydian',
  'phrygian',
];

interface Mode {
  /** The interval down from the scale's tonic to the major key with the same notes. */
  readonly toParent: string;
  /** Which degree of that major key the scale starts on, counting from 0. */
  readonly offset: number;
  /** Whether the scale's tonic chord is major, which picks the parallel key for a tie. */
  readonly majorTonic: boolean;
}

const MODES: Readonly<Record<ScaleName, Mode>> = {
  major: { toParent: '1P', offset: 0, majorTonic: true },
  dorian: { toParent: '-2M', offset: 1, majorTonic: false },
  phrygian: { toParent: '-3M', offset: 2, majorTonic: false },
  lydian: { toParent: '-4P', offset: 3, majorTonic: true },
  mixolydian: { toParent: '-5P', offset: 4, majorTonic: true },
  minor: { toParent: '-6M', offset: 5, majorTonic: false },
};

/** The major key whose notes the scale shares, spelled by Tonal. */
export function parentTonic(tonic: NoteName, scale: ScaleName): NoteName {
  return transpose(tonic, MODES[scale].toParent) as NoteName;
}

/** Where the scale starts among the parent key's seven chords, counting from 0. */
export function modeOffset(scale: ScaleName): number {
  return MODES[scale].offset;
}

/** The scale of the same tonic that is the other colour, used to break a spelling tie. */
export function parallelScale(scale: ScaleName): 'major' | 'minor' {
  return hasMajorTonic(scale) ? 'minor' : 'major';
}

/** Whether the scale's tonic chord is major. */
export function hasMajorTonic(scale: ScaleName): boolean {
  return MODES[scale].majorTonic;
}
