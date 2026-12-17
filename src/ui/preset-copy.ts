import { resolveChord } from '$core/harmony';
import type { Preset, PresetStyle } from '$core/presets';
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

/** The button that draws a new progression. */
export const ROLL_PROGRESSION_LABEL = 'Roll a progression';

/** The name of the button that brings back the previous progression. */
export const UNDO_LABEL = 'Undo: bring back your previous progression';

export const ROLL_PROGRESSION_HINT =
  'Four chords that lead into each other and back home, at random.';

/** A preset's button text: name and numerals in the home note, then its scale when not the current one. */
export function presetLabel(preset: Preset, tonic: PitchClass, current: ScaleName): string {
  const key = { tonic: tonicOf(tonic, preset.scale), scale: preset.scale };
  const numerals = preset.chords.map((ref) => displayName(resolveChord(key, ref).roman)).join('–');
  const label = `${preset.name}: ${numerals}`;

  return preset.scale === current ? label : `${label} · ${SCALE_LABELS[preset.scale]}`;
}

/** The line that heads the explanation when the progression is a preset. */
export function presetLine(preset: Preset): string {
  return `${STYLE_LABELS[preset.style]} · ${preset.name}: ${preset.note}`;
}
