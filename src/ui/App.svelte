<script lang="ts">
  import type { Chord } from '$core/harmony';
  import { displayName } from '$core/theory';
  import type { PitchClass, ScaleName } from '$core/theory';
  import type { Bpm, Meter } from '$core/time';
  import { followMeter, isFull } from '$state/progression';
  import { loadState, saveState } from '$state/saved';
  import type { KeyValueStore } from '$state/saved';

  import { AudioLink } from './audio-link.svelte.js';
  import type { AudioStatus, ConnectAudio } from './audio-link.svelte.js';
  import ChordPalette from './ChordPalette.svelte';
  import { Conductor } from './conductor.svelte.js';
  import KeyControls from './KeyControls.svelte';
  import MeterControl from './MeterControl.svelte';
  import ProgressionStrip from './ProgressionStrip.svelte';
  import { SCALE_LABELS } from './scale-copy.js';
  import { Studio } from './studio.svelte.js';
  import TempoControl from './TempoControl.svelte';
  import Transport from './Transport.svelte';

  const { connectAudio, store }: { connectAudio: ConnectAudio; store: KeyValueStore | null } =
    $props();

  // The link and the studio keep the first props; they never change.
  // svelte-ignore state_referenced_locally
  const link = new AudioLink(connectAudio);
  // svelte-ignore state_referenced_locally
  const studio = new Studio(loadState(store), (state) => {
    saveState(store, state);
  });
  const conductor = new Conductor(link, studio);
  const STATUS_TEXT: Record<AudioStatus, string> = {
    off: 'Sound starts with your first tap.',
    starting: 'Starting sound…',
    on: 'Sound on.',
    paused: 'Sound is paused. Tap a chord or Play to wake it.',
    failed: "Sound couldn't start. You can still build a progression.",
  };

  const settings = $derived(studio.settings);
  const heading = $derived(
    `${displayName(studio.key.tonic)} ${SCALE_LABELS[settings.scale].toLowerCase()} · ${String(settings.tempo)} BPM · ${settings.meter}`,
  );

  function changeTonic(tonic: PitchClass): void {
    studio.setTonic(tonic);
    conductor.arrangementChanged();
  }

  function changeScale(scale: ScaleName): void {
    studio.setScale(scale);
    conductor.arrangementChanged();
  }

  function changeMeter(meter: Meter): void {
    const before = settings.meter;

    studio.setMeter(meter);
    conductor.arrangementChanged(followMeter(before, meter));
  }

  function changeTempo(tempo: Bpm): void {
    studio.setTempo(tempo);
    conductor.tempoChanged();
  }

  function tap(chord: Chord): void {
    conductor.tap(chord);
  }

  function toggle(): void {
    conductor.toggle();
  }

  function clear(): void {
    studio.clear();
    conductor.arrangementChanged();
  }

  function remove(index: number): void {
    studio.remove(index);
    conductor.arrangementChanged();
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

<main>
  <h1>Astrochord</h1>
  <p class="key">{heading}</p>
  <KeyControls
    tonic={settings.tonic}
    scale={settings.scale}
    ontonic={changeTonic}
    onscale={changeScale}
  />
  <MeterControl meter={settings.meter} onchange={changeMeter} />
  <TempoControl tempo={settings.tempo} onchange={changeTempo} />
  <ChordPalette
    chords={studio.palette.diatonic}
    disabled={isFull(studio.progression)}
    onpick={tap}
  />
  <ProgressionStrip
    chords={studio.chords}
    current={conductor.currentBar}
    full={isFull(studio.progression)}
    onremove={remove}
    onclear={clear}
  />
  <Transport
    playing={conductor.playing}
    disabled={studio.progression.length === 0}
    ontoggle={toggle}
  />
  <p class="status" role="status">{STATUS_TEXT[link.status]}</p>
</main>

<style>
  :global(html) {
    --border: #3a4160;
    --surface: #1c2030;
    --text: #e8eaf0;
    --muted: #aab0c0;
    --accent: #8ab4ff;
    --accent-bg: #2a3a66;
    --touch-target: 44px;
    --radius: 0.5rem;
    --small-text: 0.9rem;
    --space-s: 0.5rem;
    --disabled-opacity: 0.5;
  }

  :global(html),
  :global(body) {
    margin: 0;
    background: #11131a;
    color: var(--text);
    font-family:
      system-ui,
      -apple-system,
      'Segoe UI',
      Roboto,
      sans-serif;
  }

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

  :global(.hint) {
    margin: var(--space-s) 0 0;
    font-size: var(--small-text);
    color: var(--muted);
  }

  .status {
    margin: 0;
    font-size: var(--small-text);
    color: var(--muted);
  }
</style>
