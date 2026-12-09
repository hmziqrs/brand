<script lang="ts">
	import type { ProjectsSectionProps } from "@hmziqrs/brand-core/props";
	import type { Snippet } from "svelte";
	import { cn } from "$brand/utils.js";
	import Container from "$brand/blocks/site/container.svelte";
	import ProjectRows from "$brand/components/project-rows.svelte";
	import SectionHead from "./section-head.svelte";

	let {
		title,
		accent,
		lede,
		actions,
		projects,
		href = "#",
		children,
		class: className,
	}: ProjectsSectionProps & {
		actions?: Snippet;
		children?: Snippet;
		class?: string;
	} = $props();
</script>

<section data-slot="projects-section" class={cn("py-24 sm:py-32", className)}>
	<Container size="wide">
		<SectionHead {title} {accent} {lede} aside={actions} />
		<ProjectRows {projects} {href} class="mt-12 md:mt-16" />
		{@render children?.()}
	</Container>
</section>
