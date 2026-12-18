<script lang="ts">
	import Bento from "@hmziqrs/brand-svelte/components/bento.svelte";
</script>

<Bento>
	<div class="flex min-w-0 flex-col gap-2 rounded-card border p-4 md:col-span-2 lg:col-span-4 lg:row-span-2">
		<p class="font-medium">Changelog</p>
		<p class="text-sm text-muted-foreground">Notes for each release, newest first.</p>
	</div>
	<div class="flex min-w-0 flex-col gap-2 rounded-card border p-4 md:col-span-2 lg:col-span-2">
		<p class="font-medium">Install</p>
		<p class="text-sm text-muted-foreground">Add one package and import the blocks you need.</p>
	</div>
	<div class="flex min-w-0 flex-col gap-2 rounded-card border p-4 md:col-span-2 lg:col-span-2">
		<p class="font-medium">Props</p>
		<p class="text-sm text-muted-foreground">Each piece documents the props it accepts.</p>
	</div>
	<div class="flex min-w-0 flex-col gap-2 rounded-card border p-4 md:col-span-2 lg:col-span-6">
		<p class="font-medium">Kits</p>
		<p class="text-sm text-muted-foreground">Svelte and Astro render the same markup.</p>
	</div>
</Bento>
