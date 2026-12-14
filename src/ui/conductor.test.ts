import { expect, test, vi } from 'vitest';
import { arrangePreview } from '$core/arrangement';
import type { Chord } from '$core/harmony';
import type { Midi } from '$core/theory';
import { noteName, pitchClass } from '$core/theory';
import { DEFAULT_METER, DEFAULT_TEMPO, bpm, secondsPerStep, stepsPerBar } from '$core/time';
import { START_DELAY } from '$playback/player';
import { TEST_SOUND } from '$playback/fake-engine';
import { followMeter } from '$state/progression';
import { DEFAULT_STATE } from '$state/saved';
import { setup } from './app-fixtures';
import { AudioLink } from './audio-link.svelte.js';
import { Conductor } from './conductor.svelte.js';
import { Studio } from './studio.svelte.js';

const BAR = secondsPerStep(DEFAULT_TEMPO) * stepsPerBar(DEFAULT_METER);

function chordPitches(chord: Chord | undefined): Midi[] {
  if (chord === undefined) throw new Error('no chord');

  return arrangePreview({ chord, sound: TEST_SOUND, meter: DEFAULT_METER })
    .events.map((e) => e.pitch)
    .sort((a, b) => a - b);
}

async function playing() {
  const s = setup();
  const studio = new Studio(
    {
      ...DEFAULT_STATE,
      progression: [
        { degree: 1, borrowed: false, seventh: false },
        { degree: 5, borrowed: false, seventh: false },
      ],
    },
    vi.fn(),
  );
  const conductor = new Conductor(new AudioLink(s.connectAudio), studio);

  conductor.toggle();
  await vi.waitFor(() => {
    expect(s.player.isPlaying()).toBe(true);
  });

  return { s, studio, conductor };
}

test('a tempo change while playing sets the tempo and does not restart', async () => {
  const { s, studio, conductor } = await playing();
  const setTempo = vi.spyOn(s.player, 'setTempo');
  const play = vi.spyOn(s.player, 'play');

  studio.setTempo(bpm(120));
  conductor.tempoChanged();
  expect(setTempo).toHaveBeenCalledWith(120);
  expect(play).not.toHaveBeenCalled();
});

test('a meter change while playing keeps the bar', async () => {
  const { s, studio, conductor } = await playing();

  s.tickThrough(0, START_DELAY + BAR + 0.1);
  conductor.poll();
  expect(conductor.currentBar).toBe(1);
  studio.setMeter('3/4');
  conductor.arrangementChanged(followMeter('4/4', '3/4'));
  s.tickThrough(START_DELAY + BAR + 0.1, START_DELAY + BAR + 0.3);
  conductor.poll();
  expect(conductor.currentBar).toBe(1);
  expect(conductor.playing).toBe(true);
});

test('a key change while playing sounds the new key from the next step', async () => {
  const { s, studio, conductor } = await playing();
  const first = studio.chords[0];

  if (first === undefined) throw new Error('no chord');

  const before = chordPitches(first);

  s.tickThrough(0, 0.2);
  studio.setTonic(pitchClass(noteName('D')));
  conductor.arrangementChanged();
  s.tickThrough(0.2, 0.6);

  const after = chordPitches(studio.chords[0]);
  const stuck = before.filter((pitch) => !after.includes(pitch));

  expect(s.player.isPlaying()).toBe(true);
  expect(s.sounding(0.5)).toEqual(after);
  expect(s.sounding(0.5)).not.toEqual(expect.arrayContaining(stuck.slice(0, 1)));
});

test('a tap within the step of a tempo change previews at the new tempo', async () => {
  const { s, studio, conductor } = await playing();
  const preview = vi.spyOn(s.player, 'preview');
  const chord = studio.chords[1];

  if (chord === undefined) throw new Error('no chord');

  s.tickThrough(0, 0.1);
  studio.setTempo(bpm(120));
  conductor.tempoChanged();
  conductor.tap(chord);
  await vi.waitFor(() => {
    expect(preview).toHaveBeenCalledWith(expect.anything(), 120);
  });
  expect(conductor.playing).toBe(true);
  s.tickThrough(0.1, 0.5);
  expect(s.sounding(0.45)).toEqual(expect.arrayContaining(chordPitches(chord)));
});

test('stopping within the step of a tempo change leaves nothing sounding', async () => {
  const { s, studio, conductor } = await playing();

  s.tickThrough(0, 0.1);
  studio.setTempo(bpm(120));
  conductor.tempoChanged();
  conductor.toggle();
  expect(s.player.isPlaying()).toBe(false);
  expect(conductor.playing).toBe(false);
  expect(conductor.currentBar).toBeNull();
  expect(s.sounding(0.5)).toEqual([]);
});

test('emptying the progression while playing stops', async () => {
  const { s, studio, conductor } = await playing();

  studio.clear();
  conductor.arrangementChanged();
  expect(s.player.isPlaying()).toBe(false);
  expect(conductor.playing).toBe(false);
});
