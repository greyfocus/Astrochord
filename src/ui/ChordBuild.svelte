<script lang="ts">
  import type { Chord } from '$core/harmony';
  import { chordTones, displayName } from '$core/theory';
  import type { ChordTone, Midi } from '$core/theory';
  import type { VoicedNote } from '$core/voicing';

  import { pitchLabel } from './keys.js';
  import type { KeyMark } from './keys.js';
  import ChordKeyboard from './ChordKeyboard.svelte';
  import { INTERVAL_TEXT, QUALITY_TEXT, ROOT_TEXT } from './explorer-copy.js';
  import { FUNCTION_TEXT } from './function-copy.js';

  interface Props {
    chord: Chord;
    /** The chord in close position, as the tap preview voices it. */
    voicing: readonly VoicedNote[];
  }

  const { chord, voicing }: Props = $props();
  const pitches = $derived(voicing.map((note) => note.pitch));
  const marks = $derived.by(() => {
    const outlined: Partial<Record<Midi, KeyMark>> = {};

    for (const pitch of pitches) outlined[pitch] = { outline: true };

    return outlined;
  });
  const label = $derived(`Notes: ${voicing.map(pitchLabel).join(', ')}`);

  function toneLine({ note, interval, semitones }: ChordTone): string {
    if (interval === 'root') return `${displayName(note)}: ${ROOT_TEXT}`;

    const { name, hint } = INTERVAL_TEXT[interval];

    return `${displayName(note)}: ${name}, ${String(semitones)} half steps. ${hint}`;
  }
</script>

<p>{FUNCTION_TEXT[chord.harmonicFunction]}</p>
<p>{QUALITY_TEXT[chord.quality]}</p>
<ul>
  {#each chordTones(chord) as tone (tone.interval)}
    <li>{toneLine(tone)}</li>
  {/each}
</ul>
<ChordKeyboard {pitches} {marks} {label} />

<style>
  p {
    margin: 0;
  }

  ul {
    margin: 0;
    padding-left: var(--space-m);
  }
</style>
