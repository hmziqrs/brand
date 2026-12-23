<script lang="ts">
	import emblaCarouselSvelte from "embla-carousel-svelte";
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
		const el = node;
		if (!el) return;
		const sync = () => {
			rtl = getComputedStyle(el).direction === "rtl";
		};
		sync();
		const observer = new MutationObserver(sync);
		for (let current: Element | null = el; current; current = current.parentElement) {
			if (current.hasAttribute("dir") || current === document.documentElement) {
				observer.observe(current, { attributes: true, attributeFilter: ["dir"] });
			}
		}
		return () => observer.disconnect();
	});

	function attachEmbla(element: HTMLDivElement) {
		const listener = (event: Event) => {
			if (event instanceof CustomEvent) emblaCtx.onInit(event);
		};
		element.addEventListener("emblaInit", listener);
		const action = emblaCarouselSvelte(element, {
			options: {
				container: "[data-embla-container]",
				slides: "[data-embla-slide]",
				...emblaCtx.options,
				axis: emblaCtx.orientation === "horizontal" ? ("x" as const) : ("y" as const),
				direction: rtl ? ("rtl" as const) : ("ltr" as const),
			},
			plugins: emblaCtx.plugins,
		});
		return () => {
			element.removeEventListener("emblaInit", listener);
			action?.destroy?.();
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
