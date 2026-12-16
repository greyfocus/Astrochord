<script lang="ts">
  import { MOVE_GROUPS } from '$core/harmony';
  import type { Chord, ChordRef, Key, Move, MoveGroup } from '$core/harmony';
  import type { ChordKind } from '$core/theory';

  import { chordLabel } from './chord-label.js';
  import ChordKeyboard from './ChordKeyboard.svelte';
  import { reasonOf } from './explorer-copy.js';
  import { PAIR_LEGEND, pairKeys } from './pair.js';
  import type { PairView } from './pair.js';
  import { GROUP_TEXT, NO_SUGGESTIONS, WHERE_NEXT_HINT } from './where-next-copy.js';

  interface Props {
    key: Key;
    kind: ChordKind;
    /** The explored chord. */
    from: Chord;
    next: Readonly<Record<MoveGroup, readonly Move[]>>;
    full: boolean;
    /** The pair last heard, or null. */
    pair: PairView | null;
    onadd: (ref: ChordRef) => void;
    onhear: (to: Chord) => void;
  }

  const { key, kind, from, next, full, pair, onadd, onhear }: Props = $props();
  const shown = $derived(pair === null ? null : pairKeys(pair.voicings));
</script>

<p class="hint">{WHERE_NEXT_HINT}</p>
{#if pair !== null && shown !== null}
  <div class="pair">
    <p class="caption">{pair.caption}</p>
    <ChordKeyboard pitches={shown.pitches} marks={shown.marks} label={shown.label} />
    <ul class="legend">
      {#each PAIR_LEGEND as { role, title } (role)}
        <li><span class="swatch" data-role={role}></span>{title}</li>
      {/each}
    </ul>
  </div>
{/if}
{#each MOVE_GROUPS as group (group)}
  <h3>{GROUP_TEXT[group]}</h3>
  {#if next[group].length === 0}
    <p class="hint">{NO_SUGGESTIONS}</p>
  {:else}
    <ul class="suggestions">
      {#each next[group] as move (move.to.symbol + String(move.to.ref.borrowed))}
        <li>
          <div class="buttons">
            <button
              type="button"
              class="choice"
              aria-label="Add {chordLabel(move.to)} after {chordLabel(from)}"
              disabled={full}
              onclick={() => {
                onadd(move.to.ref);
              }}
            >
              {chordLabel(move.to)}
            </button>
            <button
              type="button"
              class="choice"
              aria-label="Hear the pair: {chordLabel(from)} then {chordLabel(move.to)}"
              onclick={() => {
                onhear(move.to);
              }}
            >
              Hear the pair
            </button>
          </div>
          <p class="hint">{reasonOf(key, kind, move)}</p>
        </li>
      {/each}
    </ul>
  {/if}
{/each}

<style>
  h3 {
    margin: var(--space-s) 0 0;
    font-size: 1rem;
  }

  .suggestions,
  .legend {
    display: flex;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .suggestions {
    flex-direction: column;
    gap: var(--space-s);
  }

  .legend {
    flex-wrap: wrap;
    gap: var(--space-m);
    font-size: var(--small-text);
    color: var(--muted);
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: var(--space-xs);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-s);
  }

  .pair {
    display: flex;
    flex-direction: column;
    gap: var(--space-s);
  }

  .caption {
    margin: 0;
  }

  .swatch {
    box-sizing: border-box;
    width: 1rem;
    height: 1rem;
    border: 2px solid var(--chord-part);
    border-radius: var(--space-xs);
  }

  .swatch[data-role='arrive'],
  .swatch[data-role='stay'] {
    background: var(--chord-part);
  }

  .swatch[data-role='stay'] {
    border-color: var(--accent);
  }

  .swatch[data-role='leave'] {
    border-color: var(--ink);
  }
</style>
