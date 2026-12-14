import type { Pattern } from '$core/rhythm';
import { BLOCK_PATTERN } from '$core/rhythm';
import type { Articulation, SoundId, SoundInfo, Velocity } from '$core/sound';
import { closeVoicing } from '$core/voicing';
import type { Midi, ScaleChord } from '$core/theory';
import { step, stepCount, STEPS_PER_BAR } from '$core/time';
import type { Step, StepCount } from '$core/time';

/** One note to play and to show: the single record that screen and audio share. */
export interface NoteEvent {
  readonly step: Step;
  readonly length: StepCount;
  readonly pitch: Midi;
  readonly velocity: Velocity;
  readonly articulation: Articulation;
  readonly sound: SoundId;
}

/** Note events sorted by step, then pitch, and the loop length in steps. */
export interface Sequence {
  readonly events: readonly NoteEvent[];
  readonly length: StepCount;
}

/** How long a tapped chord sounds: half a bar. */
export const PREVIEW_LENGTH = stepCount(8);

const ARTICULATION: Articulation = 'sustain';

/** The preview strikes like the block pattern, but holds for half a bar. */
const PREVIEW_PATTERN: Pattern = {
  name: 'Preview',
  hits: BLOCK_PATTERN.hits.map((hit) => ({ ...hit, length: PREVIEW_LENGTH })),
};

function byStepThenPitch(a: NoteEvent, b: NoteEvent): number {
  return a.step - b.step || a.pitch - b.pitch;
}

function barEvents(
  chord: ScaleChord,
  bar: number,
  sound: SoundInfo,
  pattern: Pattern,
): readonly NoteEvent[] {
  const pitches = closeVoicing(chord, sound.range);

  return pattern.hits.flatMap((hit) =>
    pitches.map((pitch) => ({
      step: step(bar * STEPS_PER_BAR + hit.step),
      length: hit.length,
      pitch,
      velocity: hit.velocity,
      articulation: ARTICULATION,
      sound: sound.id,
    })),
  );
}

/** One bar per chord, played with the pattern. */
export function arrangeProgression(input: {
  chords: readonly ScaleChord[];
  sound: SoundInfo;
  pattern: Pattern;
}): Sequence {
  const { chords, sound, pattern } = input;
  const events = chords.flatMap((chord, bar) => barEvents(chord, bar, sound, pattern));

  return {
    events: [...events].sort(byStepThenPitch),
    length: stepCount(chords.length * STEPS_PER_BAR),
  };
}

/** The chord once, from step 0, for half a bar. */
export function arrangePreview(input: { chord: ScaleChord; sound: SoundInfo }): Sequence {
  const { chord, sound } = input;

  return { events: barEvents(chord, 0, sound, PREVIEW_PATTERN), length: PREVIEW_LENGTH };
}
