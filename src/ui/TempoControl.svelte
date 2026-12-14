<script lang="ts">
  import { FASTEST_TEMPO, SLOWEST_TEMPO, TEMPO_STEP, bpm } from '$core/time';
  import type { Bpm } from '$core/time';

  interface Props {
    tempo: Bpm;
    onchange: (tempo: Bpm) => void;
  }

  const { tempo, onchange }: Props = $props();
  const id = $props.id();

  // The value shown while the slider is dragged; the tempo changes when it is let go.
  let dragged: number | null = $state(null);
  const shown = $derived(dragged ?? tempo);
</script>

<div class="row">
  <label for={id}>Tempo</label>
  <output for={id}>{shown} BPM</output>
</div>
<input
  {id}
  type="range"
  min={SLOWEST_TEMPO}
  max={FASTEST_TEMPO}
  step={TEMPO_STEP}
  value={tempo}
  oninput={(event) => {
    dragged = Number(event.currentTarget.value);
  }}
  onchange={(event) => {
    dragged = null;
    onchange(bpm(Number(event.currentTarget.value)));
  }}
/>
<p class="hint">BPM is beats per minute: how fast the music goes.</p>

<style>
  .row {
    display: flex;
    justify-content: space-between;
    font-size: var(--small-text);
    color: var(--muted);
  }

  input {
    width: 100%;
    box-sizing: border-box;
    min-height: var(--touch-target);
    margin: 0;
    accent-color: var(--accent);
  }
</style>
