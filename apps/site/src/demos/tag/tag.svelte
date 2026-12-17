<script lang="ts">
	import { Tag } from "@hmziqrs/brand-svelte";

	const tones = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink", "brand", "success", "warning", "info", "destructive"] as const;
</script>

<div class="flex flex-wrap gap-2">
	{#each tones as tone}
		<Tag {tone}>{tone}</Tag>
	{/each}
</div>
<div class="flex flex-wrap gap-2">
	<Tag tone="green" marker>Open</Tag>
	<Tag tone="yellow" marker>Review</Tag>
	<Tag tone="red" marker>Blocked</Tag>
</div>
<div class="flex flex-wrap gap-2">
	<Tag tone="blue" href="/docs/components/tag/">Docs</Tag>
	<Tag tone="teal" href="/docs/components/tag/#props" marker>Props</Tag>
</div>
