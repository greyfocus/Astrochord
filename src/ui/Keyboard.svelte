<script lang="ts">
  import { PARTS } from '$core/arrangement';
  import type { Sequence } from '$core/arrangement';
  import { barNotes, keyboardSpan, pitchSpan, soundingAt } from '$core/readout';
  import { midi } from '$core/theory';
  import type { Midi } from '$core/theory';
  import type { Meter, Position } from '$core/time';

  import KeyRow from './KeyRow.svelte';
  import type { KeyMark } from './KeyRow.svelte';

  interface Props {
    sequence: Sequence;
    meter: Meter;
    /** The bar whose chord notes are outlined while stopped. */
    bar: number;
    /** The loop position sounding now; null when stopped. */
    position: Position | null;
  }

  const { sequence, meter, bar, position }: Props = $props();
  const range = $derived(keyboardSpan(pitchSpan(sequence)));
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
  const label = $derived(
    stopped
      ? 'Keyboard'
      : `Keyboard, ${String(litCount)} ${litCount === 1 ? 'note' : 'notes'} sounding`,
  );
  const marks = $derived.by(() => {
    const byPitch: Partial<Record<Midi, KeyMark>> = {};

    for (let pitch: number = range.low; pitch <= range.high; pitch += 1) {
      const key = midi(pitch);

      byPitch[key] = { lit: litBy(key), outline: outlined.includes(key) };
    }

    return byPitch;
  });

  function litBy(pitch: Midi): string | undefined {
    const parts = lit[pitch] ?? [];

    return parts.length === 0 ? undefined : PARTS.filter((part) => parts.includes(part)).join(' ');
  }
</script>

<section aria-labelledby="keyboard-title">
  <h2 id="keyboard-title">Keyboard</h2>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="frame" tabindex="0">
    <KeyRow {range} {marks} {label} />
  </div>
</section>

<style>
  .frame {
    overflow-x: auto;
  }
</style>
