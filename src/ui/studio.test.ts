import { expect, test, vi } from 'vitest';
import { noteName, pitchClass } from '$core/theory';
import { bpm } from '$core/time';
import { DEFAULT_STATE } from '$state/saved';
import type { SavedState } from '$state/saved';
import { Studio } from './studio.svelte.js';

const ONE: SavedState = {
  ...DEFAULT_STATE,
  progression: [{ degree: 1, borrowed: false, seventh: false }],
};

test('saves once with the new state for each transition that changes it', () => {
  const save = vi.fn();
  const studio = new Studio(ONE, save);

  studio.setTempo(bpm(120));
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenLastCalledWith(studio.session.saved);
  expect(studio.settings.tempo).toBe(120);

  const transitions = [
    () => {
      studio.setMeter('3/4');
    },
    () => {
      studio.setChordKind('seventh');
    },
    () => {
      studio.setTonic(pitchClass(noteName('D')));
    },
    () => {
      studio.setScale('minor');
    },
    () => {
      studio.add({ degree: 5, borrowed: false, seventh: false });
    },
    () => {
      studio.move(0, 1);
    },
    () => {
      studio.remove(0);
    },
    () => {
      studio.clear();
    },
  ];

  for (const [index, transition] of transitions.entries()) {
    transition();
    expect(save).toHaveBeenCalledTimes(index + 2);
    expect(save).toHaveBeenLastCalledWith(studio.session.saved);
  }
});

test('does not save when nothing changes, or for a selection', () => {
  const save = vi.fn();
  const studio = new Studio(ONE, save);

  studio.setTempo(studio.settings.tempo);
  studio.select(0);
  expect(studio.selected).toBe(0);
  studio.select(null);
  expect(save).not.toHaveBeenCalled();
});

test('reads the chords in the key and scale', () => {
  const studio = new Studio(ONE, vi.fn());

  expect(studio.chords.map((c) => c.symbol)).toEqual(['C']);
  studio.setScale('minor');
  expect(studio.chords.map((c) => c.symbol)).toEqual(['Cm']);
  expect(studio.palette.diatonic).toHaveLength(7);
  studio.setScale('major');
  studio.setTonic(pitchClass(noteName('Bb')));
  expect(studio.chords.map((c) => c.symbol)).toEqual(['Bb']);
  expect(studio.key.tonic).toBe('Bb');
  expect(studio.progression).toHaveLength(1);
});

test('says whether the saved state changed', () => {
  const studio = new Studio(ONE, vi.fn());

  expect(studio.setTempo(studio.settings.tempo)).toBe(false);
  expect(studio.setMeter(studio.settings.meter)).toBe(false);
  expect(studio.select(0)).toBe(false);
  expect(studio.setMeter('3/4')).toBe(true);
  expect(studio.setTempo(bpm(120))).toBe(true);
  expect(studio.clear()).toBe(true);
  expect(studio.clear()).toBe(false);
});
