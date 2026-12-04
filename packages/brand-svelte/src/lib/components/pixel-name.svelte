<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { mountPixelName } from "@hmziq/brand-core/motion/pixel-name";
	import type { PixelNameProps } from "@hmziq/brand-core/props";

	let {
		text,
		label,
		look = "dots",
		pitch = 9,
		min = 5,
		cols = 140,
		reach = 120,
		class: className = "aspect-[5/1]",
	}: PixelNameProps & {
		/** The box's shape: an aspect ratio, a height. */
		class?: string;
	} = $props();

	let canvas: HTMLCanvasElement | undefined = $state();

	$effect(() => {
		if (!canvas) return;
		return mountPixelName(canvas, { text, look, pitch, min, cols, reach });
	});
</script>

<div data-slot="pixel-name" data-look={look} class={cn("relative w-full", className)} role="img" aria-label={label ?? text}>
	<canvas bind:this={canvas} aria-hidden="true" class="block h-full w-full"></canvas>
</div>
