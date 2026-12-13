import type { NoteEvent, Sequence } from '$core/arrangement';
import { seconds, secondsPerStep, step, stepCount } from '$core/time';
import type { Bpm, Step } from '$core/time';

import type { Clock, SoundEngine, Ticker } from './engine';
import {
  coveringAt,
  firstStepAtOrAfter,
  groupByStep,
  shiftTimeline,
  signatureOf,
  stepAt,
  stepTime,
  toNote,
} from './schedule';
import type { Timeline } from './schedule';

export type PlayOutcome = 'started' | 'empty' | 'not-loaded';

/** How far ahead of the clock notes are handed to the engine (ADR 0022). */
export const LOOKAHEAD = seconds(0.1);

/** From the tap to the first note. */
export const START_DELAY = seconds(0.05);

export const TICK_INTERVAL_MS = 25;

interface Run {
  /** Moves forward by whole loop passes when the sequence changes. */
  timeline: Timeline;
  sequence: Sequence;
  byStep: ReadonlyMap<Step, readonly NoteEvent[]>;
  /** The next step of the timeline to hand over; it never wraps. */
  nextStep: Step;
}

/** Loops a sequence through a sound engine, a little ahead of the clock. */
export class Player {
  private readonly engine: SoundEngine;
  private readonly clock: Clock;
  private readonly ticker: Ticker;
  private run: Run | null = null;

  constructor(setup: { engine: SoundEngine; clock: Clock; ticker: Ticker }) {
    this.engine = setup.engine;
    this.clock = setup.clock;
    this.ticker = setup.ticker;
  }

  /** Loops `sequence` from its first step. Playing already, it starts over. */
  play(sequence: Sequence, tempo: Bpm): PlayOutcome {
    const refused = this.refusal(sequence);

    if (refused !== null) return refused;

    if (this.run !== null) this.stop();

    const timeline = this.timelineFromNow(tempo);

    this.run = { timeline, sequence, byStep: groupByStep(sequence), nextStep: step(0) };
    this.ticker.start(() => {
      this.schedule();
    });
    this.schedule();

    return 'started';
  }

  /**
   * Swaps the loop without moving the beat. An empty sequence stops.
   *
   * The playhead keeps its position in the loop, counted in steps from the
   * loop's start. Adding a chord at the end leaves the sounding bar alone.
   * Removing a chord before the playhead moves it to a different bar: the
   * position stays, taken modulo the new length (position 38 of three bars,
   * with the first removed, becomes 6, in the first bar of the two left).
   * A changed bar is released and the new one joins at the next step.
   */
  setSequence(sequence: Sequence): void {
    const run = this.run;

    if (run === null) return;

    if (this.refusal(sequence) !== null) {
      this.stop();

      return;
    }

    const now = this.clock.now();
    const absolute = stepAt(run.timeline, now);
    const position = this.loopPosition(run, absolute);
    const changed = this.barChanged(run, sequence, position);

    this.engine.cancelFrom(now);

    if (absolute !== null) run.timeline = shiftTimeline(run.timeline, this.passes(run, absolute));

    run.sequence = sequence;
    run.byStep = groupByStep(sequence);
    run.nextStep = firstStepAtOrAfter(run.timeline, now);

    if (changed) {
      this.engine.releaseAll(now);
      this.joinBar(run, step(0));
    }

    this.schedule();
  }

  stop(): void {
    const now = this.clock.now();

    this.run = null;
    this.ticker.stop();
    this.engine.cancelFrom(now);
    this.engine.releaseAll(now);
  }

  /** Hands every event over once, without the ticker or the loop. */
  preview(sequence: Sequence, tempo: Bpm): PlayOutcome {
    const refused = this.refusal(sequence);

    if (refused !== null) return refused;

    const timeline = this.timelineFromNow(tempo);

    for (const event of sequence.events) {
      this.engine.play(toNote(event, timeline, stepTime(timeline, event.step), event.length));
    }

    return 'started';
  }

  isPlaying(): boolean {
    return this.run !== null;
  }

  /** The loop step sounding now; null when stopped or before the first step. */
  currentStep(): Step | null {
    if (this.run === null) return null;

    return this.loopPosition(this.run, stepAt(this.run.timeline, this.clock.now()));
  }

  private refusal(sequence: Sequence): PlayOutcome | null {
    if (sequence.events.length === 0) return 'empty';

    const loaded = sequence.events.every((e) => this.engine.isLoaded(e.sound));

    return loaded ? null : 'not-loaded';
  }

  private timelineFromNow(tempo: Bpm): Timeline {
    return { start: seconds(this.clock.now() + START_DELAY), stepLength: secondsPerStep(tempo) };
  }

  /** The step of the loop for an absolute step; null before the first step. */
  private loopPosition(run: Run, absolute: Step | null): Step | null {
    return absolute === null ? null : step(absolute % run.sequence.length);
  }

  /** The steps of the whole loop passes behind the playhead. */
  private passes(run: Run, absolute: Step): Step {
    return step(absolute - (absolute % run.sequence.length));
  }

  /** Whether the bar under the playhead sounds different in the new sequence. */
  private barChanged(run: Run, sequence: Sequence, position: Step | null): boolean {
    if (position === null) return false;

    const before = coveringAt(run.sequence, position);
    const after = coveringAt(sequence, step(position % sequence.length));

    return signatureOf(before) !== signatureOf(after);
  }

  /**
   * Hands over what covers the next step but began earlier in its bar,
   * limited to what started at or after the step `since`, the earliest
   * absolute start to join.
   */
  private joinBar(run: Run, since: Step): void {
    const loopStep = step(run.nextStep % run.sequence.length);
    const time = stepTime(run.timeline, run.nextStep);

    for (const event of coveringAt(run.sequence, loopStep)) {
      const started = run.nextStep - (loopStep - event.step);

      if (event.step < loopStep && started >= since) {
        this.engine.play(
          toNote(event, run.timeline, time, stepCount(event.step + event.length - loopStep)),
        );
      }
    }
  }

  /**
   * Hands over every step that starts before now plus the lookahead. Steps
   * already past (a long gap between ticks) are skipped, and what still
   * sounds of the bar is joined instead. Stops when a sound is not loaded.
   */
  private schedule(): void {
    const run = this.run;

    if (run === null) return;

    if (this.refusal(run.sequence) !== null) {
      this.stop();

      return;
    }

    const now = this.clock.now();
    const first = firstStepAtOrAfter(run.timeline, now);

    if (run.nextStep < first) {
      const skipped = run.nextStep;

      run.nextStep = first;
      this.joinBar(run, skipped);
    }

    const end = firstStepAtOrAfter(run.timeline, seconds(now + LOOKAHEAD));

    while (run.nextStep < end) {
      const time = stepTime(run.timeline, run.nextStep);

      for (const event of run.byStep.get(step(run.nextStep % run.sequence.length)) ?? []) {
        this.engine.play(toNote(event, run.timeline, time, event.length));
      }

      run.nextStep = step(run.nextStep + 1);
    }
  }
}
