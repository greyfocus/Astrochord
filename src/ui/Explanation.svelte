<script lang="ts">
  import type { Chord, Explanation, Key, Move } from '$core/harmony';
  import type { Preset } from '$core/presets';

  import { chordLabel } from './chord-label.js';
  import { BACK_TO_START, EXPLAIN_SUMMARY, GROUP_NAMES, reasonOf } from './explorer-copy.js';
  import { FUNCTION_TEXT } from './function-copy.js';
  import PartSection from './PartSection.svelte';
  import { presetLine } from './preset-copy.js';

  interface Props {
    key: Key;
    chords: readonly Chord[];
    explanation: Explanation;
    preset: Preset | null;
  }

  const { key, chords, explanation, preset }: Props = $props();
</script>

{#snippet moveText(move: Move)}
  {#if move.group !== null}<p class="group">{GROUP_NAMES[move.group]}</p>{/if}
  <p class="hint">{reasonOf(key, move)}</p>
{/snippet}

{#if chords.length > 0}
  <PartSection summary={EXPLAIN_SUMMARY}>
    {#if preset !== null}<p>{presetLine(preset)}</p>{/if}
    <ol>
      {#each chords as chord, index (index)}
        {@const move = explanation.into[index] ?? null}
        <li>
          <p>
            <strong>{chordLabel(chord)}</strong>
            {FUNCTION_TEXT[chord.harmonicFunction]}
          </p>
          {#if move !== null}{@render moveText(move)}{/if}
        </li>
      {/each}
    </ol>
    {#if explanation.back !== null}
      <p><strong>{BACK_TO_START}</strong></p>
      {@render moveText(explanation.back)}
    {/if}
  </PartSection>
{/if}

<style>
  p {
    margin: 0;
  }

  .group {
    font-weight: bold;
  }

  ol {
    margin: 0;
    padding-left: var(--space-m);
    display: flex;
    flex-direction: column;
    gap: var(--space-s);
  }
</style>
