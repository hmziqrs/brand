<script lang="ts">
	import Bullets from "@hmziqrs/brand-svelte/blocks/site/bullets.svelte";

	const items = ["Short items that fit on one line.", "A ring marker before each item.", "Items can be added or removed without markup changes."];
	const filledItems = ["Small muted text.", "Filled brand markers.", "One item per line."];
</script>

<div class="flex flex-col gap-6">
	<Bullets {items} />
	<Bullets filled items={filledItems} />
</div>
