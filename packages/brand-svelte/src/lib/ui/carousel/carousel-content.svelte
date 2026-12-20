<script lang="ts">
	import emblaCarouselSvelte from "embla-carousel-svelte";
	import { fromAction } from "svelte/attachments";
	import { cn, type WithElementRef } from "$brand/brand-utils.js";
	import { getEmblaContext } from "./context.js";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

	const emblaCtx = getEmblaContext("<Carousel.Content/>");

	let node: HTMLDivElement | null = $state(null);
	let rtl = $state(false);

	$effect(() => {
		rtl = node ? getComputedStyle(node).direction === "rtl" : false;
	});

	function attachEmbla(element: HTMLDivElement) {
		const listener = (event: Event) => {
			if (event instanceof CustomEvent) emblaCtx.onInit(event);
		};
		element.addEventListener("emblaInit", listener);
		const cleanup = fromAction(emblaCarouselSvelte, () => ({
			options: {
				container: "[data-embla-container]",
				slides: "[data-embla-slide]",
				...emblaCtx.options,
				axis: emblaCtx.orientation === "horizontal" ? ("x" as const) : ("y" as const),
				direction: rtl ? ("rtl" as const) : ("ltr" as const),
			},
			plugins: emblaCtx.plugins,
		}))(element);
		return () => {
			element.removeEventListener("emblaInit", listener);
			cleanup?.();
		};
	}
</script>

<div
	bind:this={node}
	data-slot="carousel-content"
	class="overflow-hidden"
	{@attach attachEmbla}
>
	<div
		bind:this={ref}
		class={cn(
			"flex",
			emblaCtx.orientation === "horizontal" ? "-ms-4" : "-mt-4 flex-col",
			className
		)}
		data-embla-container=""
		{...restProps}
	>
		{@render children?.()}
	</div>
</div>
