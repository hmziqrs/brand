<script lang="ts">
	import { ScrollArea } from "@hmziqrs/brand-svelte/ui/scroll-area";

	const rows = ["Overview", "Install", "Container", "Section", "Bento", "Tokens", "Motion", "Forms", "Tables", "Changelog"];
</script>

<ScrollArea class="h-40 rounded-card border">
	<div class="flex flex-col gap-3 p-4 text-sm">
		{#each rows as row (row)}
			<p>{row}</p>
		{/each}
	</div>
</ScrollArea>
