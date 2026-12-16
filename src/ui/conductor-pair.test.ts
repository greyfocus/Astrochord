import { expect, test, vi } from 'vitest';
import { TEST_SOUND, TEST_SOUND_2 } from '$playback/fake-engine';
import { START_DELAY } from '$playback/player';
import { DEFAULT_PARTS } from '$state/parts';
import { BAR, C_AND_G, settle } from './app-fixtures';
import { chordOn, deferLoadOf, sorted, stopped } from './conductor-fixtures';

const HALF_BAR = BAR / 2;
const A_LITTLE = 0.05;

test('a pair waits only for its own sound: an arpeggiator sound that fails to load does not silence it', async () => {
  const { s, studio, actions } = stopped(C_AND_G, { arp: { ...DEFAULT_PARTS.arp, on: true } });
  const real = s.engine.load.bind(s.engine);
  const preview = vi.spyOn(s.player, 'preview');

  s.engine.unload(TEST_SOUND_2.id);
  vi.spyOn(s.engine, 'load').mockImplementation((id) =>
    id === TEST_SOUND_2.id ? Promise.reject(new Error('offline')) : real(id),
  );

  const pair = actions.hearPair(chordOn(studio, 1));

  await vi.waitFor(() => {
    expect(preview).toHaveBeenCalledOnce();
  });
  expect(sorted(preview.mock.calls[0]?.[0].events)).toEqual(sorted(pair.flat()));
});

test('a tap whose sound loads after a pair started stops nothing', async () => {
  const { s, studio, conductor, actions } = stopped();
  const finishTap = deferLoadOf(s, TEST_SOUND_2.id);
  const preview = vi.spyOn(s.player, 'preview');

  s.engine.unload(TEST_SOUND_2.id);
  studio.setChordPart({ sound: TEST_SOUND_2.id });
  conductor.tap(chordOn(studio, 4));
  studio.setChordPart({ sound: TEST_SOUND.id });

  const pair = actions.hearPair(chordOn(studio, 1));

  await vi.waitFor(() => {
    expect(preview).toHaveBeenCalledOnce();
  });
  s.at(A_LITTLE);
  finishTap();
  await settle();
  expect(preview).toHaveBeenCalledOnce();
  expect(s.sounding(START_DELAY + HALF_BAR + A_LITTLE)).toEqual(sorted(pair[1]));
});
