import type { Sequence, NoteEvent } from '$core/arrangement';
import { seconds, step } from '$core/time';
import type { Seconds, Step, StepCount } from '$core/time';

import type { SoundNote } from './engine';

/** Float error below this never drops or repeats a step. */
const TOLERANCE = 1e-9;

/** Where the loop's step 0 sits on the audio clock, and how long a step is. */
export interface Timeline {
  readonly start: Seconds;
  readonly stepLength: Seconds;
}

/** The time of an absolute step (a count from the start that never wraps). */
export function stepTime(timeline: Timeline, absoluteStep: Step): Seconds {
  return seconds(timeline.start + absoluteStep * timeline.stepLength);
}

/** The absolute step sounding at `time`; null before the first step. */
export function stepAt(timeline: Timeline, time: Seconds): Step | null {
  const index = Math.floor((time - timeline.start + TOLERANCE) / timeline.stepLength);

  return index < 0 ? null : step(index);
}

/** The same beat, counted from the step `passed` steps later. */
export function shiftTimeline(timeline: Timeline, passed: Step): Timeline {
  return { start: stepTime(timeline, passed), stepLength: timeline.stepLength };
}

/** The first absolute step that starts at or after `time`, never below 0. */
export function firstStepAtOrAfter(timeline: Timeline, time: Seconds): Step {
  return step(Math.max(0, Math.ceil((time - timeline.start - TOLERANCE) / timeline.stepLength)));
}

/** The events of a sequence by the step they start on. */
export function groupByStep(sequence: Sequence): ReadonlyMap<Step, readonly NoteEvent[]> {
  const groups = new Map<Step, NoteEvent[]>();

  for (const event of sequence.events) {
    groups.set(event.step, [...(groups.get(event.step) ?? []), event]);
  }

  return groups;
}

/** The events sounding at a step of the loop, started on it or earlier. */
export function coveringAt(sequence: Sequence, loopStep: Step): readonly NoteEvent[] {
  return sequence.events.filter((e) => e.step <= loopStep && loopStep < e.step + e.length);
}

/** What the ear hears of these events, to tell whether two bars sound alike. */
export function signatureOf(events: readonly NoteEvent[]): string {
  return events
    .map((e) => `${e.sound}:${String(e.pitch)}:${String(e.velocity)}`)
    .sort()
    .join(' ');
}

/** An event as a note starting at `time`, held for `steps` steps. */
export function toNote(
  event: NoteEvent,
  timeline: Timeline,
  time: Seconds,
  steps: StepCount,
): SoundNote {
  return {
    sound: event.sound,
    pitch: event.pitch,
    velocity: event.velocity,
    time,
    duration: seconds(steps * timeline.stepLength),
    articulation: event.articulation,
  };
}
