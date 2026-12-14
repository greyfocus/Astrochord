import './navigator';

/** The shape of `navigator` that the audio session needs. */
export interface AudioHost {
  readonly audioSession?: { type: string };
}

/** What waking audio needs from an AudioContext. */
export interface ResumableContext {
  readonly state: string;
  readonly currentTime: number;
  resume(): Promise<void>;
}

/**
 * Lets sound play with the iPhone's silent switch on, where the browser has the Audio Session API.
 * Call it before creating the context, as WebKit advises.
 */
export function setPlaybackSession(host: AudioHost): void {
  if (host.audioSession !== undefined) {
    host.audioSession.type = 'playback';
  }
}

/** Whether the context is running, so that sound can actually be heard. */
export function isRunning(context: { readonly state: string }): boolean {
  return context.state === 'running';
}

/**
 * Resumes a context iOS has suspended or interrupted. `resume` runs before this returns, so it stays
 * inside the tap. The promise settles when the resume does, and never rejects: a failure is left for
 * the next tap. It resolves at once when the context is already running.
 */
export function wakeAudio(context: ResumableContext): Promise<void> {
  if (isRunning(context)) return Promise.resolve();

  return context.resume().catch(() => undefined);
}

/**
 * How long to watch the audio clock after a wake before judging the context alive. A healthy
 * context that needs longer than this to start (iOS can be slow, for example with Bluetooth) is
 * judged dead once and rebuilt on the next tap: that costs a new context, never a stuck page.
 */
export const ALIVE_PROBE_MS = 500;

/** Waits this many milliseconds; injectable so tests need no real time. */
export type Wait = (ms: number) => Promise<void>;

const waitWithTimer: Wait = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Wakes the context (the resume starts before this returns, inside the tap) and resolves, after
 * `ALIVE_PROBE_MS`, to whether it is running and its clock has moved since the wake began. WebKit
 * can leave a context interrupted, its resume pending for good, or running without output; in all
 * three the clock stands still. Never rejects.
 */
export function wakeAndProbe(
  context: ResumableContext,
  wait: Wait = waitWithTimer,
): Promise<boolean> {
  const before = context.currentTime;

  void wakeAudio(context);

  return wait(ALIVE_PROBE_MS).then(
    () => isRunning(context) && context.currentTime > before,
    () => false,
  );
}

/** What watching a context's state needs from an AudioContext. */
export interface ObservableContext {
  readonly state: string;
  addEventListener(type: 'statechange', listener: () => void): void;
}

/**
 * Tells `listener` whether the context is running, each time its state changes. It uses
 * `addEventListener`, never `onstatechange`, which Tone.js owns.
 */
export function watchRunning(
  context: ObservableContext,
  listener: (running: boolean) => void,
): void {
  context.addEventListener('statechange', () => {
    listener(isRunning(context));
  });
}

/**
 * Like `watchRunning`, and also reports once `firstWake` settles, so that a first resume which
 * fails or changes nothing still ends with an answer, even for a listener added after it settled.
 */
export function observeRunning(
  context: ObservableContext,
  firstWake: Promise<void>,
  listener: (running: boolean) => void,
): void {
  watchRunning(context, listener);
  void firstWake.then(() => {
    listener(isRunning(context));
  });
}

/** What the page needs to know about, and do to, a context's running state. */
export interface ContextControls {
  /**
   * Resumes a suspended context. Synchronous start: it runs inside the tap. Resolves to whether the
   * context is alive afterwards; false means it is dead and should be replaced.
   */
  wake(): Promise<boolean>;
  /** Closes the context for good; a rejection is swallowed. */
  close(): void;
  running(): boolean;
  onRunningChange(listener: (running: boolean) => void): void;
}

/**
 * Wakes the context now, inside the tap, and keeps that first wake's promise, so that
 * `onRunningChange` also reports once it settles.
 */
export function controlContext(
  context: ResumableContext & ObservableContext & { close(): Promise<void> },
  wait: Wait = waitWithTimer,
): ContextControls {
  const firstWake = wakeAudio(context);

  return {
    wake: () => wakeAndProbe(context, wait),
    close: () => {
      try {
        context.close().catch(() => undefined);
      } catch {
        // Already closed or gone: nothing is left to release.
      }
    },
    running: () => isRunning(context),
    onRunningChange: (listener) => {
      observeRunning(context, firstWake, listener);
    },
  };
}
