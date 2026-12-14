import { arrangePreview, arrangeProgression } from '$core/arrangement';
import type { PositionMap } from '$core/arrangement';
import type { Chord } from '$core/harmony';
import { blockPattern } from '$core/rhythm';
import { stepsPerBar } from '$core/time';
import { isFull } from '$state/progression';

import type { AudioLink, AudioRig } from './audio-link.svelte.js';
import type { Studio } from './studio.svelte.js';

/** Keeps the player in step with the studio: taps, play and stop, and every change. */
export class Conductor {
  playing = $state(false);
  currentBar: number | null = $state(null);
  private readonly link: AudioLink;
  private readonly studio: Studio;
  private latestTap = 0;
  private latestPlay = 0;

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

    void pending.then((rig) => {
      if (rig === null) return;

      // setSequence cancels notes not yet started, so it comes before the preview.
      if (rig.player.isPlaying()) rig.player.setSequence(this.arrangement(rig));

      if (ticket === this.latestTap) {
        const { meter, tempo } = this.studio.settings;

        rig.player.preview(arrangePreview({ chord, sound: rig.sound, meter }), tempo);
      }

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

    void pending.then((rig) => {
      if (rig === null || ticket !== this.latestPlay) return;

      rig.player.play(this.arrangement(rig), this.studio.settings.tempo);
      this.refreshPlaying(rig.player.isPlaying());
    });
  }

  /** The chords or the key changed: swap the loop, and let a Play still waiting go. */
  arrangementChanged(follow?: PositionMap): void {
    if (this.studio.progression.length === 0) this.latestPlay += 1;

    const rig = this.link.rig;

    if (rig === null) return;

    if (rig.player.isPlaying()) rig.player.setSequence(this.arrangement(rig), follow);

    this.refreshPlaying(rig.player.isPlaying());
  }

  tempoChanged(): void {
    this.link.rig?.player.setTempo(this.studio.settings.tempo);
  }

  /** Reads the playhead; called every frame while playing. */
  poll(): void {
    const player = this.link.rig?.player;
    const at = player?.currentStep() ?? null;

    this.currentBar = at === null ? null : Math.floor(at / stepsPerBar(this.studio.settings.meter));
    this.refreshPlaying(player?.isPlaying() ?? false);
  }

  /** Keeps `playing` and `currentBar` together: no bar is shown once playing ends. */
  private refreshPlaying(playing: boolean): void {
    this.playing = playing;

    if (!playing) this.currentBar = null;
  }

  private arrangement(rig: AudioRig) {
    return arrangeProgression({
      chords: this.studio.chords,
      sound: rig.sound,
      pattern: blockPattern(this.studio.settings.meter),
    });
  }
}
