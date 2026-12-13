import './navigator';

/** The shape of `navigator` that the audio session needs. */
export interface AudioHost {
  readonly audioSession?: { type: string };
}

/** What waking audio needs from an AudioContext. */
export interface ResumableContext {
  readonly state: string;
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
  /** Resumes a suspended context. Synchronous start: it runs inside the tap. */
  wake(): void;
  running(): boolean;
  onRunningChange(listener: (running: boolean) => void): void;
}

/**
 * Wakes the context now, inside the tap, and keeps that first wake's promise, so that
 * `onRunningChange` also reports once it settles.
 */
export function controlContext(context: ResumableContext & ObservableContext): ContextControls {
  const firstWake = wakeAudio(context);

  return {
    wake: () => {
      void wakeAudio(context);
    },
    running: () => isRunning(context),
    onRunningChange: (listener) => {
      observeRunning(context, firstWake, listener);
    },
  };
}
