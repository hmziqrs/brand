<script lang="ts">
	import { Slider } from "@hmziqrs/brand-svelte/ui/slider";

	let volume = $state(40);
	let priceRange = $state([20, 70]);
	let brightness = $state(60);
</script>

<div class="flex w-full max-w-sm min-w-0 flex-col gap-6">
	<div class="flex flex-col gap-2">
		<p class="text-sm font-medium">Volume</p>
		<Slider type="single" aria-label="Volume" bind:value={volume} />
	</div>
	<div class="flex flex-col gap-2">
		<p class="text-sm font-medium">Price range</p>
		<Slider type="multiple" aria-label="Price range" bind:value={priceRange} />
	</div>
	<div class="flex flex-col gap-2">
		<p class="text-sm font-medium">Brightness</p>
		<Slider type="single" aria-label="Brightness" bind:value={brightness} disabled />
	</div>
</div>
