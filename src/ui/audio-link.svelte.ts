import type { SoundInfo } from '$core/sound';
import type { Player } from '$playback/player';

/** What the page needs once audio is connected. */
export interface AudioRig {
  readonly player: Player;
  readonly sound: SoundInfo;
  /** Resumes a context iOS suspended. Synchronous: it runs inside the tap. */
  wake(): void;
}

export type ConnectAudio = () => Promise<AudioRig>;

export type AudioStatus = 'off' | 'starting' | 'on' | 'failed';

/** Connects audio on the first tap and wakes it on every later one. */
export class AudioLink {
  status: AudioStatus = $state('off');
  rig: AudioRig | null = null;
  private readonly connect: ConnectAudio;
  private pending: Promise<AudioRig | null> | null = null;

  constructor(connect: ConnectAudio) {
    this.connect = connect;
  }

  /** Call first in a tap handler: `connect` and `wake` must run in the gesture. */
  get(): Promise<AudioRig | null> {
    if (this.rig !== null) {
      this.rig.wake();

      return Promise.resolve(this.rig);
    }

    this.pending ??= this.open();

    return this.pending;
  }

  private open(): Promise<AudioRig | null> {
    this.status = 'starting';

    return this.start().then(
      (rig) => {
        this.rig = rig;
        this.status = 'on';

        return rig;
      },
      () => {
        this.status = 'failed';

        return null;
      },
    );
  }

  /** Calls `connect` now, turning a synchronous throw into a rejection. */
  private start(): Promise<AudioRig> {
    return new Promise<AudioRig>((resolve) => {
      resolve(this.connect());
    });
  }
}
