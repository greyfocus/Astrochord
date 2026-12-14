<script lang="ts">
  import type { SoundCatalogue } from '$core/arrangement';
  import type { Chord } from '$core/harmony';
  import { displayName } from '$core/theory';
  import type { ChordKind, PitchClass, ScaleName } from '$core/theory';
  import type { Bpm, Meter } from '$core/time';
  import type { ArpPartSettings, ChordPartSettings } from '$state/parts';
  import { followMeter, followMove, followRemoval, isFull } from '$state/progression';
  import { loadState, saveState } from '$state/saved';
  import type { KeyValueStore } from '$state/saved';

  import { AudioLink } from './audio-link.svelte.js';
  import type { AudioStatus, ConnectAudio } from './audio-link.svelte.js';
  import ChordPalette from './ChordPalette.svelte';
  import { Conductor } from './conductor.svelte.js';
  import FunctionLegend from './FunctionLegend.svelte';
  import ArpControls from './ArpControls.svelte';
  import ChordPartControls from './ChordPartControls.svelte';
  import ProgressionStrip from './ProgressionStrip.svelte';
  import { SCALE_LABELS } from './scale-copy.js';
  import Settings from './Settings.svelte';
  import { Studio } from './studio.svelte.js';
  import Theme from './Theme.svelte';
  import Transport from './Transport.svelte';
  import WhatPlays from './WhatPlays.svelte';

  const {
    connectAudio,
    store,
    catalogue,
  }: { connectAudio: ConnectAudio; store: KeyValueStore | null; catalogue: SoundCatalogue } =
    $props();

  // The link and the studio keep the first props; they never change.
  // svelte-ignore state_referenced_locally
  const link = new AudioLink(connectAudio);
  // svelte-ignore state_referenced_locally
  const studio = new Studio(
    loadState(store),
    (state) => {
      saveState(store, state);
    },
    catalogue,
  );
  const conductor = new Conductor(link, studio);
  const STATUS_TEXT: Record<AudioStatus, string> = {
    off: 'Sound starts with your first tap.',
    starting: 'Starting sound…',
    on: 'Sound on.',
    paused: 'Sound is paused. Tap a chord or Play to wake it.',
    failed: "Sound couldn't start. You can still build a progression.",
  };

  const settings = $derived(studio.settings);
  const shownBar = $derived(conductor.currentBar ?? studio.selected ?? 0);
  const heading = $derived(
    `${displayName(studio.key.tonic)} ${SCALE_LABELS[settings.scale].toLowerCase()} · ${String(settings.tempo)} BPM · ${settings.meter}`,
  );

  /** The player hears about a change only when it changed the saved state. */
  function whenChanged(changed: boolean, notify: () => void): void {
    if (changed) notify();
  }

  function changeTonic(tonic: PitchClass): void {
    whenChanged(studio.setTonic(tonic), () => {
      conductor.arrangementChanged();
    });
  }

  function changeScale(scale: ScaleName): void {
    whenChanged(studio.setScale(scale), () => {
      conductor.arrangementChanged();
    });
  }

  function changeMeter(meter: Meter): void {
    const before = settings.meter;

    whenChanged(studio.setMeter(meter), () => {
      conductor.arrangementChanged(followMeter(before, meter));
    });
  }

  function changeTempo(tempo: Bpm): void {
    whenChanged(studio.setTempo(tempo), () => {
      conductor.tempoChanged();
    });
  }

  function tap(chord: Chord): void {
    conductor.tap(chord);
  }

  function toggle(): void {
    conductor.toggle();
  }

  function clear(): void {
    whenChanged(studio.clear(), () => {
      conductor.arrangementChanged();
    });
  }

  function remove(index: number): void {
    whenChanged(studio.remove(index), () => {
      conductor.arrangementChanged(followRemoval(index, settings.meter));
    });
  }

  function move(from: number, to: number): void {
    whenChanged(studio.move(from, to), () => {
      conductor.arrangementChanged(followMove(from, to, settings.meter));
    });
  }

  function changeChordPart(change: Partial<ChordPartSettings>): void {
    whenChanged(studio.setChordPart(change), () => {
      conductor.partsChanged();
    });
  }

  function changeArp(change: Partial<ArpPartSettings>): void {
    whenChanged(studio.setArp(change), () => {
      conductor.partsChanged();
    });
  }

  function select(index: number | null): void {
    studio.select(index);
  }

  function changeKind(kind: ChordKind): void {
    studio.setChordKind(kind);
  }

  $effect(() => {
    if (!conductor.playing) return;

    let frame = requestAnimationFrame(function follow() {
      conductor.poll();
      frame = requestAnimationFrame(follow);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  });
</script>

<Theme />

<main>
  <h1>Astrochord</h1>
  <p class="key">{heading}</p>
  <Settings
    {settings}
    ontonic={changeTonic}
    onscale={changeScale}
    onmeter={changeMeter}
    ontempo={changeTempo}
  />
  <ChordPalette
    diatonic={studio.palette.diatonic}
    borrowed={studio.palette.borrowed}
    scale={settings.scale}
    chordKind={settings.chordKind}
    disabled={isFull(studio.progression)}
    onpick={tap}
    onkind={changeKind}
  />
  <FunctionLegend />
  <ProgressionStrip
    chords={studio.chords}
    current={conductor.currentBar}
    selected={studio.selected}
    full={isFull(studio.progression)}
    onselect={select}
    onremove={remove}
    onmove={move}
    onclear={clear}
  />
  <ChordPartControls
    settings={studio.parts.chords}
    sound={studio.chordSound}
    sounds={catalogue.sounds}
    meter={settings.meter}
    onchange={changeChordPart}
  />
  <ArpControls
    settings={studio.parts.arp}
    sound={studio.arpSound}
    sounds={catalogue.sounds}
    onchange={changeArp}
  />
  <WhatPlays
    sequence={studio.sequence}
    chords={studio.chords}
    meter={settings.meter}
    {shownBar}
    position={conductor.position}
  />
  <Transport
    playing={conductor.playing}
    disabled={studio.progression.length === 0}
    ontoggle={toggle}
  />
  <p class="status" role="status">{STATUS_TEXT[link.status]}</p>
  {#each studio.soundNotices as notice (notice)}
    <p class="notice">{notice}</p>
  {/each}
</main>

<style>
  main {
    box-sizing: border-box;
    min-height: 100dvh;
    max-width: 40rem;
    margin: 0 auto;
    padding: clamp(1rem, 4vw, 3rem);
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 1.25rem;
  }

  h1 {
    margin: 0;
    font-size: clamp(2rem, 8vw, 3rem);
  }

  .key {
    margin: 0;
    color: var(--muted);
  }

  .status,
  .notice {
    margin: 0;
    font-size: var(--small-text);
    color: var(--muted);
  }
</style>
