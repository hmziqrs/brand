<script lang="ts">
	import { onMount } from "svelte";

	const radii = ["button", "control", "control-inner", "chip", "card", "card-inner", "overlay", "overlay-inner", "pill"];
	let values = $state<Record<string, string>>({});

	onMount(() => {
		const styles = getComputedStyle(document.documentElement);
		values = Object.fromEntries(radii.map((name) => [name, styles.getPropertyValue(`--radius-${name}`).trim()]));
	});
</script>

<div class="grid grid-cols-2 gap-6 sm:grid-cols-3">
	{#each radii as name (name)}
		<div class="flex flex-col items-center gap-2">
			<div class="size-20 border-2 border-border bg-card" style:border-radius="var(--radius-{name})"></div>
			<p class="text-sm font-medium">{name}</p>
			<p dir="ltr" class="text-center font-mono text-xs text-muted-foreground">{values[name] ?? ""}</p>
		</div>
	{/each}
</div>
