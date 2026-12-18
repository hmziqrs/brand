<script lang="ts">
	import ProductWindow from "@hmziqrs/brand-svelte/components/product-window.svelte";

	const stats = [
		["Paid", "412"],
		["Open", "38"],
		["Late", "3"],
	];
</script>

<ProductWindow title="Q3 close" live>
	<div class="grid grid-cols-3 gap-3">
		{#each stats as [label, value], i (i)}
			<div class="rounded-control border border-border p-3">
				<p class="text-xs text-foreground/75">{label}</p>
				<p class="text-sm font-medium text-foreground">{value}</p>
			</div>
		{/each}
	</div>
</ProductWindow>
