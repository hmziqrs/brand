<script lang="ts">
	import type { ProjectsSectionProps } from "@hmziq/brand-core/props";
	import type { Snippet } from "svelte";
	import { cn } from "$brand/utils.js";
	import Container from "$brand/blocks/site/container.svelte";
	import ProjectRows, { type ProjectRow } from "$brand/components/project-rows.svelte";
	import SectionHead from "./section-head.svelte";

	let {
		kicker,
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
		projects: ProjectRow[];
		children?: Snippet;
		class?: string;
	} = $props();
</script>

<section data-slot="projects-section" class={cn("py-24 sm:py-32", className)}>
	<Container size="wide">
		<SectionHead {kicker} {title} {accent} {lede} aside={actions} />
		<ProjectRows {projects} {href} class="mt-12 md:mt-16" />
		{@render children?.()}
	</Container>
</section>
