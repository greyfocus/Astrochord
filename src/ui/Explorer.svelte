<script lang="ts">
  import type { Chord, ChordRef, Key, Move, MoveGroup } from '$core/harmony';
  import type { ChordKind, NoteName, ScaleName } from '$core/theory';
  import type { SoundId } from '$core/sound';
  import type { VoicedNote } from '$core/voicing';

  import ChordBuild from './ChordBuild.svelte';
  import {
    NOTHING_TO_EXPLORE,
    builtSummary,
    pairCaption,
    whereNextSummary,
  } from './explorer-copy.js';
  import PartSection from './PartSection.svelte';
  import { suggestionKey } from './pair.js';
  import type { PairView } from './pair.js';
  import WhereNext from './WhereNext.svelte';

  interface Props {
    key: Key;
    kind: ChordKind;
    /** The sound the chord part plays in; a pair heard in another one is cleared. */
    sound: SoundId;
    explored: Chord | null;
    exploredIndex: number | null;
    next: Readonly<Record<MoveGroup, readonly Move[]>>;
    builtVoicing: readonly VoicedNote[];
    full: boolean;
    onadd: (ref: ChordRef) => void;
    /** Plays the pair and returns the two voicings it plays. */
    onhear: (to: Chord) => readonly (readonly VoicedNote[])[];
  }

  /** What a pair was heard with: it stays shown only while all of this is unchanged. */
  interface Heard extends PairView {
    readonly index: number | null;
    readonly symbol: string;
    readonly tonic: NoteName;
    readonly scale: ScaleName;
    readonly kind: ChordKind;
    readonly sound: SoundId;
  }

  const {
    key,
    kind,
    sound,
    explored,
    exploredIndex,
    next,
    builtVoicing,
    full,
    onadd,
    onhear,
  }: Props = $props();

  let heard = $state.raw<Heard | null>(null);

  const stale = $derived(
    heard !== null &&
      (heard.index !== exploredIndex ||
        heard.symbol !== explored?.symbol ||
        heard.tonic !== key.tonic ||
        heard.scale !== key.scale ||
        heard.kind !== kind ||
        heard.sound !== sound),
  );

  $effect(() => {
    if (stale) heard = null;
  });

  function hear(to: Chord): void {
    const voicings = onhear(to);

    if (explored === null || voicings.length === 0) return;

    heard = {
      toKey: suggestionKey(to),
      caption: pairCaption(explored, to),
      voicings,
      index: exploredIndex,
      symbol: explored.symbol,
      tonic: key.tonic,
      scale: key.scale,
      kind,
      sound,
    };
  }
</script>

{#if explored === null}
  <p class="hint">{NOTHING_TO_EXPLORE}</p>
{:else}
  <PartSection summary={builtSummary(explored)}>
    <ChordBuild chord={explored} voicing={builtVoicing} />
  </PartSection>
  <PartSection summary={whereNextSummary(explored)}>
    <WhereNext
      {key}
      from={explored}
      {next}
      {full}
      pair={stale ? null : heard}
      {onadd}
      onhear={hear}
    />
  </PartSection>
{/if}
