import { palette, resolveChord } from '$core/harmony';
import type { ChordRef } from '$core/harmony';
import type { ChordKind, PitchClass, ScaleName } from '$core/theory';
import type { Bpm, Meter } from '$core/time';
import * as transitions from '$state/session';
import type { Session } from '$state/session';
import { DEFAULT_STATE } from '$state/saved';
import type { SavedState } from '$state/saved';
import { keyOf } from '$state/settings';

/** The session as runes: every change is applied, and saved when it changes the saved state. */
export class Studio {
  session: Session = $state.raw(transitions.sessionFrom(DEFAULT_STATE));
  readonly settings = $derived(this.session.saved.settings);
  readonly progression = $derived(this.session.saved.progression);
  readonly selected = $derived(this.session.selected);
  readonly key = $derived(keyOf(this.settings));
  readonly palette = $derived(palette(this.key, this.settings.chordKind));
  readonly chords = $derived(this.progression.map((ref) => resolveChord(this.key, ref)));
  private readonly save: (state: SavedState) => void;

  constructor(initial: SavedState, save: (state: SavedState) => void) {
    this.session = transitions.sessionFrom(initial);
    this.save = save;
  }

  setTonic(tonic: PitchClass): void {
    this.apply(transitions.setTonic(this.session, tonic));
  }

  setScale(scale: ScaleName): void {
    this.apply(transitions.setScale(this.session, scale));
  }

  setMeter(meter: Meter): void {
    this.apply(transitions.setMeter(this.session, meter));
  }

  setTempo(tempo: Bpm): void {
    this.apply(transitions.setTempo(this.session, tempo));
  }

  setChordKind(kind: ChordKind): void {
    this.apply(transitions.setChordKind(this.session, kind));
  }

  add(ref: ChordRef): void {
    this.apply(transitions.add(this.session, ref));
  }

  remove(index: number): void {
    this.apply(transitions.remove(this.session, index));
  }

  move(from: number, to: number): void {
    this.apply(transitions.move(this.session, from, to));
  }

  clear(): void {
    this.apply(transitions.clear(this.session));
  }

  select(index: number | null): void {
    this.apply(transitions.select(this.session, index));
  }

  private apply(next: Session): void {
    const changed = next.saved !== this.session.saved;

    this.session = next;

    if (changed) this.save(next.saved);
  }
}
