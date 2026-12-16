<script lang="ts">
  import type { Chord, Explanation, Key, Move } from '$core/harmony';
  import type { ChordKind } from '$core/theory';
  import type { Preset } from '$core/presets';

  import { chordLabel } from './chord-label.js';
  import { reasonOf } from './explorer-copy.js';
  import { FUNCTION_TEXT } from './function-copy.js';
  import PartSection from './PartSection.svelte';
  import { presetLine } from './preset-copy.js';
  import { GROUP_NAMES } from './where-next-copy.js';

  interface Props {
    key: Key;
    kind: ChordKind;
    chords: readonly Chord[];
    explanation: Explanation;
    preset: Preset | null;
  }

  const { key, kind, chords, explanation, preset }: Props = $props();
</script>

{#snippet moveText(move: Move)}
  {#if move.group !== null}<strong>{GROUP_NAMES[move.group]}</strong>{/if}
  <span>{reasonOf(key, kind, move)}</span>
{/snippet}

{#if chords.length > 0}
  <PartSection summary="Explain my progression">
    {#if preset !== null}<p>{presetLine(preset)}</p>{/if}
    <ol>
      {#each chords as chord, index (index)}
        {@const move = explanation.into[index] ?? null}
        <li>
          <strong>{chordLabel(chord)}</strong>
          <span>{FUNCTION_TEXT[chord.harmonicFunction]}</span>
          {#if move !== null}{@render moveText(move)}{/if}
        </li>
      {/each}
      {#if explanation.back !== null}
        <li>
          <strong>Back to the start:</strong>
          {@render moveText(explanation.back)}
        </li>
      {/if}
    </ol>
  </PartSection>
{/if}

<style>
  p {
    margin: 0;
  }

  ol {
    margin: 0;
    padding-left: var(--space-m);
    display: flex;
    flex-direction: column;
    gap: var(--space-s);
  }
</style>
