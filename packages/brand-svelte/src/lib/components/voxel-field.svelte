<script lang="ts">
	import { cn } from "$brand/utils.js";
	import { mountVoxelField } from "@hmziq/brand-core/motion/voxel-field";
	import type { VoxelFieldProps } from "@hmziq/brand-core/props";

	let {
		/** Half a column's width, in pixels. */
		size = 22,
		/** How far the cursor reaches, in pixels. */
		reach = 115,
		/** How high the cursor raises a column, in pixels. */
		lift = 58,
		quiet = false,
		class: className,
	}: VoxelFieldProps & { class?: string } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();

	$effect(() => {
		if (!canvas) return;
		return mountVoxelField(canvas, { size, reach, lift, quiet });
	});
</script>

<div data-slot="voxel-field" aria-hidden="true" class={cn("absolute inset-0", className)}>
	<canvas bind:this={canvas} class="absolute inset-0 h-full w-full"></canvas>
</div>
