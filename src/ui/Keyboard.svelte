<script lang="ts">
  import { PARTS } from '$core/arrangement';
  import type { Sequence } from '$core/arrangement';
  import { barNotes, keyboardSpan, pitchSpan, soundingAt } from '$core/readout';
  import type { Midi } from '$core/theory';
  import type { Meter, Position } from '$core/time';

  import { keyShapes } from './keys.js';

  interface Props {
    sequence: Sequence;
    meter: Meter;
    /** The bar whose chord notes are outlined while stopped. */
    bar: number;
    /** The loop position sounding now; null when stopped. */
    position: Position | null;
  }

  const { sequence, meter, bar, position }: Props = $props();
  const keys = $derived(keyShapes(keyboardSpan(pitchSpan(sequence))));
  const whiteCount = $derived(keys.filter((k) => !k.black).length);
  const stopped = $derived(position === null);
  const lit = $derived.by(() => {
    const byPitch: Record<number, string[]> = {};

    for (const e of position === null ? [] : soundingAt(sequence, position)) {
      byPitch[e.pitch] = [...(byPitch[e.pitch] ?? []), e.part];
    }

    return byPitch;
  });
  const litCount = $derived(Object.keys(lit).length);
  const outlined = $derived(
    stopped ? (barNotes(sequence, 'chords', meter)[bar] ?? []).map((n) => n.pitch) : [],
  );

  function litBy(pitch: Midi): string | undefined {
    const parts = lit[pitch] ?? [];

    return parts.length === 0 ? undefined : PARTS.filter((part) => parts.includes(part)).join(' ');
  }
</script>

<section aria-labelledby="keyboard-title">
  <h2 id="keyboard-title">Keyboard</h2>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="frame" tabindex="0">
    <div
      class="keys"
      role="group"
      aria-label={stopped
        ? 'Keyboard'
        : `Keyboard, ${String(litCount)} ${litCount === 1 ? 'note' : 'notes'} sounding`}
      style:--white-count={whiteCount}
    >
      {#each keys as key (key.pitch)}
        <div
          class="key"
          class:black={key.black}
          data-pitch={key.pitch}
          data-lit={litBy(key.pitch)}
          data-outline={outlined.includes(key.pitch) ? '' : undefined}
          style:--before={key.whiteBefore}
        >
          {key.label}
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .frame {
    overflow-x: auto;
  }

  .keys {
    position: relative;
    display: flex;
    min-width: calc(var(--white-count) * var(--min-key-width));
    height: var(--key-height);
  }

  .key {
    --lit-chords: var(--chord-part);
    --lit-arp: var(--arp-part);
    --mark: var(--chord-part);

    box-sizing: border-box;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    color: var(--ink);
    font-size: var(--key-label-size);
    white-space: nowrap;
  }

  .key:not(.black) {
    --lit-chords: color-mix(in srgb, var(--chord-part) 70%, black);
    --lit-arp: color-mix(in srgb, var(--arp-part) 70%, black);
    --mark: var(--lit-chords);

    flex: 1 1 0;
    min-width: 0;
    border: 1px solid #5b627e;
    border-radius: 0 0 var(--space-xs) var(--space-xs);
    background: #f2f3f7;
  }

  .black {
    position: absolute;
    top: 0;
    left: calc(var(--before) / var(--white-count) * 100%);
    z-index: 1;
    width: calc(60% / var(--white-count));
    height: 60%;
    transform: translateX(-50%);
    border-radius: 0 0 var(--space-xs) var(--space-xs);
    background: var(--ink);
  }

  .key[data-outline] {
    outline: var(--marker-width) solid var(--mark);
    outline-offset: -3px;
  }

  .key[data-lit~='chords'] {
    background: var(--lit-chords);
  }

  .key[data-lit~='arp'] {
    background: var(--lit-arp);
  }

  .key[data-lit='chords arp'] {
    background: linear-gradient(90deg, var(--lit-chords) 50%, var(--lit-arp) 50%);
  }
</style>
