import { setContext } from 'tone/build/esm/core/Global.js';
import { Gain } from 'tone/build/esm/core/context/Gain.js';
import type { FMSynth } from 'tone/build/esm/instrument/FMSynth.js';
import { MS_PER_SECOND, seconds, type Seconds } from '$core/time';
import type { SoundId, SoundInfo } from '$core/sound';
import {
  NoteLedger,
  type EngineSetup,
  type LoadOptions,
  type SoundEngine,
  type SoundNote,
} from '$playback/player';
import { ELECTRIC_PIANO, SYNTH_SOUNDS } from './catalogue';
import { RELEASE_SECONDS, createElectricPiano, frequencyOf, velocityToGain } from './voices';

// Below 1, so a tapped chord over the playing loop (about six voices) leaves headroom.
const OUTPUT_GAIN = 0.7;

interface Active {
  readonly voice: FMSynth;
  readonly sound: SoundId;
  readonly start: Seconds;
  end: Seconds;
  timer: ReturnType<typeof setTimeout> | undefined;
}

class SynthEngine implements SoundEngine {
  readonly defaultSound = ELECTRIC_PIANO;
  private readonly gains = new Map<SoundId, Gain>();
  private readonly active = new Map<number, Active>();
  private readonly ledger = new NoteLedger<number>();
  private nextHandle = 0;

  constructor(private readonly setup: EngineSetup) {
    // Tone adopts this context globally, so one engine per app. Never dispose Tone's Context: that
    // closes the shared AudioContext. Tone also sets rawContext.onstatechange, so other code must
    // watch the state with addEventListener('statechange'), never by assigning onstatechange.
    setContext(setup.context);
  }

  sounds(): readonly SoundInfo[] {
    return SYNTH_SOUNDS;
  }

  load(sound: SoundId, options: LoadOptions = {}): Promise<void> {
    if (!SYNTH_SOUNDS.some((s) => s.id === sound)) {
      return Promise.reject(new Error(`Unknown sound: ${sound}`));
    }

    if (options.signal?.aborted === true) {
      return Promise.reject(new DOMException('Loading was aborted', 'AbortError'));
    }

    if (!this.gains.has(sound)) {
      const gain = new Gain(OUTPUT_GAIN);

      gain.connect(this.setup.output);
      this.gains.set(sound, gain);
    }

    options.onProgress?.(1);

    return Promise.resolve();
  }

  unload(sound: SoundId): void {
    for (const [handle, note] of this.active) {
      if (note.sound === sound) this.disposeVoice(handle);
    }

    this.gains.get(sound)?.dispose();
    this.gains.delete(sound);
    this.ledger.forget(sound);
  }

  isLoaded(sound: SoundId): boolean {
    return this.gains.has(sound);
  }

  play(note: SoundNote): void {
    const gain = this.gains.get(note.sound);

    if (gain === undefined) {
      throw new Error(`Sound not loaded: ${note.sound}`);
    }

    const handle = this.nextHandle++;
    const voice = createElectricPiano(gain);
    const end = seconds(note.time + note.duration);

    voice.triggerAttack(frequencyOf(note.pitch), note.time, velocityToGain(note.velocity));
    voice.triggerRelease(end);
    this.active.set(handle, { voice, sound: note.sound, start: note.time, end, timer: undefined });
    this.scheduleDisposal(handle);

    const entry = { sound: note.sound, pitch: note.pitch, time: note.time, end, handle };

    // The ledger may name one handle twice (a later release, then an earlier one): the earliest wins.
    for (const { handle: h, at } of this.ledger.add(entry)) {
      this.releaseEarly(h, at);
    }
  }

  cancelFrom(time: Seconds): void {
    this.ledger.cancelFrom(time).forEach((handle) => {
      this.disposeVoice(handle);
    });
  }

  releaseAll(time: Seconds, sound?: SoundId): void {
    for (const handle of this.ledger.releaseAll(time, sound)) {
      this.releaseEarly(handle, time);
    }
  }

  dispose(): void {
    [...this.active.keys()].forEach((handle) => {
      this.disposeVoice(handle);
    });
    this.gains.forEach((gain) => {
      gain.dispose();
    });
    this.gains.clear();
  }

  private releaseEarly(handle: number, at: Seconds): void {
    const note = this.active.get(handle);

    if (note === undefined || at >= note.end) return;

    if (at <= note.start) {
      // Tone drops a release at the start of the attack, so the voice would ring on:
      // it is silent anyway.
      this.disposeVoice(handle);

      return;
    }

    note.voice.triggerRelease(at);
    note.end = at;
    this.scheduleDisposal(handle);
  }

  /** Disposes the voice once its release has died away, by the audio clock. */
  private scheduleDisposal(handle: number): void {
    const note = this.active.get(handle);

    if (note === undefined) return;

    clearTimeout(note.timer);

    const wait = note.end + RELEASE_SECONDS - this.setup.context.currentTime;

    note.timer = setTimeout(
      () => {
        this.disposeVoice(handle);
        this.ledger.prune(seconds(this.setup.context.currentTime));
      },
      Math.max(0, wait) * MS_PER_SECOND,
    );
  }

  private disposeVoice(handle: number): void {
    const note = this.active.get(handle);

    if (note === undefined) return;

    clearTimeout(note.timer);
    note.voice.dispose();
    this.active.delete(handle);
  }
}

export function createSynthEngine(setup: EngineSetup): SoundEngine {
  return new SynthEngine(setup);
}
