<script lang="ts">
	import { Slider } from "@hmziqrs/brand-svelte/ui/slider";

	let volume = $state(40);
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-3">
	<p class="text-sm font-medium">Volume</p>
	<Slider type="single" aria-label="Volume" bind:value={volume} />
</div>
