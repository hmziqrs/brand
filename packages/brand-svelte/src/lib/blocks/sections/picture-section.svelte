<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "$brand/utils.js";
	import type { PictureSectionProps } from "@hmziq/brand-core/props";
	import Container from "$brand/blocks/site/container.svelte";
	import PictureGrid from "$brand/components/picture-grid.svelte";
	import type { PictureItem } from "$brand/components/picture-card.svelte";
	import SectionHead from "./section-head.svelte";

	let {
		kicker,
		title,
		accent,
		lede,
		actions,
		items,
		href = "#",
		filter,
		children,
		class: className,
	}: PictureSectionProps & {
		actions?: Snippet;
		items: PictureItem[];
		children?: Snippet;
		class?: string;
	} = $props();
</script>

<section data-slot="picture-section" class={cn("py-24 sm:py-32", className)}>
	<Container size="wide">
		<SectionHead {kicker} {title} {accent} {lede} aside={actions} />
		<PictureGrid {items} {href} {filter} class="mt-12 md:mt-16" />
		{@render children?.()}
	</Container>
</section>
