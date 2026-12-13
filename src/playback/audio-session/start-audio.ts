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

/**
 * Resumes a context iOS has suspended or interrupted. `resume` runs before this returns, so it stays
 * inside the tap; a failure is left for the next tap.
 */
export function wakeAudio(context: ResumableContext): void {
  if (context.state !== 'running') {
    context.resume().catch(() => undefined);
  }
}
