<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "$brand/utils.js";
	import Container from "$brand/blocks/site/container.svelte";
	import StepCards, { type StepCard } from "$brand/components/step-cards.svelte";
	import SectionHead from "./section-head.svelte";

	let {
		kicker,
		title,
		accent,
		lede,
		actions,
		steps,
		demo,
		children,
		class: className,
	}: {
		kicker?: string;
		title: string;
		accent?: string;
		lede?: string;
		actions?: Snippet;
		steps: StepCard[];
		demo?: Snippet<[number]>;
		children?: Snippet;
		class?: string;
	} = $props();
</script>

<section data-slot="steps-section" class={cn("py-24 sm:py-32", className)}>
	<Container size="wide">
		<SectionHead {kicker} {title} {accent} {lede} aside={actions} />
		<StepCards {steps} {demo} class="mt-12 md:mt-16" />
		{@render children?.()}
	</Container>
</section>
