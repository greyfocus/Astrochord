import type { ChordRef } from '$core/harmony';
import type { ScaleName } from '$core/theory';

import { PRESET_GROUPS, parseChords } from './table';

export type PresetStyle = 'pop' | 'rock' | 'jazz' | 'soul' | 'lofi' | 'edm';

export const PRESET_STYLES: readonly PresetStyle[] = ['pop', 'rock', 'jazz', 'soul', 'lofi', 'edm'];

export interface Preset {
  readonly id: string;
  readonly style: PresetStyle;
  readonly name: string;
  readonly scale: ScaleName;
  readonly chords: readonly ChordRef[];
  readonly note: string;
}

export const PRESETS: readonly Preset[] = PRESET_GROUPS.flatMap(({ style, seventh, rows }) =>
  rows.map(([id, name, scale, chords, note, rowSeventh]) => ({
    id,
    style,
    name,
    scale,
    chords: parseChords(chords, rowSeventh ?? seventh),
    note,
  })),
);

export function presetsOf(style: PresetStyle): readonly Preset[] {
  return PRESETS.filter((preset) => preset.style === style);
}

function sameChords(a: readonly ChordRef[], b: readonly ChordRef[]): boolean {
  return (
    a.length === b.length &&
    a.every(
      (ref, index) =>
        ref.degree === b[index]?.degree &&
        ref.borrowed === b[index].borrowed &&
        ref.seventh === b[index].seventh,
    )
  );
}

/** The preset with exactly this scale and these chords, if any. */
export function matchPreset(scale: ScaleName, progression: readonly ChordRef[]): Preset | null {
  return (
    PRESETS.find((preset) => preset.scale === scale && sameChords(preset.chords, progression)) ??
    null
  );
}
