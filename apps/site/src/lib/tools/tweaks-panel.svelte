<script lang="ts">
  import TweaksPanel from "$brand/components/tweaks-panel.svelte";
  import type { TweaksConfig } from "@hmziqrs/brand-core/tweaks";
  let { config }: { config: TweaksConfig } = $props();
</script>

<TweaksPanel {config} />
