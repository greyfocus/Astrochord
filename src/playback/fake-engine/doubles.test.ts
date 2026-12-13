import { describe, expect, it, vi } from 'vitest';
import { seconds } from '$core/time';
import { ManualClock, ManualTicker, TEST_SOUND } from './doubles';

describe('ManualClock', () => {
  it('reports the time that was set', () => {
    const clock = new ManualClock();

    expect(clock.now()).toBe(0);

    clock.time = seconds(1.5);

    expect(clock.now()).toBe(1.5);
  });
});

describe('ManualTicker', () => {
  it('runs the tick on demand and counts starts and stops', () => {
    const ticker = new ManualTicker();
    const tick = vi.fn();

    ticker.start(tick);
    ticker.tick();
    ticker.tick();
    ticker.stop();

    expect(tick).toHaveBeenCalledTimes(2);
    expect(ticker.starts).toBe(1);
    expect(ticker.stops).toBe(1);
  });

  it('does nothing on tick before start and after stop', () => {
    const ticker = new ManualTicker();
    const tick = vi.fn();

    ticker.tick();
    ticker.start(tick);
    ticker.stop();
    ticker.tick();

    expect(tick).not.toHaveBeenCalled();
  });
});

describe('TEST_SOUND', () => {
  it('is the test sound with range 36 to 96', () => {
    expect(TEST_SOUND.id).toBe('test');
    expect(TEST_SOUND.range).toEqual({ low: 36, high: 96 });
  });
});
