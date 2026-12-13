import { describe, expect, it, vi } from 'vitest';
import { setPlaybackSession, wakeAudio } from '.';

function contextIn(state: string, resume = vi.fn(() => Promise.resolve())) {
  return { context: { state, resume }, resume };
}

describe('setPlaybackSession', () => {
  it('sets the type to playback when the host has an audio session', () => {
    const audioSession = { type: 'auto' };

    setPlaybackSession({ audioSession });

    expect(audioSession.type).toBe('playback');
  });

  it('does nothing when the host has none', () => {
    expect(() => {
      setPlaybackSession({});
    }).not.toThrow();
  });
});

describe('wakeAudio', () => {
  it.each(['suspended', 'interrupted'])('resumes a %s context', (state) => {
    const { context, resume } = contextIn(state);

    wakeAudio(context);

    // Called before wakeAudio returns, so the resume stays inside the tap.
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it('leaves a running context alone', () => {
    const { context, resume } = contextIn('running');

    wakeAudio(context);

    expect(resume).not.toHaveBeenCalled();
  });

  it('swallows a rejected resume', async () => {
    // Vitest fails the run on an unhandled rejection, so reaching the end proves there is none.
    const { context, resume } = contextIn(
      'suspended',
      vi.fn(() => Promise.reject(new Error('blocked'))),
    );

    wakeAudio(context);
    await new Promise((done) => setTimeout(done, 10));

    expect(resume).toHaveBeenCalledTimes(1);
  });
});
