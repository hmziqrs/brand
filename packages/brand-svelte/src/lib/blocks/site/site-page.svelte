<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import type { SitePageProps } from "@hmziqrs/brand-core/props";
	import Section from "./section.svelte";
	import PageIntro from "./page-intro.svelte";
	import PagerLink from "$brand/components/pager-link.svelte";

	let {
		title,
		accent,
		lede,
		note,
		size = "title",
		back,
		class: className,
		actions,
		aside,
		after,
		children,
		...rest
	}: SitePageProps &
		Omit<HTMLAttributes<HTMLElement>, keyof SitePageProps | "class" | "children"> & {
			class?: string;
			actions?: Snippet;
			aside?: Snippet;
			after?: Snippet;
			children?: Snippet;
		} = $props();
</script>

<Section data-slot="site-page" class={className} {...rest}>
	<div class="flex flex-col gap-12">
		<div class="flex min-w-0 flex-col gap-12">
			<PageIntro {title} {accent} {lede} {note} {size}>
				{#if actions}<div class="flex flex-wrap gap-3 pt-2">{@render actions()}</div>{/if}
			</PageIntro>
			{#if children}<div data-slot="site-page-body" class="min-w-0">{@render children()}</div>{/if}
		</div>
		{#if aside}<aside data-slot="site-page-aside" class="min-w-0">{@render aside()}</aside>{/if}
	</div>
	{#if back}
		<div data-slot="site-page-back" class="border-t pt-6">
			<PagerLink href={back.href} kind="prev" label={back.label} />
		</div>
	{/if}
</Section>
{@render after?.()}
