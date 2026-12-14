<script lang="ts">
  import { PITCH_CLASSES, SCALE_NAMES, displayName, tonicOf } from '$core/theory';
  import type { PitchClass, ScaleName } from '$core/theory';

  import { pick } from './pick.js';
  import { SCALE_HINTS, SCALE_LABELS } from './scale-copy.js';
  import SelectField from './SelectField.svelte';

  interface Props {
    tonic: PitchClass;
    scale: ScaleName;
    ontonic: (tonic: PitchClass) => void;
    onscale: (scale: ScaleName) => void;
  }

  const { tonic, scale, ontonic, onscale }: Props = $props();

  function chooseTonic(index: number): void {
    ontonic(pick(PITCH_CLASSES, index, tonic));
  }

  function chooseScale(index: number): void {
    onscale(pick(SCALE_NAMES, index, scale));
  }
</script>

<div class="controls">
  <SelectField
    label="Key"
    options={PITCH_CLASSES.map((pc) => displayName(tonicOf(pc, scale)))}
    selected={PITCH_CLASSES.indexOf(tonic)}
    onchange={chooseTonic}
  />
  <SelectField
    label="Scale"
    options={SCALE_NAMES.map((name) => SCALE_LABELS[name])}
    selected={SCALE_NAMES.indexOf(scale)}
    onchange={chooseScale}
  />
</div>
<p class="hint">Key: the home note the chords are built on.</p>
<p class="hint">{SCALE_HINTS[scale]}</p>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-s) 1rem;
  }
</style>
