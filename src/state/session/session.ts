import { normaliseRef } from '$core/harmony';
import type { ChordRef } from '$core/harmony';
import type { ChordKind, PitchClass, ScaleName } from '$core/theory';
import type { Bpm, Meter } from '$core/time';
import type { ArpPartSettings, ChordPartSettings, Parts } from '$state/parts';
import {
  addChord,
  barAfterMove,
  barAfterRemoval,
  isIndex,
  moveChord,
  removeChord,
} from '$state/progression';
import type { Progression } from '$state/progression';
import type { SavedState } from '$state/saved';
import type { Settings } from '$state/settings';

/** The saved state plus which chord, if any, is selected. */
export interface Session {
  readonly saved: SavedState;
  readonly selected: number | null;
}

export function sessionFrom(saved: SavedState): Session {
  return { saved, selected: null };
}

function differs<T extends object>(current: T, change: Partial<T>): boolean {
  const keys = Object.keys(change) as (keyof T)[];

  return keys.some((key) => current[key] !== change[key]);
}

function withSettings(session: Session, change: Partial<Settings>): Session {
  if (!differs(session.saved.settings, change)) return session;

  return {
    ...session,
    saved: { ...session.saved, settings: { ...session.saved.settings, ...change } },
  };
}

function withParts(session: Session, change: Partial<Parts>): Session {
  const { parts } = session.saved;

  return { ...session, saved: { ...session.saved, parts: { ...parts, ...change } } };
}

function withProgression(
  session: Session,
  progression: Progression,
  selected: number | null,
): Session {
  return { saved: { ...session.saved, progression }, selected };
}

export function setTonic(session: Session, tonic: PitchClass): Session {
  return withSettings(session, { tonic });
}

/** Keeps each chord's degree and reads it in the new scale. */
export function setScale(session: Session, scale: ScaleName): Session {
  if (scale === session.saved.settings.scale) return session;

  const next = withSettings(session, { scale });
  const progression = session.saved.progression.map((ref) => normaliseRef(scale, ref));

  return withProgression(next, progression, session.selected);
}

export function setMeter(session: Session, meter: Meter): Session {
  return withSettings(session, { meter });
}

export function setTempo(session: Session, tempo: Bpm): Session {
  return withSettings(session, { tempo });
}

export function setChordKind(session: Session, chordKind: ChordKind): Session {
  return withSettings(session, { chordKind });
}

export function setChordPart(session: Session, change: Partial<ChordPartSettings>): Session {
  const { chords } = session.saved.parts;

  return differs(chords, change)
    ? withParts(session, { chords: { ...chords, ...change } })
    : session;
}

export function setArp(session: Session, change: Partial<ArpPartSettings>): Session {
  const { arp } = session.saved.parts;

  return differs(arp, change) ? withParts(session, { arp: { ...arp, ...change } }) : session;
}

export function add(session: Session, ref: ChordRef): Session {
  const progression = addChord(session.saved.progression, ref);

  return progression === session.saved.progression
    ? session
    : withProgression(session, progression, session.selected);
}

export function remove(session: Session, index: number): Session {
  const progression = removeChord(session.saved.progression, index);

  if (progression === session.saved.progression) return session;

  const { selected } = session;

  return withProgression(
    session,
    progression,
    selected === null ? null : barAfterRemoval(selected, index),
  );
}

export function move(session: Session, from: number, to: number): Session {
  const progression = moveChord(session.saved.progression, from, to);

  if (progression === session.saved.progression) return session;

  const { selected } = session;

  return withProgression(
    session,
    progression,
    selected === null ? null : barAfterMove(selected, from, to),
  );
}

export function clear(session: Session): Session {
  if (session.saved.progression.length === 0 && session.selected === null) return session;

  return withProgression(session, [], null);
}

export function select(session: Session, selected: number | null): Session {
  if (selected === session.selected) return session;

  if (selected !== null && !isIndex(session.saved.progression, selected)) return session;

  return { ...session, selected };
}
