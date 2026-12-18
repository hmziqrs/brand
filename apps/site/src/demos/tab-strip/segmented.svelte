<script lang="ts">
	import TabStrip from "@hmziqrs/brand-svelte/components/tab-strip.svelte";

	const items = [
		{ value: "bun", label: "Bun" },
		{ value: "npm", label: "npm" },
	];
	const commands: Record<string, string> = { bun: "bun add example-tool", npm: "npm install example-tool" };
</script>

<TabStrip variant="segmented" driver="panel" label="Package manager" {items} value="bun">
	{#snippet panel(item)}
		<p class="font-mono text-sm text-muted-foreground">{commands[item.value]}</p>
	{/snippet}
</TabStrip>
