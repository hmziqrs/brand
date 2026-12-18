<script lang="ts">
	import Tag from "@hmziqrs/brand-svelte/components/tag.svelte";
</script>

<div class="flex min-w-0 flex-col gap-3">
	<p class="text-sm font-medium">Release notes</p>
	<div class="flex flex-wrap items-center gap-2">
		<Tag tone="green" data-kind="Added">Added 3</Tag>
		<Tag tone="teal" data-kind="Fixed">Fixed 1</Tag>
		<Tag tone="brand" marker>Latest</Tag>
	</div>
</div>
