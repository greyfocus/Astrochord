import { describe, expect, it } from 'vitest';
import { noteName, scaleChords } from '$core/theory';
import { closeVoicing } from '$core/voicing';
import { SYNTH_SOUNDS } from '.';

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
    '%s voices every C-major triad within its range',
    (_id, sound) => {
      for (const triad of scaleChords(noteName('C'), 'major', 'triad')) {
        const notes = closeVoicing(triad, sound.range);

        expect(Math.min(...notes)).toBeGreaterThanOrEqual(sound.range.low);
        expect(Math.max(...notes)).toBeLessThanOrEqual(sound.range.high);
      }
    },
  );
});
