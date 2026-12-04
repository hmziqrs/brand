<script lang="ts">
	import { cn } from "$brand/utils.js";
	import type { HeatFieldProps } from "@hmziq/brand-core/props";
	import { mountHeatField } from "@hmziq/brand-core/motion/heat-field";

	let {
		cell = 8,
		lens = 170,
		lift = 0.9,
		class: className,
	}: HeatFieldProps & { class?: string } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let base: HTMLSpanElement | undefined = $state();
	let hot: HTMLSpanElement | undefined = $state();

	$effect(() => {
		if (!canvas || !base || !hot) return;
		return mountHeatField(canvas, { base, hot, cell, lens, lift });
	});
</script>

<span data-slot="heat-field" class={cn("pointer-events-none absolute inset-0 block", className)} aria-hidden="true">
	<canvas bind:this={canvas} class="block h-full w-full"></canvas>
	<span bind:this={base} class="hidden text-(--orange)"></span>
	<span bind:this={hot} class="hidden text-(--orange-display) dark:text-yellow"></span>
</span>
