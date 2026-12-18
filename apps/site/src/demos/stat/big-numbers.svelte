<script lang="ts">
	import BigNumbers from "@hmziqrs/brand-svelte/blocks/site/big-numbers.svelte";

	const items: [string, string][] = [
		["12", "releases"],
		["48", "contributors"],
		["3", "countries"],
	];
</script>

<BigNumbers {items} />
