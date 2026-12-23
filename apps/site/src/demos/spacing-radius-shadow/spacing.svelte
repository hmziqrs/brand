<script lang="ts">
	const steps = [0, 1, 2, 3, 4, 6, 8, 12, 16, 24, 32];
</script>

<div class="flex min-w-0 flex-col gap-3">
	{#each steps as step (step)}
		<div class="grid grid-cols-[6rem_1fr] items-center gap-3 text-sm">
			<span class="tabular-nums text-muted-foreground"><bdi dir="ltr">{step} × spacing</bdi></span>
			<div class="h-4 rounded-chip bg-primary" style:width="calc(var(--spacing) * {step})"></div>
		</div>
	{/each}
</div>
