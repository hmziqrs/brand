<script lang="ts">
	import { KindTag, Tag } from "@hmziqrs/brand-svelte";
</script>

<div class="flex min-w-0 flex-col gap-3">
	<p class="text-sm font-medium">Release notes</p>
	<div class="flex flex-wrap items-center gap-2">
		<KindTag kind="Added" count={3} />
		<KindTag kind="Fixed" count={1} />
		<Tag tone="brand" marker>Latest</Tag>
	</div>
</div>
