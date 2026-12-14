<script lang="ts">
  import type { PitchClass, ScaleName } from '$core/theory';
  import type { Bpm, Meter } from '$core/time';
  import type { Settings } from '$state/settings';

  import KeyControls from './KeyControls.svelte';
  import MeterControl from './MeterControl.svelte';
  import TempoControl from './TempoControl.svelte';

  interface Props {
    settings: Settings;
    ontonic: (tonic: PitchClass) => void;
    onscale: (scale: ScaleName) => void;
    onmeter: (meter: Meter) => void;
    ontempo: (tempo: Bpm) => void;
  }

  const { settings, ontonic, onscale, onmeter, ontempo }: Props = $props();
</script>

<KeyControls tonic={settings.tonic} scale={settings.scale} {ontonic} {onscale} />
<MeterControl meter={settings.meter} onchange={onmeter} />
<TempoControl tempo={settings.tempo} onchange={ontempo} />
