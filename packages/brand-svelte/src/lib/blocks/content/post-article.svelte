<script lang="ts">
	import { brandSite } from "$brand/site.js";
	import { cn } from "$brand/brand-utils.js";
	import * as recipes from "@hmziqrs/brand-core/recipes";
	import Section from "$brand/blocks/site/section.svelte";
	import PagerLink from "$brand/components/pager-link.svelte";
	import { Button } from "$brand/ui/button/index.js";
	import NewsletterBand from "$brand/blocks/sections/newsletter-band.svelte";
	import Prose from "$brand/blocks/site/prose.svelte";
	import { brandkit_kit_post_related } from "$paraglide/messages/brandkit_kit_post_related.js";
	import Byline from "./byline.svelte";
	import DocsPager from "./docs-pager.svelte";
	import PostContents from "./post-contents.svelte";
	import PostHeader from "./post-header.svelte";
	import PostList from "./post-list.svelte";
	import AskAiBar from "./ask-ai-bar.svelte";
	import ShareBar from "./share-bar.svelte";
	import CtaPanel from "./cta-panel.svelte";
	import ReadingShell from "./reading-shell.svelte";
	import type { PostArticleProps } from "@hmziqrs/brand-core/props";
	import type { HTMLAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";

	const site = brandSite();

	let {
		post,
		url,
		toc: items = [],
		contents = "float",
		contentsSide = "left",
		author: authorProp,
		tagHref,
		topicHref,
		header = {},
		share = true,
		askAi = false,
		cta,
		back,
		related = [],
		relatedContent,
		relatedTitle: relatedProp,
		labels,
		newsletter = Boolean(site.newsletter),
		tone,
		prev,
		next,
		pagerLabels,
		class: className,
		children,
		rail,
		aside,
		before,
		after,
		beforeNewsletter,
		...rest
	}: Omit<HTMLAttributes<HTMLElement>, "class"> & PostArticleProps & {
		class?: string;
		children?: Snippet;
		rail?: Snippet;
		aside?: Snippet;
		before?: Snippet;
		after?: Snippet;
		beforeNewsletter?: Snippet;
		relatedContent?: Snippet;
	} = $props();

	const relatedTitle = $derived(relatedProp ?? labels?.related ?? brandkit_kit_post_related());
	const band = $derived(typeof newsletter === "object" ? newsletter : {});
	const author = $derived(authorProp === false ? undefined : (authorProp ?? site.author));
	const tagLink = $derived(tagHref ?? site.tagHref);
	const tags = $derived(post.tags?.map((t) => ({ label: site.tagLabel(t), href: tagLink?.(t) })));
	const picture = $derived(Boolean(post.cover || post.art));
	const shareProps = $derived(typeof share === "object" ? share : {});
	const askAiProps = $derived(typeof askAi === "object" ? askAi : {});
	const sideContents = $derived(contentsSide === "right" && items.length > 0);
	const endColumn = $derived(sideContents || Boolean(aside));
	const railCols = $derived(
		endColumn
			? aside
				? sideContents
					? "lg:grid-cols-[12rem_minmax(0,46rem)] @min-[60rem]:lg:grid-cols-[12rem_minmax(0,46rem)_minmax(12rem,1fr)] lg:gap-x-16"
					: "lg:grid-cols-[12rem_minmax(0,46rem)] @min-[60rem]:lg:grid-cols-[12rem_minmax(0,46rem)_minmax(12rem,1fr)] lg:gap-x-12"
				: "lg:grid-cols-[12rem_minmax(0,46rem)] @min-[60rem]:lg:grid-cols-[12rem_minmax(0,46rem)_12rem] lg:gap-x-16"
			: "lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16",
	);
</script>

<article {...rest} data-slot="post-article" class={cn(!newsletter && "pb-32", className)}>
	<div data-post-stage>
		{#snippet endRail()}
			<div class="flex flex-col gap-8">
				{#if sideContents}<PostContents {items} variant="rail" class="lg:static" />{/if}
				{#if aside}<aside data-post-aside class="flex flex-col gap-8">{@render aside?.()}</aside>{/if}
			</div>
		{/snippet}
		<PostHeader
			width={header.width}
			align={header.align}
			coverMode={header.coverMode}
			title={post.title}
			lede={post.summary}
			date={post.date}
			updated={post.updated}
			readingTime={post.readingTime}
			minutes={post.minutes}
			topic={post.topic}
			{topicHref}
			tone={post.tone ?? (post.topic ? tone?.(post.topic) : undefined)}
			author={author ?? false}
			{tags}
			cover={post.cover}
			art={post.art}
			class="pt-12 md:pt-16"
		/>

		<Section width="wide" class={cn(picture ? "mt-12 lg:mt-16" : "mt-16 lg:mt-16")} rule={!picture}>
			<ReadingShell railAt="lg" measure={false} class={cn("pt-0 pb-0", railCols)} style="--docs-top: calc(var(--nav-h,0px) + var(--post-pin,0px) + 2rem)" end={endColumn ? endRail : undefined}>
				{#snippet start()}
					<aside data-post-rail class="flex flex-col gap-12">
						{#if items.length > 0 && contentsSide === "left"}<PostContents {items} variant="rail" class="lg:static" />{/if}
						{@render rail?.()}
					</aside>
				{/snippet}
				{#snippet leading()}
					{#if items.length > 1 && contents === "inline"}<PostContents {items} class={contentsSide === "right" ? "mb-12 @min-[60rem]:lg:hidden" : "mb-12 lg:hidden"} />{/if}
					{#if items.length > 1 && contents === "float"}<PostContents {items} variant="float" side="left" progress="[data-slot='post-article'] [data-slot='prose']" class="lg:hidden" />{/if}
					{@render before?.()}
				{/snippet}
				{#if children}
					<Prose size="post" copy class={recipes.measure}>{@render children?.()}</Prose>
				{/if}
				{@render after?.()}
				<div class={recipes.measure}>
					{#if share}<ShareBar {url} title={post.title} class="mt-16" {...shareProps} />{/if}
					{#if askAi}<AskAiBar {url} title={post.title} intent="summarize" class={share ? "mt-8" : "mt-16"} {...askAiProps} />{/if}
					{#if author}<Byline {author} class="mt-12 border-t border-border pt-8" />{/if}
					{#if back}<PagerLink href={back.href} kind="prev" label={back.label} class={author ? "mt-8" : "mt-12"} />{/if}
					{#if cta}
						{const panel = $derived(cta)}
						<CtaPanel title={panel.title} line={panel.line} class="mt-16">
							{#snippet actions()}
								{#if panel.href && panel.label}<Button href={panel.href} size="lg">{panel.label}</Button>{/if}
							{/snippet}
						</CtaPanel>
					{/if}
					{#if prev || next}<DocsPager {prev} {next} labels={pagerLabels} class="mt-16" />{/if}
				</div>
			</ReadingShell>
		</Section>
	</div>

	{#if relatedContent}{@render relatedContent()}{:else if related.length > 0}
		<Section width="wide" title={relatedTitle} rule class="mt-24 md:mt-32">
			<PostList posts={related} variant="pictures" {tone} />
		</Section>
	{/if}

	{@render beforeNewsletter?.()}

	{#if newsletter}<NewsletterBand {...band} class="mt-24 md:mt-32" />{/if}
</article>
