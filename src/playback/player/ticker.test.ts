import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createIntervalTicker } from './ticker';

describe('createIntervalTicker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('ticks every interval after start', () => {
    const ticker = createIntervalTicker(25);
    const tick = vi.fn();

    ticker.start(tick);
    vi.advanceTimersByTime(24);
    expect(tick).toHaveBeenCalledTimes(0);
    vi.advanceTimersByTime(1);
    expect(tick).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(50);
    expect(tick).toHaveBeenCalledTimes(3);
    ticker.stop();
  });

  it('does not tick after stop', () => {
    const ticker = createIntervalTicker(25);
    const tick = vi.fn();

    ticker.start(tick);
    ticker.stop();
    vi.advanceTimersByTime(100);

    expect(tick).not.toHaveBeenCalled();
  });

  it('keeps one interval when started twice', () => {
    const ticker = createIntervalTicker(25);
    const first = vi.fn();
    const second = vi.fn();

    ticker.start(first);
    ticker.start(second);
    vi.advanceTimersByTime(25);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    ticker.stop();
  });

  it('stops safely when never started', () => {
    expect(() => {
      createIntervalTicker(25).stop();
    }).not.toThrow();
  });
});
