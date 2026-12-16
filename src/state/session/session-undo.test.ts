import { describe, expect, it } from 'vitest';
import { noteName, pitchClass } from '$core/theory';
import { bpm } from '$core/time';
import { MAX_CHORDS } from '$state/progression';
import { DEFAULT_STATE } from '$state/saved';
import {
  add,
  clear,
  insert,
  move,
  remove,
  replaceProgression,
  select,
  setArp,
  setChordPart,
  setMeter,
  sessionFrom,
  setChordKind,
  setScale,
  setTempo,
  setTonic,
  undo,
  type Session,
} from './session';

const one = { degree: 1, borrowed: false, seventh: false } as const;
const four = { degree: 4, borrowed: false, seventh: false } as const;
const five = { degree: 5, borrowed: false, seventh: false } as const;
const start = sessionFrom(DEFAULT_STATE);

function withChords(selected: number | null): Session {
  return { ...start, selected, saved: { ...start.saved, progression: [one, four, five] } };
}

function undoable(): Session {
  return replaceProgression(withChords(1), [five, four], 'minor');
}

describe('insert', () => {
  it('inserts a chord and selects it when one was selected', () => {
    const next = insert(withChords(0), 1, five);

    expect(next.saved.progression).toEqual([one, five, four, five]);
    expect(next.selected).toBe(1);
  });

  it('keeps nothing selected when nothing was', () => {
    expect(insert(withChords(null), 3, one).selected).toBeNull();
  });

  it('returns the same session when full or the index is bad', () => {
    const s = withChords(1);
    const fullSession = {
      ...s,
      saved: { ...s.saved, progression: Array.from({ length: MAX_CHORDS }, () => one) },
    };

    expect(insert(fullSession, 1, four)).toBe(fullSession);
    expect(insert(s, 9, four)).toBe(s);
  });
});

describe('replaceProgression', () => {
  it('sets the progression and scale, clears the selection and keeps an undo point', () => {
    const before = withChords(1);
    const next = replaceProgression(before, [five, four], 'minor');

    expect(next.saved.progression).toEqual([five, four]);
    expect(next.saved.settings.scale).toBe('minor');
    expect(next.selected).toBeNull();
    expect(next.undo).toEqual({
      scale: before.saved.settings.scale,
      progression: before.saved.progression,
      selected: 1,
    });
  });

  it('keeps the scale when none is given', () => {
    const next = replaceProgression(withChords(null), [five]);

    expect(next.saved.settings.scale).toBe(DEFAULT_STATE.settings.scale);
  });

  it('returns the same session for equal refs and the same scale, even with a selection', () => {
    const s = withChords(1);
    const copies = s.saved.progression.map((ref) => ({ ...ref }));

    expect(replaceProgression(s, copies)).toBe(s);
    expect(replaceProgression(s, copies, s.saved.settings.scale)).toBe(s);
  });

  it('replaces equal refs when the scale differs', () => {
    expect(
      replaceProgression(withChords(null), [one, four, five], 'minor').saved.settings.scale,
    ).toBe('minor');
  });

  it('replaces refs that differ in the seventh', () => {
    const next = replaceProgression(withChords(null), [one, four, { ...five, seventh: true }]);

    expect(next.saved.progression[2]?.seventh).toBe(true);
  });
});

describe('clear and undo', () => {
  it('clear keeps an undo point that restores the selection', () => {
    const cleared = clear(withChords(1));

    expect(cleared.saved.progression).toEqual([]);
    expect(undo(cleared).selected).toBe(1);
    expect(undo(cleared).saved.progression).toEqual([one, four, five]);
  });

  it('undo after a preset restores the scale and drops the point', () => {
    const before = withChords(2);
    const restored = undo(replaceProgression(before, [five, four], 'minor'));

    expect(restored.saved.settings.scale).toBe(before.saved.settings.scale);
    expect(restored.saved.progression).toBe(before.saved.progression);
    expect(restored.selected).toBe(2);
    expect(restored.undo).toBeNull();
  });

  it('undo without a point returns the same session', () => {
    expect(undo(start)).toBe(start);
  });
});

describe('what keeps or drops the undo point', () => {
  it('keeps it through tempo, chord kind and selection changes', () => {
    const s = undoable();

    expect(setTempo(s, bpm(120)).undo).toBe(s.undo);
    expect(setChordKind(s, 'seventh').undo).toBe(s.undo);
    expect(select(s, 0).undo).toBe(s.undo);
  });

  it('keeps it through meter, chord part and arpeggiator changes', () => {
    const s = undoable();

    expect(setMeter(s, '3/4').undo).toBe(s.undo);
    expect(setChordPart(s, { voicing: 'spread' }).undo).toBe(s.undo);
    expect(setArp(s, { on: true }).undo).toBe(s.undo);
  });

  it('drops it when the progression, tonic or scale really change', () => {
    const s = undoable();

    expect(add(s, one).undo).toBeNull();
    expect(insert(s, 0, one).undo).toBeNull();
    expect(remove(s, 0).undo).toBeNull();
    expect(move(s, 0, 1).undo).toBeNull();
    expect(setTonic(s, pitchClass(noteName('G'))).undo).toBeNull();
    expect(setScale(s, 'major').undo).toBeNull();
  });

  it('keeps it when such a transition changes nothing', () => {
    const s = undoable();

    expect(remove(s, 9)).toBe(s);
    expect(setScale(s, s.saved.settings.scale)).toBe(s);
    expect(setTonic(s, s.saved.settings.tonic)).toBe(s);
  });
});
