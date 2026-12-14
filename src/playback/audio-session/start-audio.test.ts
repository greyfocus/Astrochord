import { describe, expect, it, vi } from 'vitest';
import {
  ALIVE_PROBE_MS,
  controlContext,
  isRunning,
  observeRunning,
  setPlaybackSession,
  wakeAndProbe,
  wakeAudio,
  watchRunning,
} from './start-audio';

const instantly = () => Promise.resolve();

function contextIn(state: string, resume = vi.fn(() => Promise.resolve())) {
  return { context: { state, currentTime: 0, resume }, resume };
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

describe('isRunning', () => {
  it('is true only for a running context', () => {
    expect(isRunning({ state: 'running' })).toBe(true);
    expect(isRunning({ state: 'suspended' })).toBe(false);
    expect(isRunning({ state: 'interrupted' })).toBe(false);
  });
});

describe('wakeAudio', () => {
  it.each(['suspended', 'interrupted'])('resumes a %s context', (state) => {
    const { context, resume } = contextIn(state);

    void wakeAudio(context);

    // Called before wakeAudio returns, so the resume stays inside the tap.
    expect(resume).toHaveBeenCalledTimes(1);
  });

  it('leaves a running context alone', () => {
    const { context, resume } = contextIn('running');

    void wakeAudio(context);

    expect(resume).not.toHaveBeenCalled();
  });

  it('resolves at once for a running context', async () => {
    const { context } = contextIn('running');

    await expect(wakeAudio(context)).resolves.toBeUndefined();
  });

  it('resolves when the resume resolves', async () => {
    let finish: () => void = () => undefined;
    const { context } = contextIn(
      'suspended',
      vi.fn(() => new Promise<void>((resolve) => (finish = resolve))),
    );
    const settled = vi.fn();

    void wakeAudio(context).then(settled);
    await Promise.resolve();

    expect(settled).not.toHaveBeenCalled();

    finish();
    await new Promise((done) => setTimeout(done, 0));

    expect(settled).toHaveBeenCalledOnce();
  });

  it('resolves, not rejects, when the resume rejects', async () => {
    const { context } = contextIn(
      'suspended',
      vi.fn(() => Promise.reject(new Error('blocked'))),
    );

    await expect(wakeAudio(context)).resolves.toBeUndefined();
  });

  it('swallows a rejected resume', async () => {
    // Vitest fails the run on an unhandled rejection, so reaching the end proves there is none.
    const { context, resume } = contextIn(
      'suspended',
      vi.fn(() => Promise.reject(new Error('blocked'))),
    );

    void wakeAudio(context);
    await new Promise((done) => setTimeout(done, 10));

    expect(resume).toHaveBeenCalledTimes(1);
  });
});

describe('watchRunning', () => {
  function observable(state: string) {
    const target = new EventTarget();
    const context = {
      state,
      addEventListener: (type: 'statechange', l: () => void) => {
        target.addEventListener(type, l);
      },
    };

    const change = (next: string): void => {
      context.state = next;
      target.dispatchEvent(new Event('statechange'));
    };

    return { context, change };
  }

  it('reports running or not on each state change', () => {
    const { context, change } = observable('suspended');
    const listener = vi.fn();

    watchRunning(context, listener);
    change('running');
    change('interrupted');

    expect(listener.mock.calls).toEqual([[true], [false]]);
  });
});

describe('observeRunning', () => {
  function stateful(state: string) {
    return { state, addEventListener: vi.fn() };
  }

  it('reports the state once the first wake settles, even when it failed', async () => {
    const context = stateful('suspended');
    const listener = vi.fn();

    observeRunning(context, Promise.resolve(), listener);

    expect(listener).not.toHaveBeenCalled();

    await Promise.resolve();

    expect(listener.mock.calls).toEqual([[false]]);
  });

  it('reports running when the wake worked, and also watches changes', async () => {
    const context = stateful('running');
    const listener = vi.fn();

    observeRunning(context, Promise.resolve(), listener);
    await Promise.resolve();

    expect(listener.mock.calls).toEqual([[true]]);
    expect(context.addEventListener).toHaveBeenCalledWith('statechange', expect.any(Function));
  });
});

describe('controlContext', () => {
  function suspendedContext(resume: () => Promise<void>) {
    return {
      state: 'suspended',
      currentTime: 0,
      resume: vi.fn(resume),
      close: vi.fn(() => Promise.resolve()),
      addEventListener: vi.fn(),
    };
  }

  it('wakes the context before it returns', () => {
    const context = suspendedContext(() => Promise.resolve());

    controlContext(context);

    expect(context.resume).toHaveBeenCalledTimes(1);
  });

  it('wake resumes a context that is still not running, inside the call', () => {
    const context = suspendedContext(() => Promise.resolve());

    void controlContext(context, instantly).wake();

    expect(context.resume).toHaveBeenCalledTimes(2);
  });

  it('wake resolves to whether the context came alive', async () => {
    const context = suspendedContext(() => Promise.resolve());
    const controls = controlContext(context, instantly);

    await expect(controls.wake()).resolves.toBe(false);

    context.resume.mockImplementation(() => {
      context.state = 'running';
      context.currentTime = 1;

      return Promise.resolve();
    });
    await expect(controls.wake()).resolves.toBe(true);
  });

  it('close closes the context', () => {
    const context = suspendedContext(() => Promise.resolve());

    controlContext(context).close();

    expect(context.close).toHaveBeenCalledOnce();
  });

  it('close swallows a rejection and a throw', async () => {
    const context = suspendedContext(() => Promise.resolve());

    context.close.mockImplementation(() => Promise.reject(new Error('already closed')));
    expect(() => {
      controlContext(context).close();
    }).not.toThrow();
    context.close.mockImplementation(() => {
      throw new Error('gone');
    });
    expect(() => {
      controlContext(context).close();
    }).not.toThrow();
    await new Promise((done) => setTimeout(done, 0));
  });

  it('reports not running to a late listener after a rejected first resume', async () => {
    const context = suspendedContext(() => Promise.reject(new Error('blocked')));
    const controls = controlContext(context);
    const listener = vi.fn();

    await new Promise((done) => setTimeout(done, 0));
    controls.onRunningChange(listener);
    await Promise.resolve();

    expect(controls.running()).toBe(false);
    expect(listener.mock.calls).toEqual([[false]]);
  });
});

describe('wakeAndProbe', () => {
  function clocked(state: string, resume = vi.fn(() => Promise.resolve())) {
    return { state, currentTime: 5, resume };
  }

  it('waits the probe window', async () => {
    const wait = vi.fn(instantly);

    await wakeAndProbe(clocked('running'), wait);

    expect(wait).toHaveBeenCalledWith(ALIVE_PROBE_MS);
  });

  it('is alive when running and the clock moved', async () => {
    const context = clocked('running');

    await expect(
      wakeAndProbe(context, () => {
        context.currentTime += 1;

        return Promise.resolve();
      }),
    ).resolves.toBe(true);
  });

  it('is not alive when the clock is frozen though the state says running', async () => {
    await expect(wakeAndProbe(clocked('running'), instantly)).resolves.toBe(false);
  });

  it('is not alive when the resume never settles and the state stays interrupted', async () => {
    const context = clocked(
      'interrupted',
      vi.fn(() => new Promise<void>(() => undefined)),
    );

    await expect(wakeAndProbe(context, instantly)).resolves.toBe(false);
  });

  it('is not alive when the clock moved but the state is not running', async () => {
    const context = clocked('suspended');

    await expect(
      wakeAndProbe(context, () => {
        context.currentTime += 1;

        return Promise.resolve();
      }),
    ).resolves.toBe(false);
  });

  it('never rejects, even when the wait fails', async () => {
    await expect(
      wakeAndProbe(clocked('running'), () => Promise.reject(new Error('no timer'))),
    ).resolves.toBe(false);
  });

  it('calls resume synchronously, inside the tap', () => {
    const context = clocked('suspended');

    void wakeAndProbe(context, instantly);

    expect(context.resume).toHaveBeenCalledTimes(1);
  });

  it('uses a real timer by default', async () => {
    vi.useFakeTimers();

    const result = wakeAndProbe(clocked('running'));

    await vi.advanceTimersByTimeAsync(ALIVE_PROBE_MS);
    vi.useRealTimers();

    await expect(result).resolves.toBe(false);
  });
});
