<script lang="ts">
	import Section from "@hmziqrs/brand-svelte/blocks/site/section.svelte";
</script>

<Section band="gray" title="Getting started" lede="Install the kit and render the first page.">
	{#snippet aside()}
		<div class="text-sm text-muted-foreground">
			<p>Use the aside for a short note, such as a link to the source.</p>
		</div>
	{/snippet}
	<p class="text-muted-foreground">Add the package, import the blocks you need and pass the props each one documents.</p>
</Section>
