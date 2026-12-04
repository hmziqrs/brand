<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { mountDitherName } from "@hmziq/brand-core/motion/dither-name";
	import type { DitherNameProps } from "@hmziq/brand-core/props";

	let {
		name,
		block = 6,
		animate = false,
		hover = true,
		class: className,
	}: DitherNameProps & { class?: string } = $props();

	let host: HTMLDivElement | undefined = $state();
	let canvas: HTMLCanvasElement | undefined = $state();
	let height = $state(0);

	$effect(() => {
		if (!host || !canvas) return;
		return mountDitherName(host, canvas, { name, block, animate, hover, onHeight: (h) => (height = h) });
	});
</script>

<div bind:this={host} data-slot="dither-name" class={cn("relative w-full", className)} style:height={height ? `${height}px` : "22vw"}>
	<span class="sr-only">{name}</span>
	<canvas bind:this={canvas} aria-hidden="true" class="absolute inset-0 h-full w-full"></canvas>
</div>
