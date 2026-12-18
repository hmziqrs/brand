<script lang="ts">
	import Tag from "@hmziqrs/brand-svelte/components/tag.svelte";

	const tones = ["green","orange","blue","destructive"] as const;
</script>

<div class="flex flex-wrap gap-2">
	<Tag variant="solid">solid</Tag>
	{#each tones as tone (tone)}
		<Tag variant="solid" {tone}>{tone}</Tag>
	{/each}
</div>
