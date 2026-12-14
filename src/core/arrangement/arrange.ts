import { blockPattern } from '$core/rhythm';
import type { Pattern } from '$core/rhythm';
import type { Articulation, SoundId, SoundInfo, Velocity } from '$core/sound';
import { closeVoicing } from '$core/voicing';
import type { VoicedChord } from '$core/voicing';
import type { Midi } from '$core/theory';
import { step, stepCount, stepsPerBar } from '$core/time';
import type { Meter, Step, StepCount } from '$core/time';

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

/** A loop position in an old sequence mapped to one in its replacement; null means no match. */
export type PositionMap = (position: Step) => Step | null;

const PREVIEW_BAR_FRACTION = 0.5;

/** How long a tapped chord sounds: half a bar. */
export function previewLength(meter: Meter): StepCount {
  return stepCount(stepsPerBar(meter) * PREVIEW_BAR_FRACTION);
}

const ARTICULATION: Articulation = 'sustain';

/** The preview strikes like the block pattern, but holds for half a bar. */
function previewPattern(meter: Meter): Pattern {
  return {
    name: 'Preview',
    meter,
    hits: blockPattern(meter).hits.map((hit) => ({ ...hit, length: previewLength(meter) })),
  };
}

function byStepThenPitch(a: NoteEvent, b: NoteEvent): number {
  return a.step - b.step || a.pitch - b.pitch;
}

function barEvents(
  chord: VoicedChord,
  bar: number,
  sound: SoundInfo,
  pattern: Pattern,
): readonly NoteEvent[] {
  const pitches = closeVoicing(chord, sound.range).map((n) => n.pitch);

  return pattern.hits.flatMap((hit) =>
    pitches.map((pitch) => ({
      step: step(bar * stepsPerBar(pattern.meter) + hit.step),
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
  chords: readonly VoicedChord[];
  sound: SoundInfo;
  pattern: Pattern;
}): Sequence {
  const { chords, sound, pattern } = input;
  const events = chords.flatMap((chord, bar) => barEvents(chord, bar, sound, pattern));

  return {
    events: [...events].sort(byStepThenPitch),
    length: stepCount(chords.length * stepsPerBar(pattern.meter)),
  };
}

/** The chord once, from step 0, for half a bar. */
export function arrangePreview(input: {
  chord: VoicedChord;
  sound: SoundInfo;
  meter: Meter;
}): Sequence {
  const { chord, sound, meter } = input;

  return {
    events: barEvents(chord, 0, sound, previewPattern(meter)),
    length: previewLength(meter),
  };
}
