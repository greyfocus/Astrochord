<script lang="ts">
  import { arrangePreview, arrangeProgression } from '$core/arrangement';
  import { blockPattern } from '$core/rhythm';
  import { noteName, scaleChords } from '$core/theory';
  import type { ScaleChord } from '$core/theory';
  import { DEFAULT_METER, DEFAULT_TEMPO, stepsPerBar } from '$core/time';
  import { addChord, isFull, removeChord } from '$state/progression';
  import type { Progression } from '$state/progression';

  import { AudioLink } from './audio-link.svelte.js';
  import type { AudioRig, AudioStatus, ConnectAudio } from './audio-link.svelte.js';
  import ChordPalette from './ChordPalette.svelte';
  import ProgressionStrip from './ProgressionStrip.svelte';
  import Transport from './Transport.svelte';

  const { connectAudio }: { connectAudio: ConnectAudio } = $props();

  // The link keeps the first `connectAudio`; the prop never changes.
  // svelte-ignore state_referenced_locally
  const link = new AudioLink(connectAudio);
  const TONIC = noteName('C');
  const triads = scaleChords(TONIC, 'major', 'triad');
  const STATUS_TEXT: Record<AudioStatus, string> = {
    off: 'Sound starts with your first tap.',
    starting: 'Starting sound…',
    on: 'Sound on.',
    paused: 'Sound is paused. Tap a chord or Play to wake it.',
    failed: "Sound couldn't start. You can still build a progression.",
  };

  let progression: Progression = $state([]);
  let playing = $state(false);
  let currentBar: number | null = $state(null);
  let latestTap = 0;
  let latestPlay = 0;

  const chords = $derived(progression.map((ref) => triadOf(ref.degree)));

  function triadOf(degree: ScaleChord['degree']): ScaleChord {
    const found = triads.find((t) => t.degree === degree);

    if (found === undefined) throw new RangeError(`No chord for degree ${String(degree)}`);

    return found;
  }

  function arrangement(rig: AudioRig) {
    return arrangeProgression({ chords, sound: rig.sound, pattern: blockPattern(DEFAULT_METER) });
  }

  function pick(triad: ScaleChord): void {
    const pending = link.get();

    if (isFull(progression)) return;

    progression = addChord(progression, { degree: triad.degree, borrowed: false, seventh: false });
    latestTap += 1;

    const ticket = latestTap;

    void pending.then((rig) => {
      if (rig === null) return;

      // setSequence cancels notes not yet started, so it comes before the preview.
      if (rig.player.isPlaying()) rig.player.setSequence(arrangement(rig));

      if (ticket === latestTap) {
        rig.player.preview(
          arrangePreview({ chord: triad, sound: rig.sound, meter: DEFAULT_METER }),
          DEFAULT_TEMPO,
        );
      }

      playing = rig.player.isPlaying();
    });
  }

  function remove(index: number): void {
    progression = removeChord(progression, index);

    if (progression.length === 0) latestPlay += 1;

    const rig = link.rig;

    if (rig === null) return;

    if (rig.player.isPlaying()) rig.player.setSequence(arrangement(rig));

    playing = rig.player.isPlaying();
  }

  function clear(): void {
    progression = [];
    latestPlay += 1;
    link.rig?.player.stop();
    playing = link.rig?.player.isPlaying() ?? false;
  }

  function toggle(): void {
    const pending = link.get();

    latestPlay += 1;

    const ticket = latestPlay;

    if (link.rig?.player.isPlaying() === true) {
      link.rig.player.stop();
      playing = link.rig.player.isPlaying();

      return;
    }

    void pending.then((rig) => {
      if (rig === null || ticket !== latestPlay) return;

      rig.player.play(arrangement(rig), DEFAULT_TEMPO);
      playing = rig.player.isPlaying();
    });
  }

  $effect(() => {
    const player = link.rig?.player;

    if (!playing || player === undefined) {
      currentBar = null;

      return;
    }

    let frame = requestAnimationFrame(function follow() {
      const at = player.currentStep();

      currentBar = at === null ? null : Math.floor(at / stepsPerBar(DEFAULT_METER));
      playing = player.isPlaying();
      frame = requestAnimationFrame(follow);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  });
</script>

<main>
  <h1>Astrochord</h1>
  <p class="key">{TONIC} major · {DEFAULT_TEMPO} BPM</p>
  <p class="hint">BPM is beats per minute: how fast the music goes.</p>
  <ChordPalette {triads} disabled={isFull(progression)} onpick={pick} />
  <ProgressionStrip
    {chords}
    current={currentBar}
    full={isFull(progression)}
    onremove={remove}
    onclear={clear}
  />
  <Transport {playing} disabled={progression.length === 0} ontoggle={toggle} />
  <p class="status" role="status">{STATUS_TEXT[link.status]}</p>
</main>

<style>
  :global(html) {
    --border: #3a4160;
    --surface: #1c2030;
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
    color: #e8eaf0;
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

  .hint {
    margin: -0.75rem 0 0;
    font-size: var(--small-text);
    color: var(--muted);
  }

  .status {
    margin: 0;
    font-size: var(--small-text);
    color: var(--muted);
  }
</style>
