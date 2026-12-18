<script lang="ts">
	import Rail from "@hmziqrs/brand-svelte/components/rail.svelte";

	const items = [
		{ id: "scrollspy-svelte-one", label: "One" },
		{ id: "scrollspy-svelte-two", label: "Two" },
		{ id: "scrollspy-svelte-three", label: "Three" },
	];
</script>

<Rail {items} driver="scrollspy" label="On this page" />

<div class="flex flex-col gap-24 pt-6">
	<section class="flex flex-col gap-3">
		<h3 id="scrollspy-svelte-one" class="text-lg font-medium">One</h3>
		<p class="text-muted-foreground">Text for the one section.</p>
	</section>
	<section class="flex flex-col gap-3">
		<h3 id="scrollspy-svelte-two" class="text-lg font-medium">Two</h3>
		<p class="text-muted-foreground">Text for the two section.</p>
	</section>
	<section class="flex flex-col gap-3">
		<h3 id="scrollspy-svelte-three" class="text-lg font-medium">Three</h3>
		<p class="text-muted-foreground">Text for the three section.</p>
	</section>
</div>
