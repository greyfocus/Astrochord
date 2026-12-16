import type { ScaleName } from '$core/theory';

export type PresetStyle = 'pop' | 'rock' | 'jazz' | 'soul' | 'lofi' | 'edm';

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
