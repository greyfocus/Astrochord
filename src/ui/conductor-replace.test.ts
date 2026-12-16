import { expect, test, vi } from 'vitest';
import { PRESETS } from '$core/presets';
import { START_DELAY } from '$playback/player';
import { Actions } from './actions.js';
import { BAR, IN_BAR_2, playing } from './app-fixtures';
import type { Studio } from './studio.svelte.js';

/** Long enough after the swap for the next step to have joined. */
const AFTER_SWAP = 0.3;

function minorRiff() {
  const found = PRESETS.find((preset) => preset.id === 'minor-riff');

  if (found === undefined) throw new Error('no preset');

  return found;
}

const pitchesOfBar = (studio: Studio, bar: number): number[] =>
  (studio.voicings[bar] ?? []).map((n) => n.pitch).sort((a, b) => a - b);

/** Plays C G into bar 2 (index 1), replaces the progression and checks the swap. */
async function replaceInBar2(replace: (actions: Actions, studio: Studio) => void) {
  const { s, studio, conductor } = await playing();
  const actions = new Actions(studio, conductor);

  s.tickThrough(0, IN_BAR_2);
  s.at(IN_BAR_2);

  const position = s.player.currentPosition();
  const setSequence = vi.spyOn(s.player, 'setSequence');

  replace(actions, studio);
  expect(setSequence).toHaveBeenLastCalledWith(studio.sequence, undefined);
  expect(s.player.currentPosition()).toBeCloseTo(position ?? -1);

  const later = IN_BAR_2 + AFTER_SWAP;

  expect(later).toBeLessThan(START_DELAY + 2 * BAR);
  s.tickThrough(IN_BAR_2, later);
  conductor.poll();
  expect(conductor.currentBar).toBe(1);
  expect(conductor.playing).toBe(true);
  expect(s.sounding(later)).toEqual(pitchesOfBar(studio, 1));

  return { s, studio, actions };
}

test('loading a preset while bar 2 plays swaps the loop in place', async () => {
  const { studio } = await replaceInBar2((actions) => {
    actions.loadPreset(minorRiff());
  });

  expect(studio.settings.scale).toBe('minor');
});

test('rolling a progression while bar 2 plays swaps the loop in place', async () => {
  const { studio } = await replaceInBar2((actions) => {
    actions.rollProgression();
  });

  expect(studio.progression).toHaveLength(4);
});

test('undoing while bar 2 plays swaps the loop back in place', async () => {
  const { studio } = await replaceInBar2((actions) => {
    actions.loadPreset(minorRiff());
    actions.undo();
  });

  expect(studio.progression.map((ref) => ref.degree)).toEqual([1, 5]);
});

test('rolling the parts while playing swaps the loop', async () => {
  const { s, studio, conductor } = await playing();
  const actions = new Actions(studio, conductor);
  const setSequence = vi.spyOn(s.player, 'setSequence');

  actions.rollChordPart();
  expect(setSequence).toHaveBeenLastCalledWith(studio.sequence, undefined);
  actions.changeArp({ on: true, mode: 'random' });
  actions.rollArpSeed();
  await vi.waitFor(() => {
    expect(setSequence).toHaveBeenLastCalledWith(studio.sequence, undefined);
  });
  expect(conductor.playing).toBe(true);
});
