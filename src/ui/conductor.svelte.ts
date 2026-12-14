import { arrangePreview } from '$core/arrangement';
import type { PositionMap } from '$core/arrangement';
import type { Chord } from '$core/harmony';
import type { SoundId, SoundInfo } from '$core/sound';
import { stepsPerBar } from '$core/time';
import type { Position } from '$core/time';
import type { VoicedNote } from '$core/voicing';
import { isFull } from '$state/progression';

import type { AudioLink, AudioRig } from './audio-link.svelte.js';
import type { Studio } from './studio.svelte.js';

/** A tapped chord as it will sound in the loop, with the sound it is struck in. */
interface Preview {
  readonly notes: readonly VoicedNote[];
  readonly sound: SoundInfo;
}

/** Applies `first`, then `second`; a step either one drops stays dropped (the player then keeps its position, modulo the new length). */
function composeFollow(first?: PositionMap, second?: PositionMap): PositionMap | undefined {
  if (first === undefined || second === undefined) return first ?? second;

  return (step) => {
    const moved = first(step);

    return moved === null ? null : second(moved);
  };
}

/** Keeps the player in step with the studio: taps, play and stop, and every change. */
export class Conductor {
  playing = $state(false);
  currentBar: number | null = $state(null);
  /** The loop position sounding now, with its fraction; null unless playing. */
  position: Position | null = $state.raw(null);
  private readonly link: AudioLink;
  private readonly studio: Studio;
  private latestTap = 0;
  private latestPlay = 0;
  private swapTicket = 0;
  private queuedFollow: PositionMap | undefined;

  constructor(link: AudioLink, studio: Studio) {
    this.link = link;
    this.studio = studio;
  }

  tap(chord: Chord): void {
    const pending = this.link.get();

    if (isFull(this.studio.progression)) return;

    this.studio.add(chord.ref);
    this.latestTap += 1;

    const ticket = this.latestTap;
    // Read now: the progression may change while the sounds load.
    const preview = this.previewOfLast();

    void pending.then(async (rig) => {
      if (rig === null) return;

      const ready = await this.loaded(rig, preview?.sound);

      if (rig !== this.link.rig) return;

      if (!ready) {
        this.stopPlayer(rig);

        return;
      }

      // setSequence cancels notes not yet started, so it comes before the preview.
      this.swap(rig);

      if (ticket === this.latestTap && preview !== null) this.preview(rig, preview);

      this.refreshPlaying(rig.player.isPlaying());
    });
  }

  toggle(): void {
    const pending = this.link.get();

    this.latestPlay += 1;

    const ticket = this.latestPlay;
    const player = this.link.rig?.player;

    if (player?.isPlaying() === true) {
      player.stop();
      this.refreshPlaying(player.isPlaying());

      return;
    }

    void pending.then(async (rig) => {
      if (rig === null) return;

      const ready = await this.loaded(rig);

      // A rig dropped as dead while its sounds loaded must not start playing.
      if (!ready || ticket !== this.latestPlay || rig !== this.link.rig) return;

      rig.player.play(this.studio.sequence, this.studio.settings.tempo);
      this.refreshPlaying(rig.player.isPlaying());
    });
  }

  /** The chords or the key changed: swap the loop, and let a Play still waiting go. */
  arrangementChanged(follow?: PositionMap): void {
    if (this.studio.progression.length === 0) this.latestPlay += 1;

    const rig = this.link.rig;

    if (rig === null) return;

    this.swap(rig, follow);
    this.refreshPlaying(rig.player.isPlaying());
  }

  /** A part's settings changed: load what it now needs, then swap the loop where it stands. */
  partsChanged(): void {
    const rig = this.link.rig;

    if (rig === null) return;

    this.swap(rig);
  }

  tempoChanged(): void {
    this.link.rig?.player.setTempo(this.studio.settings.tempo);
  }

  /** Reads the playhead; called every frame while playing. */
  poll(): void {
    const player = this.link.rig?.player;
    const position = player?.currentPosition() ?? null;

    // One clock read, so the bar and the position cannot fall either side of a bar line.
    this.currentBar =
      position === null ? null : Math.floor(position / stepsPerBar(this.studio.settings.meter));
    this.position = position;
    this.refreshPlaying(player?.isPlaying() ?? false);
  }

  /** Keeps `playing`, `currentBar` and `position` together: none is shown once playing ends. */
  private refreshPlaying(playing: boolean): void {
    this.playing = playing;

    if (!playing) {
      this.currentBar = null;
      this.position = null;
    }
  }

  /** The tapped chord, last in the progression, as the loop voices it. */
  private previewOfLast(): Preview | null {
    const notes = this.studio.voicings.at(-1);

    return notes === undefined ? null : { notes, sound: this.studio.chordSound };
  }

  private preview(rig: AudioRig, { notes, sound }: Preview): void {
    const { meter, tempo } = this.studio.settings;

    rig.player.preview(arrangePreview({ notes, sound, meter }), tempo);
  }

  /**
   * Hands a playing loop the studio's sequence. A sound still loading makes it wait
   * (the player would stop on it): one swap stays pending, the latest call finishes it,
   * and the `follow` maps queued meanwhile are composed. A failed load stops the player,
   * so nothing plays that the views do not show.
   */
  private swap(rig: AudioRig, follow?: PositionMap): void {
    this.swapTicket += 1;

    const ticket = this.swapTicket;
    const queued = composeFollow(this.queuedFollow, follow);

    this.queuedFollow = undefined;

    if (!rig.player.isPlaying()) return;

    if (this.ready(rig)) {
      rig.player.setSequence(this.studio.sequence, queued);

      return;
    }

    this.queuedFollow = queued;
    void this.loaded(rig).then((ready) => {
      if (ticket !== this.swapTicket) return;

      this.queuedFollow = undefined;
      this.finishSwap(rig, ready, queued);
    });
  }

  private finishSwap(rig: AudioRig, ready: boolean, follow: PositionMap | undefined): void {
    if (!rig.player.isPlaying()) return;

    if (ready) {
      rig.player.setSequence(this.studio.sequence, follow);
      this.refreshPlaying(rig.player.isPlaying());
    } else this.stopPlayer(rig);
  }

  /** A load failed: the loop cannot show what it plays, so it stops. */
  private stopPlayer(rig: AudioRig): void {
    rig.player.stop();
    this.refreshPlaying(rig.player.isPlaying());
  }

  /** The sounds of the loop's notes, and `also`, once each. */
  private neededSounds(also?: SoundInfo): readonly SoundId[] {
    const played = this.studio.sequence.events.map((e) => e.sound);

    return [...played, ...(also === undefined ? [] : [also.id])].filter(
      (id, index, all) => all.indexOf(id) === index,
    );
  }

  private ready(rig: AudioRig, also?: SoundInfo): boolean {
    return this.neededSounds(also).every((id) => rig.engine.isLoaded(id));
  }

  /**
   * Loads what the loop needs, and again whatever the studio asks for meanwhile, until
   * nothing new is wanted. False, with the player untouched, when a load fails or does not take.
   */
  private async loaded(rig: AudioRig, also?: SoundInfo): Promise<boolean> {
    let tried = '';

    try {
      for (;;) {
        const ids = this.neededSounds(also);
        const key = ids.join();

        if (key === tried) return this.ready(rig, also);

        tried = key;
        await Promise.all(ids.map((id) => rig.engine.load(id)));
      }
    } catch {
      return false;
    }
  }
}
