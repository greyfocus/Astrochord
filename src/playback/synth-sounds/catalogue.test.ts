import { describe, expect, it } from 'vitest';
import { palette } from '$core/harmony';
import { CHORD_KINDS, PITCH_CLASSES, SCALE_NAMES, tonicOf } from '$core/theory';
import { closeVoicing } from '$core/voicing';
import { SYNTH_SOUNDS } from '.';

function everyChord() {
  return SCALE_NAMES.flatMap((scale) =>
    PITCH_CLASSES.flatMap((pc) =>
      CHORD_KINDS.flatMap((kind) => {
        const { diatonic, borrowed } = palette({ tonic: tonicOf(pc, scale), scale }, kind);

        return [...diatonic, ...borrowed];
      }),
    ),
  );
}

describe('SYNTH_SOUNDS', () => {
  it('has unique ids', () => {
    const ids = SYNTH_SOUNDS.map((s) => s.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('includes the default electric piano', () => {
    expect(SYNTH_SOUNDS.map((s) => s.id)).toContain('electric-piano');
  });

  it.each(SYNTH_SOUNDS.map((s) => [s.id, s] as const))('%s has a valid range', (_id, sound) => {
    expect(sound.range.low).toBeLessThanOrEqual(sound.range.high);
  });

  it.each(SYNTH_SOUNDS.map((s) => [s.id, s] as const))(
    '%s voices every palette chord of every key and scale within its range',
    (_id, sound) => {
      for (const chord of everyChord()) {
        const notes = closeVoicing(chord, sound.range).map((n) => n.pitch);

        expect(Math.min(...notes), chord.symbol).toBeGreaterThanOrEqual(sound.range.low);
        expect(Math.max(...notes), chord.symbol).toBeLessThanOrEqual(sound.range.high);
      }
    },
  );
});
