<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import type { FaqSectionProps } from "@hmziqrs/brand-core/props";
	import type { PricingFaqData } from "@hmziqrs/brand-core/data";
	type PricingFaqItem = PricingFaqData["items"][number];
	import Section from "./section.svelte";
	import SectionHead from "$brand/blocks/sections/section-head.svelte";
	import Questions from "$brand/components/questions.svelte";
	import Question from "$brand/components/question.svelte";

	let { faq, answer, class: className, ...rest }: Omit<HTMLAttributes<HTMLElement>, "class" | "title"> & FaqSectionProps & { answer?: Snippet<[PricingFaqItem]>; class?: string } = $props();
</script>

<Section {...rest} data-slot="faq-section" class={className}>
	<div class="flex flex-col gap-12">
		<SectionHead title={faq.title} lede={faq.lede} />
		<Questions>
			{#each faq.items as item, i (i)}
				<Question number={i + 1} open={i === 0}>
					{#snippet question()}{item.q}{/snippet}
					{#if answer}{@render answer(item)}{:else}<p class="text-sm text-foreground/85">{item.a}</p>{/if}
				</Question>
			{/each}
		</Questions>
	</div>
</Section>
