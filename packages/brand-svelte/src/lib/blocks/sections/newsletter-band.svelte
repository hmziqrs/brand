<script lang="ts">
	import type { Snippet } from "svelte";
	import { type } from "@hmziqrs/brand-core/recipes";
	import type { NewsletterBandProps } from "@hmziqrs/brand-core/props";
	import type { Link } from "@hmziqrs/brand-core/vocabulary";
	import { brandSite, brandStrings } from "$brand/site.js";
	import Section from "$brand/blocks/site/section.svelte";
	import ButtonLink from "$brand/blocks/site/button-link.svelte";
	import NewsletterForm from "$brand/components/newsletter-form.svelte";

	const site = brandSite();
	const newsletter = site.newsletter;
	const rssPath = newsletter?.rss ?? site.feeds.rss;
	const t = brandStrings().newsletter;
	const headId = "newsletter-band-title";

	let {
		title = t.title,
		lede = newsletter?.note,
		form = false,
		subscribe = newsletter?.page ? { label: t.submit, href: site.link(newsletter.page) } : false,
		rss = rssPath ? { label: t.rss, href: site.link(rssPath) } : false,
		actions,
		class: className,
	}: NewsletterBandProps & {
		actions?: Snippet;
		class?: string;
	} = $props();

	const showForm = $derived(form && Boolean(newsletter));
	const external = (link: Link) => link.external ?? site.isExternal(link.href);
</script>

<Section band="brand" data-slot="newsletter-band" aria-labelledby={headId} class={className}>
	<div class="flex max-w-[46rem] flex-col gap-6">
		<h2 id={headId} class={type.band}>{title}</h2>
		{#if lede}<p class={type.lede}>{lede}</p>{/if}
		{#if showForm}<NewsletterForm variant="inline" />{/if}
		{#if actions || (!showForm && subscribe) || rss}
			<div class="flex flex-wrap gap-3 pt-2">
				{#if actions}
					{@render actions()}
				{:else}
					{#if !showForm && subscribe}
						<ButtonLink href={subscribe.href} size="lg" target={external(subscribe) ? "_blank" : undefined} rel={external(subscribe) ? "noopener noreferrer" : undefined}>
							{subscribe.label}
						</ButtonLink>
					{/if}
					{#if rss}
						<ButtonLink href={rss.href} size="lg" variant="outline" target={external(rss) ? "_blank" : undefined} rel={external(rss) ? "noopener noreferrer" : undefined}>
							{rss.label}
						</ButtonLink>
					{/if}
				{/if}
			</div>
		{/if}
	</div>
</Section>
