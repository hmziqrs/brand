<script lang="ts">
	import { cn } from "$brand/brand-utils.js";
	import type { ContourFieldProps } from "@hmziqrs/brand-core/props";
	import { mountContourField } from "@hmziqrs/brand-core/motion/contour-field";

	let { class: className, ...rest }: ContourFieldProps & { class?: string } = $props();

	let root: HTMLSpanElement | undefined = $state();

	$effect(() => {
		if (!root) return;
		return mountContourField(root);
	});
</script>

<span bind:this={root} data-slot="contour-field" class={cn("pointer-events-none absolute inset-0 block", className)} aria-hidden="true" {...rest}>
	<canvas class="block h-full w-full"></canvas>
	<span data-contour-base class="hidden text-brand"></span>
	<span data-contour-hot class="hidden text-yellow"></span>
</span>
