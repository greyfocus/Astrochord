import { ARP_SEED } from '$core/arpeggio';
import { arrangeProgression, chooseSound } from '$core/arrangement';
import type { Part, SoundCatalogue } from '$core/arrangement';
import { palette, resolveChord } from '$core/harmony';
import type { ChordRef } from '$core/harmony';
import type { ChordKind, PitchClass, ScaleName } from '$core/theory';
import type { SoundId, SoundInfo } from '$core/sound';
import type { Bpm, Meter } from '$core/time';
import { voiceProgression } from '$core/voicing';
import type { ArpPartSettings, ChordPartSettings } from '$state/parts';
import * as transitions from '$state/session';
import type { Session } from '$state/session';
import { DEFAULT_STATE } from '$state/saved';
import type { SavedState } from '$state/saved';
import { keyOf } from '$state/settings';

import { soundNotice } from './part-copy.js';

/** The session as runes: every change is applied, and saved when it changes the saved state;
 * each says whether the saved state changed. */
export class Studio {
  session: Session = $state.raw(transitions.sessionFrom(DEFAULT_STATE));
  readonly settings = $derived(this.session.saved.settings);
  readonly progression = $derived(this.session.saved.progression);
  readonly selected = $derived(this.session.selected);
  readonly key = $derived(keyOf(this.settings));
  readonly palette = $derived(palette(this.key, this.settings.chordKind));
  readonly chords = $derived(this.progression.map((ref) => resolveChord(this.key, ref)));
  readonly parts = $derived(this.session.saved.parts);
  private readonly chosenChords = $derived(this.choose('chords', this.parts.chords.sound));
  private readonly chosenArp = $derived(this.choose('arp', this.parts.arp.sound));
  /** The sound each part plays: the saved one, or its replacement. */
  readonly chordSound: SoundInfo = $derived(this.chosenChords.sound);
  readonly arpSound: SoundInfo = $derived(this.chosenArp.sound);
  /** One line for each part whose saved sound the catalogue lacks. */
  readonly soundNotices: readonly string[] = $derived(
    [
      this.chosenChords.replaced ? soundNotice('chords', this.chordSound.name) : null,
      this.chosenArp.replaced ? soundNotice('arp', this.arpSound.name) : null,
    ].filter((line) => line !== null),
  );
  /** The chords voiced once: the chord part plays them and the arpeggiator is built on them. */
  readonly voicings = $derived(
    voiceProgression(this.chords, {
      style: this.parts.chords.voicing,
      voiceLeading: this.parts.chords.voiceLeading,
      range: this.chordSound.range,
    }),
  );
  /** What both parts play: the one sequence the player loops and every view reads. */
  readonly sequence = $derived(this.arrange());
  private readonly save: (state: SavedState) => void;
  private readonly catalogue: SoundCatalogue;

  constructor(initial: SavedState, save: (state: SavedState) => void, catalogue: SoundCatalogue) {
    this.catalogue = catalogue;
    this.session = transitions.sessionFrom(initial);
    this.save = save;
  }

  /** Changing any setting of a part saves its replacement sound, if it has one, in the lost one's place. */
  setChordPart(change: Partial<ChordPartSettings>): boolean {
    const keep = this.chosenChords.replaced ? { sound: this.chordSound.id } : {};

    return this.apply(transitions.setChordPart(this.session, { ...keep, ...change }));
  }

  setArp(change: Partial<ArpPartSettings>): boolean {
    const keep = this.chosenArp.replaced ? { sound: this.arpSound.id } : {};

    return this.apply(transitions.setArp(this.session, { ...keep, ...change }));
  }

  setTonic(tonic: PitchClass): boolean {
    return this.apply(transitions.setTonic(this.session, tonic));
  }

  setScale(scale: ScaleName): boolean {
    return this.apply(transitions.setScale(this.session, scale));
  }

  setMeter(meter: Meter): boolean {
    return this.apply(transitions.setMeter(this.session, meter));
  }

  setTempo(tempo: Bpm): boolean {
    return this.apply(transitions.setTempo(this.session, tempo));
  }

  setChordKind(kind: ChordKind): boolean {
    return this.apply(transitions.setChordKind(this.session, kind));
  }

  add(ref: ChordRef): boolean {
    return this.apply(transitions.add(this.session, ref));
  }

  remove(index: number): boolean {
    return this.apply(transitions.remove(this.session, index));
  }

  move(from: number, to: number): boolean {
    return this.apply(transitions.move(this.session, from, to));
  }

  clear(): boolean {
    return this.apply(transitions.clear(this.session));
  }

  select(index: number | null): boolean {
    return this.apply(transitions.select(this.session, index));
  }

  private choose(part: Part, saved: SoundId | null) {
    return chooseSound(this.catalogue, part, saved);
  }

  private arrange() {
    const { chords, arp } = this.parts;
    const { mode, rate, octaves, gate } = arp;

    return arrangeProgression({
      chords: this.chords,
      voicings: this.voicings,
      meter: this.settings.meter,
      chordPart: { sound: this.chordSound, pattern: chords.pattern },
      arp: arp.on
        ? { sound: this.arpSound, settings: { mode, rate, octaves, gate }, seed: ARP_SEED }
        : null,
    });
  }

  /** Applies the next session and saves it when the saved state changed; says whether it did. */
  private apply(next: Session): boolean {
    const changed = next.saved !== this.session.saved;

    this.session = next;

    if (changed) this.save(next.saved);

    return changed;
  }
}
