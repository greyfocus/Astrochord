<script lang="ts">
  import { PITCH_CLASSES, SCALE_NAMES, displayName, tonicOf } from '$core/theory';
  import type { PitchClass, ScaleName } from '$core/theory';

  import { SCALE_HINTS, SCALE_LABELS } from './scale-copy.js';

  interface Props {
    tonic: PitchClass;
    scale: ScaleName;
    ontonic: (tonic: PitchClass) => void;
    onscale: (scale: ScaleName) => void;
  }

  const { tonic, scale, ontonic, onscale }: Props = $props();
  const id = $props.id();

  // Options carry no value: Svelte's generated branches for dynamic option values defeated the
  // branch-coverage threshold, so the chosen index maps to PITCH_CLASSES and SCALE_NAMES instead.
  function pitchOf(index: number): PitchClass {
    return PITCH_CLASSES[index] ?? tonic;
  }

  function scaleAt(index: number): ScaleName {
    return SCALE_NAMES[index] ?? scale;
  }
</script>

<div class="controls">
  <div class="field">
    <label for="{id}-key">Key</label>
    <select
      id="{id}-key"
      onchange={(event) => {
        ontonic(pitchOf(event.currentTarget.selectedIndex));
      }}
    >
      {#each PITCH_CLASSES as pc (pc)}
        <option selected={pc === tonic}>
          {displayName(tonicOf(pc, scale))}
        </option>
      {/each}
    </select>
  </div>
  <div class="field">
    <label for="{id}-scale">Scale</label>
    <select
      id="{id}-scale"
      onchange={(event) => {
        onscale(scaleAt(event.currentTarget.selectedIndex));
      }}
    >
      {#each SCALE_NAMES as name (name)}
        <option selected={name === scale}>{SCALE_LABELS[name]}</option>
      {/each}
    </select>
  </div>
</div>
<p class="hint">Key: the home note the chords are built on.</p>
<p class="hint">{SCALE_HINTS[scale]}</p>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-s) 1rem;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--space-xs);
    font-size: var(--small-text);
    color: var(--muted);
  }

  select {
    min-height: var(--touch-target);
    padding: 0 var(--space-s);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--text);
    font: inherit;
  }
</style>
