<script lang="ts">
	import { onMount } from "svelte";

	const shadows = ["raised", "overlay"];
	let values = $state<Record<string, string>>({});

	onMount(() => {
		const styles = getComputedStyle(document.documentElement);
		values = Object.fromEntries(shadows.map((name) => [name, styles.getPropertyValue(`--shadow-${name}`).trim()]));
	});
</script>

<div class="grid grid-cols-2 gap-8 sm:grid-cols-3">
	{#each shadows as name (name)}
		<div class="flex flex-col items-center gap-3">
			<div class="h-20 w-full rounded-card border border-border bg-card" style:box-shadow="var(--shadow-{name})"></div>
			<p class="text-sm font-medium">{name}</p>
			<p dir="ltr" class="text-center font-mono text-xs text-muted-foreground">{values[name] ?? ""}</p>
		</div>
	{/each}
</div>
