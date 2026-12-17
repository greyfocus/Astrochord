<script lang="ts">
  import { MOVE_GROUPS } from '$core/harmony';
  import type { Chord, ChordRef, Key, Move, MoveGroup } from '$core/harmony';
  import type { ChordKind } from '$core/theory';

  import { chordLabel } from './chord-label.js';
  import ChordKeyboard from './ChordKeyboard.svelte';
  import { GROUP_TEXT, NO_SUGGESTIONS, WHERE_NEXT_HINT, reasonOf } from './explorer-copy.js';
  import { PAIR_LEGEND, pairKeys } from './pair.js';
  import type { PairView } from './pair.js';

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

  /** The ids tying each group's title to its list. */
  const GROUP_IDS: Readonly<Record<MoveGroup, string>> = {
    strong: 'where-next-strong',
    smooth: 'where-next-smooth',
    twist: 'where-next-twist',
  };

  const { key, kind, from, next, full, pair, onadd, onhear }: Props = $props();
</script>

<p class="hint">{WHERE_NEXT_HINT}</p>
{#if pair !== null}
  {@const shown = pairKeys(pair.voicings)}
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
  <p class="group" id={GROUP_IDS[group]}>{GROUP_TEXT[group]}</p>
  {#if next[group].length === 0}
    <p class="hint">{NO_SUGGESTIONS}</p>
  {:else}
    <ul class="suggestions" aria-labelledby={GROUP_IDS[group]}>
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
  .group {
    margin: var(--space-s) 0 0;
    font-size: 1rem;
    font-weight: bold;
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
    width: var(--swatch-size);
    height: var(--swatch-size);
    border: var(--marker-width) solid transparent;
    border-radius: var(--space-xs);
  }

  .swatch[data-role='arrive'] {
    background: var(--pair-arrive);
  }

  .swatch[data-role='stay'] {
    border-color: var(--pair-stay-outline);
    background: var(--pair-stay);
  }

  .swatch[data-role='leave'] {
    border-color: var(--pair-leave);
  }
</style>
