<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "$brand/brand-utils.js";

	let {
		toolbar,
		stage,
		stageClass,
		foot,
		bar,
		panel,
	}: { toolbar?: Snippet; stage: Snippet; stageClass?: string; foot?: Snippet; bar: Snippet; panel: Snippet } = $props();
</script>

<div
	data-slot="workbench"
	class="grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-clip rounded-card border [--stage-h:36svh] lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[minmax(0,1fr)]"
>
	<div class="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
		{#if toolbar}<div class="flex flex-wrap items-center gap-2 border-b p-3">{@render toolbar()}</div>{/if}
		<div
			data-slot="workbench-stage"
			class={cn(
				"sticky top-(--nav-h) z-10 h-(--stage-h) min-w-0 overflow-x-hidden overflow-y-auto border-b bg-background text-foreground lg:relative lg:top-0 lg:h-auto lg:min-h-0 lg:flex-1 lg:border-b-0",
				stageClass,
			)}
		>
			{@render stage()}
		</div>
		{#if foot}<div class="flex flex-col gap-3 border-b px-4 py-3 text-sm text-muted-foreground lg:border-t lg:border-b-0">{@render foot()}</div>{/if}
	</div>
	<div data-slot="workbench-panel" class="flex min-w-0 flex-col lg:min-h-0 lg:border-s">
		<div class="sticky top-[calc(var(--nav-h)+var(--stage-h))] z-10 flex items-center justify-between gap-2 border-b bg-background p-3 lg:static">{@render bar()}</div>
		{@render panel()}
	</div>
</div>
