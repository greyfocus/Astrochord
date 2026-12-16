import type { Preset, PresetStyle } from '$core/presets';
import { resolveChord } from '$core/harmony';
import { displayName, tonicOf } from '$core/theory';
import type { PitchClass, ScaleName } from '$core/theory';

import { SCALE_LABELS } from './scale-copy.js';

export const PRESETS_SUMMARY = 'Presets: start from a progression in a style';

export const PRESETS_HINT =
  'Loading a preset replaces your progression and sets its scale. The home note stays.';

export const STYLE_LABELS: Readonly<Record<PresetStyle, string>> = {
  pop: 'Pop',
  rock: 'Rock',
  jazz: 'Jazz',
  soul: 'Soul/R&B',
  lofi: 'Lo-fi',
  edm: 'EDM',
};

export const ROLL_PROGRESSION_HINT =
  'Four chords that lead into each other and back home, at random.';
export const ROLL_CHORD_PART_HINT = 'Picks a different voicing and rhythm pattern at random.';
export const ROLL_ARP_HINT = 'Shuffles the random notes again; they then repeat every loop.';

/** A preset's button text: name and numerals in the home note, then its scale when not the current one. */
export function presetLabel(preset: Preset, tonic: PitchClass, current: ScaleName): string {
  const key = { tonic: tonicOf(tonic, preset.scale), scale: preset.scale };
  const numerals = preset.chords.map((ref) => displayName(resolveChord(key, ref).roman)).join('–');
  const label = `${preset.name}: ${numerals}`;

  return preset.scale === current ? label : `${label} · ${SCALE_LABELS[preset.scale]}`;
}
