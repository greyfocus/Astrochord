<script lang="ts">
  import type { Sequence } from '$core/arrangement';
  import type { Chord } from '$core/harmony';
  import type { Meter, Position } from '$core/time';

  import Keyboard from './Keyboard.svelte';
  import NoteList from './NoteList.svelte';
  import PianoRoll from './PianoRoll.svelte';
  import StepGrid from './StepGrid.svelte';
  import { EMPTY_HINT, STEPS_HINT } from './views-copy.js';

  interface Props {
    sequence: Sequence;
    chords: readonly Chord[];
    meter: Meter;
    /** The bar the grids and the keyboard's outline show, counted from 0. */
    shownBar: number;
    /** The loop position sounding now; null when stopped. */
    position: Position | null;
  }

  const { sequence, chords, meter, shownBar, position }: Props = $props();
  const playingBar = $derived(position === null ? null : shownBar);
  const arpOn = $derived(sequence.events.some((e) => e.part === 'arp'));
</script>

{#if chords.length === 0}
  <p class="hint">{EMPTY_HINT}</p>
{:else}
  <section aria-labelledby="steps-title" class="steps">
    <h2 id="steps-title">Steps</h2>
    <p class="hint">{STEPS_HINT}</p>
    <StepGrid {sequence} {chords} part="chords" bar={shownBar} {meter} {position} />
    {#if arpOn}
      <StepGrid {sequence} {chords} part="arp" bar={shownBar} {meter} {position} />
    {/if}
  </section>
  <NoteList {sequence} {chords} {meter} current={playingBar} />
  <PianoRoll {sequence} {meter} {position} />
  <Keyboard {sequence} {meter} bar={shownBar} {position} />
{/if}

<style>
  .steps {
    display: flex;
    flex-direction: column;
    gap: var(--space-s);
  }
</style>
