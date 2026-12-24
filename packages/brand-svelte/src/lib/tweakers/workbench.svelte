<script lang="ts">
	import { untrack, type Snippet } from "svelte";
	import { cn } from "$brand/brand-utils.js";

	let {
		toolbar,
		stage,
		stageClass,
		foot,
		bar,
		panel,
		tab,
	}: { toolbar?: Snippet; stage: Snippet; stageClass?: string; foot?: Snippet; bar: Snippet; panel: Snippet; tab?: string } = $props();

	const RING_ROOM = 8;

	let preview = $state<HTMLElement>();
	let side = $state<HTMLElement>();
	let head = $state<HTMLElement>();
	let shown = untrack(() => tab);

	$effect(() => {
		if (tab === shown) return;
		shown = tab;
		showPanelTop();
	});

	function scrollBack(distance: number) {
		if (distance < 0) window.scrollBy({ top: distance, behavior: "instant" });
	}

	function showPanelTop() {
		if (!side || !head) return;
		const { position, top } = getComputedStyle(head);
		if (position === "sticky") scrollBack(side.getBoundingClientRect().top - Number.parseFloat(top));
	}

	// why: Chrome centers a focused element whatever its scroll margin, which on a phone leaves it under the sticky preview and bar.
	function uncover({ target }: FocusEvent, cover: HTMLElement | undefined) {
		if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
		const box = target.closest("label") ?? target;
		requestAnimationFrame(() => {
			if (!cover || getComputedStyle(cover).position !== "sticky") return;
			scrollBack(box.getBoundingClientRect().top - cover.getBoundingClientRect().bottom - RING_ROOM);
		});
	}
</script>

<div
	data-slot="workbench"
	class="grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-clip rounded-card border [--stage-h:36svh] lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_26rem] lg:grid-rows-[minmax(0,1fr)]"
>
	<div class="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
		{#if toolbar}<div class="flex flex-wrap items-center gap-2 border-b p-3">{@render toolbar()}</div>{/if}
		<div
			bind:this={preview}
			data-slot="workbench-stage"
			class={cn(
				"sticky top-(--nav-h) z-10 h-(--stage-h) min-w-0 overflow-x-hidden overflow-y-auto border-b bg-background text-foreground lg:relative lg:top-0 lg:h-auto lg:min-h-0 lg:flex-1 lg:border-b-0",
				stageClass,
			)}
		>
			{@render stage()}
		</div>
		{#if foot}<div onfocusin={(event) => uncover(event, preview)} class="flex flex-col gap-3 border-b px-4 py-3 text-sm text-muted-foreground lg:border-t lg:border-b-0">{@render foot()}</div>{/if}
	</div>
	<div bind:this={side} data-slot="workbench-panel" class="flex min-w-0 flex-col lg:min-h-0 lg:border-s">
		<div bind:this={head} class="sticky top-[calc(var(--nav-h)+var(--stage-h))] z-10 flex items-center justify-between gap-2 border-b bg-background p-3 lg:static">{@render bar()}</div>
		<div class="contents" onfocusin={(event) => uncover(event, head)}>{@render panel()}</div>
	</div>
</div>
