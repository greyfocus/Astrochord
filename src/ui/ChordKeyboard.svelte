<script lang="ts">
  import { keyboardSpan } from '$core/readout';
  import type { Midi } from '$core/theory';

  import KeyRow from './KeyRow.svelte';
  import type { KeyMark } from './keys.js';
  import { spanOf } from './keys.js';

  interface Props {
    /** The pitches the keyboard must reach; it shows every key between them. */
    pitches: readonly Midi[];
    marks: Readonly<Partial<Record<Midi, KeyMark>>>;
    /** The accessible name of the group of keys: the notes, since the marks are visual. */
    label: string;
  }

  const { pitches, marks, label }: Props = $props();
  const range = $derived(keyboardSpan(pitches.length === 0 ? null : spanOf(pitches)));
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="frame" tabindex="0">
  <KeyRow {range} {marks} {label} />
</div>

<style>
  .frame {
    overflow-x: auto;
  }
</style>
