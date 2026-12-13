import type { Ticker } from './engine';

/** A ticker on `setInterval`. Starting it again keeps one interval. */
export function createIntervalTicker(intervalMs: number): Ticker {
  let handle: ReturnType<typeof setInterval> | null = null;

  function stop(): void {
    if (handle !== null) clearInterval(handle);
    handle = null;
  }

  return {
    start(tick) {
      stop();
      handle = setInterval(tick, intervalMs);
    },
    stop,
  };
}
