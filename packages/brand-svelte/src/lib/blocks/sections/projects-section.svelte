<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { ProjectsSectionProps } from "@hmziqrs/brand-core/props";
	import type { Snippet } from "svelte";
	import ProjectRows from "$brand/components/project-rows.svelte";
	import Section from "$brand/blocks/site/section.svelte";
	import SectionHead from "./section-head.svelte";

	let {
		title,
		accent,
		lede,
		actions,
		projects,
		href = "#",
		children,
		class: className, ...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & ProjectsSectionProps & {
		actions?: Snippet;
		children?: Snippet;
		class?: string;
	} = $props();
	const uid = $props.id();
const headId = `${uid}-title`;
</script>

<Section {...rest} pad="section" data-slot="projects-section" aria-labelledby={headId} class={className}>
	{#snippet head()}<SectionHead id={headId} {title} {accent} {lede} aside={actions} />{/snippet}
	<ProjectRows {projects} {href} />
	{@render children?.()}
</Section>
